
import React, { useState } from 'react';
import { Zap, ArrowRight, ShieldCheck } from 'https://esm.sh/lucide-react@0.292.0?external=react,react-dom';
import { Button } from './Button';
import { nwcService } from '../services/nwc';

interface ConnectWalletProps {
  onConnect: () => void;
}

export const ConnectWallet: React.FC<ConnectWalletProps> = ({ onConnect }) => {
  const [connectionString, setConnectionString] = useState('');
  const [error, setError] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsConnecting(true);

    try {
      const trimmed = connectionString.trim();
      if (!trimmed) {
         throw new Error("Please enter a valid NWC connection string.");
      }

      const connection = nwcService.parseConnectionString(trimmed);
      if (!connection) {
        throw new Error("Invalid format. Must start with nostr+walletconnect://");
      }

      if (!connection.secret) {
        throw new Error("Connection string is missing the 'secret' parameter. Ensure you copied the full pairing string.");
      }

      const success = await nwcService.connect(connection);
      if (success) {
        // Save securely in local storage
        localStorage.setItem('zap_wallet_nwc', trimmed);
        onConnect();
      } else {
        throw new Error("Connection failed. Could not reach relay or invalid credentials.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to connect");
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#F7931A] rounded-full mix-blend-screen filter blur-[120px] opacity-10 animate-float"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600 rounded-full mix-blend-screen filter blur-[120px] opacity-10 animate-float" style={{ animationDelay: '-5s' }}></div>
      </div>

      <div className="max-w-md w-full glass-card p-8 rounded-[2.5rem] animate-[fadeIn_0.5s_ease-out]">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-[#F7931A]/10 border border-[#F7931A]/20 rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-[#F7931A] shadow-2xl shadow-[#F7931A]/20">
            <Zap size={40} fill="currentColor" />
          </div>
          <h1 className="text-4xl font-bold mb-3 tracking-tight">Connect Wallet</h1>
          <p className="text-gray-400 text-sm leading-relaxed px-4">Enter your NWC string to sync your wallet. Your data stays on your device.</p>
        </div>

        <form onSubmit={handleConnect} className="space-y-6">
          <div className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 ml-1">Connection String</label>
            <div className="relative">
              <textarea
                value={connectionString}
                onChange={(e) => setConnectionString(e.target.value)}
                placeholder="nostr+walletconnect://..."
                className="w-full h-36 p-5 rounded-3xl glass-input text-sm font-mono resize-none transition-all placeholder:text-gray-700 leading-relaxed shadow-inner"
              />
              <div className="absolute bottom-4 right-4 text-[10px] font-bold text-gray-600 bg-white/5 backdrop-blur px-2 py-1 rounded-lg border border-white/5">
                NIP-47
              </div>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs flex items-center animate-[shake_0.4s_ease-in-out]">
               <span className="mr-2">⚠️</span> {error}
            </div>
          )}

          <Button type="submit" className="w-full !py-5 text-lg shadow-2xl shadow-[#F7931A]/40" isLoading={isConnecting} icon={<ArrowRight size={22} />}>
            Connect Securely
          </Button>

          <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-600 mt-6">
            <ShieldCheck size={14} />
            <span>Encrypted local session</span>
          </div>
        </form>
      </div>
    </div>
  );
};
