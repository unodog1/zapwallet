import { 
  Relay, 
  finalizeEvent, 
  getPublicKey, 
  nip04,
  nip19,
  Event
} from 'https://esm.sh/nostr-tools@2.7.0';
import { NWCConnection, Transaction, TransactionType, TransactionStatus } from '../types';

// Helper to convert Uint8Array to Hex string
function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join("");
}

// Helper to convert Hex string to Uint8Array
function fromHex(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) hex = '0' + hex;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

class NWCService {
  private relay: Relay | null = null;
  private connection: NWCConnection | null = null;
  private clientSecretKey: Uint8Array | null = null;
  private clientPublicKey: string | null = null;

  constructor() {
  }

  public parseConnectionString(uri: string): NWCConnection | null {
    if (!uri || !uri.startsWith('nostr+walletconnect://')) return null;

    try {
      // Replace protocol to allow URL parsing
      const url = new URL(uri.replace('nostr+walletconnect://', 'https://'));
      let pubkey = url.hostname;
      
      // Handle npub format if present as the hostname
      if (pubkey.startsWith('npub')) {
          try {
              const decoded = nip19.decode(pubkey);
              if (decoded.type === 'npub') {
                  pubkey = decoded.data as string;
              }
          } catch (e) {
              console.error("Failed to decode npub:", e);
              return null;
          }
      }

      const relay = url.searchParams.get('relay');
      const secret = url.searchParams.get('secret');
      const lud16 = url.searchParams.get('lud16');

      if (!pubkey || !relay) return null;

      return {
        pubkey, // This is the Wallet Service Pubkey
        relay,
        secret: secret || undefined,
        lud16: lud16 || undefined
      };
    } catch (e) {
      console.error("Invalid NWC String", e);
      return null;
    }
  }

  public async connect(connection: NWCConnection): Promise<boolean> {
    this.connection = connection;
    
    // NWC for this app requires a secret in the URL (pre-authorized pairing)
    if (!connection.secret) {
        console.error("Connection string missing 'secret'.");
        return false;
    }

    try {
        this.clientSecretKey = fromHex(connection.secret);
        this.clientPublicKey = getPublicKey(this.clientSecretKey);
        console.log("NWC: Client Pubkey:", this.clientPublicKey);
        console.log("NWC: Target Wallet Pubkey:", this.connection.pubkey);
    } catch (e) {
        console.error("Failed to parse secret/keys", e);
        return false;
    }

    // Connect to Relay
    try {
      if (this.relay) {
        this.relay.close();
      }
      console.log("NWC: Connecting to relay:", connection.relay);
      this.relay = await Relay.connect(connection.relay);
      console.log("NWC: Relay connected successfully");
      return true;
    } catch (e) {
      console.error("Failed to connect to relay", e);
      return false;
    }
  }

  // Create the event but don't publish yet. 
  private async createRequestEvent(method: string, params: any = {}): Promise<Event> {
    if (!this.connection || !this.clientSecretKey) throw new Error("Not connected");

    const encryptedContent = await nip04.encrypt(
      toHex(this.clientSecretKey),
      this.connection.pubkey,
      JSON.stringify({
        method,
        params
      })
    );

    const eventTemplate = {
      kind: 23194, // NIP-47 Request Kind
      created_at: Math.floor(Date.now() / 1000),
      tags: [['p', this.connection.pubkey]],
      content: encryptedContent,
    };

    return finalizeEvent(eventTemplate, this.clientSecretKey);
  }

  public async executeMethod(method: string, params: any = {}): Promise<any> {
    if (!this.connection || !this.clientPublicKey || !this.clientSecretKey || !this.relay) {
        throw new Error("Not connected");
    }

    // 1. Create request locally
    const requestEvent = await this.createRequestEvent(method, params);
    const reqId = requestEvent.id;
    
    console.log(`NWC: Prepared request ${method}, ID: ${reqId}`);

    let resolvePromise: (val: any) => void;
    let rejectPromise: (err: any) => void;
    let sub: any = null;
    let timeout: any = null;

    const promise = new Promise((resolve, reject) => {
        resolvePromise = resolve;
        rejectPromise = reject;
    });

    try {
        // 2. Subscribe using direct Relay instance
        // Filter: Responses (23195) from Wallet Pubkey, tagged for Us.
        // We use a safe 'since' to avoid fetching ancient history, but allow a small window for clock skew.
        const since = Math.floor(Date.now() / 1000) - 10; 

        sub = this.relay.subscribe([
            {
                kinds: [23195], 
                authors: [this.connection.pubkey], 
                '#p': [this.clientPublicKey],
                since: since 
            }
        ], {
            onevent: async (event) => {
               // Check if this event replies to our specific request ID
               const replyTo = event.tags.find((t: string[]) => t[0] === 'e')?.[1];
               
               if (replyTo === reqId) {
                   console.log(`NWC: Match found for ${method}`);
                   
                   if (timeout) clearTimeout(timeout);
                   if (sub) sub.close();

                   try {
                       const decrypted = await nip04.decrypt(
                           toHex(this.clientSecretKey!),
                           this.connection!.pubkey,
                           event.content
                       );
                       
                       const response = JSON.parse(decrypted);
                       
                       if (response.error) {
                           console.error("NWC Error Response:", response.error);
                           rejectPromise(new Error(response.error.message || `NWC Error ${response.error.code}`));
                       } else {
                           resolvePromise(response.result);
                       }
                   } catch (err) {
                       console.error("Failed to decrypt/parse NWC response", err);
                   }
               }
            },
            oneose: () => {
                // End of stored events, live mode now.
            }
        });

        // 3. Publish
        // Ensure the subscription is registered before we publish
        await new Promise(r => setTimeout(r, 100)); 
        
        console.log(`NWC: Publishing request ${reqId}...`);
        await this.relay.publish(requestEvent);

        // 4. Set Timeout
        timeout = setTimeout(() => {
            if (sub) sub.close();
            rejectPromise(new Error(`Timeout waiting for NWC response: ${method}`));
        }, 15000); // 15s timeout

    } catch (e) {
        if (sub) sub.close();
        if (timeout) clearTimeout(timeout);
        throw e;
    }

    return promise;
  }

  public async getBalance(): Promise<number> {
     const result = await this.executeMethod('get_balance');
     if (!result || typeof result.balance === 'undefined') {
         // Some wallets return result directly, some inside a result object. NIP-47 standard says result contains balance.
         console.warn("Unexpected balance format:", result);
         throw new Error("Invalid balance response format");
     }
     return Math.floor(Number(result.balance) / 1000);
  }

  public async getTransactions(): Promise<Transaction[]> {
      try {
        const result = await this.executeMethod('list_transactions', { limit: 10, offset: 0, unpaid: false });
        
        if (!result || !Array.isArray(result.transactions)) {
            return [];
        }

        return result.transactions.map((tx: any) => ({
            type: tx.type === 'incoming' ? TransactionType.INCOMING : TransactionType.OUTGOING,
            amount: Math.floor(Number(tx.amount) / 1000),
            created_at: tx.created_at,
            status: tx.settled_at ? TransactionStatus.CONFIRMED : TransactionStatus.PENDING,
            payment_hash: tx.payment_hash,
            invoice: tx.invoice,
            fees_paid: Math.floor(Number(tx.fees_paid || 0) / 1000)
        })).sort((a: any, b: any) => b.created_at - a.created_at);
      } catch (e) {
        console.warn("Transactions fetch warning:", e);
        return [];
      }
  }

  public async payInvoice(invoice: string): Promise<string> {
      const result = await this.executeMethod('pay_invoice', { invoice });
      return result.preimage;
  }

  public async makeInvoice(amountSats: number, description: string = "Lumina Wallet Receive"): Promise<string> {
      const result = await this.executeMethod('make_invoice', { 
          amount: amountSats * 1000, 
          description
      });
      return result.invoice;
  }
}

export const nwcService = new NWCService();
