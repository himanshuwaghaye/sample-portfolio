import React, { useState, useEffect } from 'react';
import { MessageSquare, Copy, Check, X, Smartphone, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function WhatsAppSimModal() {
  const { showWhatsAppDrawer, setShowWhatsAppDrawer } = useAuth();
  const [messages, setMessages] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/whatsapp/logs');
      const data = await res.json();
      setMessages(data);
    } catch (e) {
      console.error('Failed to fetch WA logs', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (showWhatsAppDrawer) {
      fetchLogs();
    }
  }, [showWhatsAppDrawer]);

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!showWhatsAppDrawer) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-md bg-slate-950/95 border-l border-slate-800 shadow-2xl z-50 backdrop-blur-xl flex flex-col transition-all duration-300">
      {/* WhatsApp Header */}
      <div className="bg-emerald-900/40 border-b border-emerald-700/30 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-slate-100 flex items-center gap-2 text-sm">
              FlowGuard WhatsApp Gateway
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono">
                Meta Cloud API
              </span>
            </h3>
            <p className="text-xs text-slate-400">Real-time dispatch sandbox for demo verification</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={fetchLogs} 
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            title="Refresh logs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button 
            onClick={() => setShowWhatsAppDrawer(false)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Phone Screen Simulated Wallpaper */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/50 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6">
            <Smartphone className="w-12 h-12 text-slate-600 mb-3 animate-bounce" />
            <p className="text-sm text-slate-400 font-medium">No WhatsApp messages dispatched yet.</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Request an OTP via the Login modal or trigger an authentication test to view real-time WhatsApp delivery logs.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3 relative group">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-400">FlowGuard Verification</span>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </span>
              </div>

              <div className="bg-emerald-950/30 border border-emerald-900/40 p-3 rounded-xl">
                <p className="text-xs text-slate-200 leading-relaxed font-sans">
                  {msg.message}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                <span>Recipient: <strong className="text-slate-200">{msg.to}</strong></span>
                
                {msg.otp && (
                  <button
                    onClick={() => copyToClipboard(msg.otp, msg.id)}
                    className="flex items-center gap-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 px-2.5 py-1 rounded-lg border border-emerald-500/30 transition-all text-xs font-medium"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied OTP!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy OTP ({msg.otp})</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-slate-800 bg-slate-900/80 text-[11px] text-slate-500 text-center">
        💡 Meta WhatsApp Cloud API Endpoint hooked — logs captured via WebSocket
      </div>
    </div>
  );
}
