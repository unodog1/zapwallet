
import React, { useState, useEffect } from 'react';
import { ConnectWallet } from './components/ConnectWallet';
import { Dashboard } from './components/Dashboard';
import { nwcService } from './services/nwc';

const App: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initWallet = async () => {
      const stored = localStorage.getItem('zap_wallet_nwc');
      if (stored) {
        try {
          const connection = nwcService.parseConnectionString(stored);
          if (connection) {
            const success = await nwcService.connect(connection);
            if (success) {
              setIsConnected(true);
            }
          }
        } catch (e) {
          console.error("Auto-connect failed:", e);
          localStorage.removeItem('zap_wallet_nwc');
        }
      }
      setIsInitializing(false);
    };

    initWallet();
  }, []);

  const handleDisconnect = () => {
    localStorage.removeItem('zap_wallet_nwc');
    setIsConnected(false);
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="text-center space-y-4">
           <div className="w-12 h-12 bg-[#F7931A] rounded-xl flex items-center justify-center mx-auto animate-pulse">
             <span className="font-bold text-white">Z</span>
           </div>
           <p className="text-gray-500 font-medium text-sm">Restoring session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white selection:bg-[#F7931A]/30">
      {isConnected ? (
        <Dashboard onDisconnect={handleDisconnect} />
      ) : (
        <ConnectWallet onConnect={() => setIsConnected(true)} />
      )}
    </div>
  );
};

export default App;
