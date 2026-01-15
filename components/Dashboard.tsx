
import React, { useEffect, useState, useCallback } from 'react';
import { ArrowUpRight, ArrowDownLeft, RefreshCw, Copy, Check, QrCode, AlertTriangle, AtSign, Zap as ZapIcon } from 'https://esm.sh/lucide-react@0.292.0?external=react,react-dom';
import { motion, AnimatePresence } from 'https://esm.sh/framer-motion@11.0.8?external=react,react-dom';
import QRCode from 'https://esm.sh/qrcode@1.5.3';
import { AnimatedCounter } from './AnimatedCounter';
import { Button } from './Button';
import { Transaction, TransactionType, TransactionStatus } from '../types';
import { nwcService } from '../services/nwc';

interface DashboardProps {
  onDisconnect: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onDisconnect }) => {
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<'send' | 'receive' | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshData = useCallback(async (manual = false) => {
    setIsLoading(true);
    setError(null);
    
    if (manual) {
      // Increment key to force AnimatedCounter remount/reset animation
      setRefreshKey(prev => prev + 1);
    }
    
    try {
      const bal = await nwcService.getBalance();
      setBalance(bal);
    } catch (error: any) {
      console.error("Failed to fetch balance:", error);
      setError("Failed to sync balance. Check connection.");
    }

    try {
      const txs = await nwcService.getTransactions();
      setTransactions(txs);
    } catch (error) {
      console.warn("Failed to fetch transactions:", error);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    refreshData();
    const interval = setInterval(() => refreshData(false), 30000);
    return () => clearInterval(interval);
  }, [refreshData]);

  return (
    <div className="min-h-screen pb-20 relative overflow-hidden bg-[#050505]">
      {/* Dynamic Background Blobs */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className="absolute top-[20%] right-[-10%] w-[40%] h-[40%] bg-orange-600/10 rounded-full blur-[120px] animate-float"></div>
        <div className="absolute bottom-[20%] left-[-10%] w-[40%] h-[40%] bg-blue-600/5 rounded-full blur-[120px] animate-float" style={{ animationDelay: '-3s' }}></div>
      </div>

      {/* Top Bar */}
      <header className="p-6 flex justify-between items-center glass border-b border-white/5 sticky top-0 z-40">
        <div className="flex items-center gap-3">
           <div className="w-10 h-10 bg-[#F7931A] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#F7931A]/30 transition-transform hover:scale-105">
             <ZapIcon size={20} fill="currentColor" />
           </div>
           <span className="font-bold text-xl tracking-tight">Zap</span>
        </div>
        <div className="flex items-center gap-3">
            <button 
                onClick={() => refreshData(true)}
                className={`p-2.5 rounded-2xl hover:bg-white/10 transition-all border border-transparent hover:border-white/10 ${isLoading ? 'animate-spin' : ''}`}
            >
                <RefreshCw size={20} className="text-gray-400" />
            </button>
            <div className="h-5 w-[1px] bg-white/10 mx-1"></div>
            <button onClick={onDisconnect} className="text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors">
                Log out
            </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6 space-y-10 relative z-10">
        
        {/* Error Banner */}
        {error && (
            <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-center gap-3 text-sm shadow-xl"
            >
                <AlertTriangle size={18} />
                <span className="font-medium">{error}</span>
            </motion.div>
        )}

        {/* Balance Card - 3D Effect */}
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card glass-card-3d rounded-[2.5rem] p-10 text-center relative overflow-hidden group hover:scale-[1.005] transition-transform duration-500"
        >
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#F7931A] to-transparent opacity-60"></div>
            <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none"></div>
            
            <p className="text-gray-500 font-bold mb-3 uppercase tracking-widest text-[10px]">Current Balance</p>
            <div className="text-7xl font-bold text-white mb-3 tracking-tighter flex items-center justify-center gap-1 font-mono drop-shadow-2xl">
                <AnimatedCounter key={refreshKey} value={balance} startAtZero={refreshKey > 0} />
                <span className="text-2xl text-[#F7931A] mt-6 ml-2 font-sans opacity-80">sats</span>
            </div>
            
            <div className="grid grid-cols-2 gap-5 mt-10">
                <Button 
                    variant="secondary" 
                    className="w-full !py-5 rounded-3xl hover-3d !border-white/5"
                    onClick={() => setActiveModal('receive')}
                >
                    <ArrowDownLeft className="text-green-400 mr-2" size={20} />
                    Receive
                </Button>
                <Button 
                    className="w-full !py-5 rounded-3xl hover-3d shadow-[#F7931A]/30"
                    onClick={() => setActiveModal('send')}
                >
                    <ArrowUpRight className="text-white mr-2" size={20} />
                    Send
                </Button>
            </div>
        </motion.div>

        {/* Transactions Section */}
        <div className="space-y-6">
            <div className="flex justify-between items-center px-4">
                <h3 className="text-xl font-bold text-gray-200">Recent Activity</h3>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Synchronized</span>
                </div>
            </div>
            <div className="space-y-4">
                {transactions.map((tx, idx) => (
                    <motion.div 
                        key={tx.payment_hash + idx}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="glass-card p-5 rounded-3xl flex items-center justify-between hover:bg-white/[0.04] transition-all cursor-pointer group border-white/[0.05]"
                    >
                        <div className="flex items-center gap-5">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all group-hover:scale-110 shadow-lg ${
                                tx.type === TransactionType.INCOMING 
                                ? 'bg-green-500/10 text-green-400 shadow-green-500/5' 
                                : 'bg-red-500/10 text-red-400 shadow-red-500/5'
                            }`}>
                                {tx.type === TransactionType.INCOMING ? <ArrowDownLeft size={24} /> : <ArrowUpRight size={24} />}
                            </div>
                            <div>
                                <p className="font-bold text-white tracking-tight">
                                    {tx.type === TransactionType.INCOMING ? 'Received' : 'Sent'}
                                </p>
                                <p className="text-[10px] text-gray-600 font-bold uppercase tracking-widest mt-0.5">
                                    {new Date(tx.created_at * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} • {new Date(tx.created_at * 1000).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className={`text-lg font-mono font-bold tracking-tight ${
                                tx.type === TransactionType.INCOMING ? 'text-green-400' : 'text-white'
                            }`}>
                                {tx.type === TransactionType.INCOMING ? '+' : '-'}{tx.amount.toLocaleString()}
                            </p>
                            <div className="flex items-center justify-end gap-1 mt-1">
                                <p className={`text-[9px] uppercase font-black tracking-[0.2em] ${
                                    tx.status === TransactionStatus.CONFIRMED ? 'text-gray-600' : 'text-orange-500'
                                }`}>{tx.status}</p>
                            </div>
                        </div>
                    </motion.div>
                ))}

                {transactions.length === 0 && !isLoading && (
                    <div className="text-center py-20 glass-card rounded-[2.5rem] border-dashed border-white/5">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-700">
                          <ZapIcon size={28} />
                        </div>
                        <p className="text-gray-600 font-medium">No activity yet</p>
                    </div>
                )}
                
                {transactions.length === 0 && isLoading && (
                     <div className="text-center py-20">
                        <div className="w-8 h-8 border-2 border-white/10 border-t-white/40 rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-gray-600 text-xs uppercase tracking-widest font-bold">Scanning Lightning Network...</p>
                    </div>
                )}
            </div>
        </div>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {activeModal && (
            <ModalOverlay onClose={() => setActiveModal(null)}>
                {activeModal === 'send' ? (
                    <SendForm onClose={() => { setActiveModal(null); refreshData(true); }} />
                ) : (
                    <ReceiveForm onClose={() => { setActiveModal(null); refreshData(true); }} />
                )}
            </ModalOverlay>
        )}
      </AnimatePresence>
    </div>
  );
};

// Modal Components helpers

const ModalOverlay: React.FC<{ children: React.ReactNode; onClose: () => void }> = ({ children, onClose }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={onClose}
        />
        <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 40 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 40 }}
            className="relative w-full max-w-md glass-card rounded-[2.5rem] p-8 shadow-2xl z-10 overflow-hidden"
        >
            <div className="absolute top-4 right-6">
                <button onClick={onClose} className="text-gray-600 hover:text-white transition-colors text-2xl font-light">&times;</button>
            </div>
            {children}
        </motion.div>
    </div>
);

const SendForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [recipient, setRecipient] = useState('');
    const [amount, setAmount] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [status, setStatus] = useState<'idle' | 'resolving' | 'success' | 'error'>('idle');
    const [errorMessage, setErrorMessage] = useState('');

    const isLnAddress = (str: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str.trim());

    const resolveLnAddress = async (address: string, amountSats: number) => {
        const [name, domain] = address.trim().split('@');
        const lnurlpUrl = `https://${domain}/.well-known/lnurlp/${name}`;
        
        const response = await fetch(lnurlpUrl);
        const data = await response.json();
        
        if (!data.callback) throw new Error("Invalid LN Address response");
        
        const msats = amountSats * 1000;
        
        if (data.minSendable && msats < data.minSendable) throw new Error(`Amount too low. Min: ${data.minSendable/1000} sats`);
        if (data.maxSendable && msats > data.maxSendable) throw new Error(`Amount too high. Max: ${data.maxSendable/1000} sats`);

        const callbackUrl = new URL(data.callback);
        callbackUrl.searchParams.set('amount', msats.toString());
        
        const res = await fetch(callbackUrl.toString());
        const resData = await res.json();
        
        if (!resData.pr) throw new Error("Failed to get payment request from provider");
        
        return resData.pr as string;
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSending(true);
        setStatus('idle');
        setErrorMessage('');

        try {
            let invoiceToPay = recipient.trim();

            if (isLnAddress(recipient)) {
                setStatus('resolving');
                if (!amount || isNaN(Number(amount))) throw new Error("Please enter a valid amount");
                invoiceToPay = await resolveLnAddress(recipient, Number(amount));
            }

            if (!invoiceToPay.toLowerCase().startsWith('lnbc')) {
                throw new Error("Invalid lightning invoice or address");
            }

            await nwcService.payInvoice(invoiceToPay);
            setStatus('success');
            setTimeout(onClose, 2000);
        } catch (e: any) {
            console.error(e);
            setStatus('error');
            setErrorMessage(e.message || "Payment failed. Check invoice or balance.");
        } finally {
            setIsSending(false);
        }
    };

    if (status === 'success') {
        return (
            <div className="text-center py-10">
                <div className="w-20 h-20 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-green-500/20">
                    <Check size={40} strokeWidth={3} />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">Payment Sent!</h3>
                <p className="text-gray-500 font-medium">Your Bitcoin has been broadcast.</p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSend} className="space-y-8">
            <div>
                <h3 className="text-2xl font-bold text-white mb-1 tracking-tight">Send Bitcoin</h3>
                <p className="text-xs text-gray-500 font-medium uppercase tracking-widest opacity-60">Lightning Network</p>
            </div>

            <div className="space-y-6">
                <div className="space-y-3">
                    <label className="text-[10px] uppercase font-black tracking-[0.2em] text-gray-500 ml-1">Recipient</label>
                    <div className="relative group">
                        <div className="absolute left-4 top-4 text-gray-600 group-focus-within:text-[#F7931A] transition-colors">
                            {isLnAddress(recipient) ? <AtSign size={20} /> : <ZapIcon size={20} />}
                        </div>
                        <textarea 
                            value={recipient}
                            onChange={(e) => setRecipient(e.target.value)}
                            placeholder="user@domain.com or lnbc..."
                            className="w-full h-28 pl-12 pr-5 py-4 bg-black/40 border border-white/5 rounded-3xl text-sm font-mono text-white resize-none focus:border-[#F7931A] outline-none transition-all shadow-inner placeholder:text-gray-700"
                        />
                    </div>
                </div>

                <AnimatePresence>
                    {isLnAddress(recipient) && (
                        <motion.div 
                            initial={{ height: 0, opacity: 0, y: -10 }}
                            animate={{ height: 'auto', opacity: 1, y: 0 }}
                            exit={{ height: 0, opacity: 0, y: -10 }}
                            className="space-y-3 overflow-hidden"
                        >
                            <label className="text-[10px] uppercase font-black tracking-[0.2em] text-gray-500 ml-1">Amount (Sats)</label>
                            <input 
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="0"
                                className="w-full p-4 bg-black/40 border border-white/5 rounded-2xl text-2xl font-mono text-white focus:border-[#F7931A] outline-none text-center shadow-inner"
                                autoFocus
                            />
                        </motion.div>
                    )}
                </AnimatePresence>

                {status === 'error' && (
                    <motion.div initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="text-red-400 text-xs bg-red-500/10 p-4 rounded-2xl flex items-center gap-3 border border-red-500/10">
                        <AlertTriangle size={16} />
                        <span className="font-medium">{errorMessage}</span>
                    </motion.div>
                )}
                
                <Button 
                    type="submit" 
                    className="w-full !py-5 rounded-3xl text-lg shadow-xl" 
                    disabled={!recipient || (isLnAddress(recipient) && !amount)}
                    isLoading={isSending}
                >
                    {status === 'resolving' ? 'Resolving Address...' : 'Pay Invoice'}
                </Button>
            </div>
        </form>
    );
};

const ReceiveForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [amount, setAmount] = useState('');
    const [invoice, setInvoice] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);

    const generate = async (e: React.FormEvent) => {
        e.preventDefault();
        if(!amount) return;
        setIsLoading(true);
        try {
            const inv = await nwcService.makeInvoice(parseInt(amount));
            setInvoice(inv);
        } catch(e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (invoice && canvasRef.current) {
            QRCode.toCanvas(canvasRef.current, invoice, {
                width: 240,
                margin: 2,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                }
            }, (error) => {
                if (error) console.error(error);
            });
        }
    }, [invoice]);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(invoice);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="text-center space-y-6">
            <div className="mb-2">
                <h3 className="text-2xl font-bold text-white mb-1 tracking-tight">Receive Bitcoin</h3>
                <p className="text-xs text-gray-500 font-medium uppercase tracking-widest opacity-60">Generate Invoice</p>
            </div>
            
            {!invoice ? (
                <form onSubmit={generate} className="space-y-6">
                    <div className="space-y-3">
                        <label className="text-[10px] uppercase font-black tracking-[0.2em] text-gray-500 ml-1 block text-left">Amount (Sats)</label>
                        <input 
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0"
                            className="w-full p-5 bg-black/40 border border-white/5 rounded-3xl text-3xl font-mono text-white focus:border-[#F7931A] outline-none text-center shadow-inner"
                            autoFocus
                        />
                    </div>
                    <Button type="submit" className="w-full !py-5 rounded-3xl text-lg" isLoading={isLoading} disabled={!amount}>
                        Create Invoice
                    </Button>
                </form>
            ) : (
                <div className="space-y-8 animate-[fadeIn_0.5s_ease-out]">
                    <div className="bg-white p-6 rounded-[2.5rem] inline-block mx-auto shadow-2xl relative">
                        <div className="absolute inset-0 border-[10px] border-white rounded-[2.5rem] pointer-events-none"></div>
                        <canvas ref={canvasRef} />
                    </div>
                    <div className="space-y-3">
                        <p className="text-4xl font-bold text-white font-mono tracking-tighter">{parseInt(amount).toLocaleString()} Sats</p>
                        <div className="bg-black/30 p-3 rounded-2xl border border-white/5">
                            <p className="text-[9px] text-gray-500 max-w-[240px] truncate mx-auto font-mono">{invoice}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                         <Button variant="secondary" className="rounded-2xl !py-4" onClick={() => setInvoice('')}>
                            New
                        </Button>
                        <Button variant="primary" className="rounded-2xl !py-4" onClick={copyToClipboard}>
                            {copied ? <Check size={18} strokeWidth={3} /> : <Copy size={18} />}
                            <span className="ml-2 font-bold">{copied ? 'Done' : 'Copy'}</span>
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};
