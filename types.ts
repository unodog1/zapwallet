export interface NWCConnection {
  pubkey: string;
  relay: string;
  secret?: string;
  lud16?: string;
}

export enum TransactionType {
  INCOMING = 'incoming',
  OUTGOING = 'outgoing'
}

export enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed'
}

export interface Transaction {
  type: TransactionType;
  invoice: string;
  description?: string;
  description_hash?: string;
  preimage?: string;
  payment_hash: string;
  amount: number; // in sats
  fees_paid: number;
  created_at: number;
  expires_at?: number;
  settled_at?: number;
  status: TransactionStatus;
}

export interface WalletState {
  isConnected: boolean;
  balance: number; // in sats
  currency: string;
  transactions: Transaction[];
  isLoading: boolean;
  error: string | null;
  connectionString: string | null;
}

// NIP-47 Response Types
export interface NWCResponse {
  result_type: string;
  error?: {
    code: string;
    message: string;
  };
  result?: any;
}

export interface GetBalanceResult {
  balance: number; // msats usually, need to check spec. NIP-47 says msats.
}

export interface ListTransactionsResult {
  transactions: {
    type: string;
    invoice: string;
    description: string;
    description_hash: string;
    preimage: string;
    payment_hash: string;
    amount: number; // msats
    fees_paid: number; // msats
    created_at: number;
    expires_at: number;
    settled_at: number;
  }[];
}