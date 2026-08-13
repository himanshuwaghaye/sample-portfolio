import React, { useState } from 'react';
import { MessageSquare, ArrowRight, ShieldCheck, Check, X, Smartphone, Sparkles, Copy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal() {
  const { showAuthModal, setShowAuthModal, loginWithOtp, setShowWhatsAppDrawer } = useAuth();
  
  const [step, setStep] = useState(1); // 1: Name + WhatsApp Number, 2: OTP Verification
  const [name, setName] = useState('Officer Sarah Davis');
  const [whatsappNumber, setWhatsappNumber] = useState('+15550192831');
  const [otp, setOtp] = useState('');
  const [simulatedOtp, setSimulatedOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!showAuthModal) return null;

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, whatsappNumber })
      });
      const data = await res.json();
      if (data.success) {
        setSimulatedOtp(data.simulatedOtp);
        setOtp(data.simulatedOtp); // Auto-fill for hackathon testing convenience!
        setStep(2);
        setShowWhatsAppDrawer(true); // Open simulated WhatsApp drawer automatically
      } else {
        setError(data.error || 'Failed to send WhatsApp OTP');
      }
    } catch (err) {
      console.error(err);
      setError('Connection error requesting OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, whatsappNumber, otp })
      });
      const data = await res.json();
      if (data.success) {
        loginWithOtp(data.user, data.token);
      } else {
        setError(data.error || 'Invalid OTP code');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-lg z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-500/10 rounded-full blur-3xl -z-10" />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-slate-100 text-base flex items-center gap-2">
                FlowGuard Auth
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono">
                  WhatsApp OTP
                </span>
              </h3>
              <p className="text-xs text-slate-400">Secure Meta Cloud API OTP Login</p>
            </div>
          </div>
          <button 
            onClick={() => setShowAuthModal(false)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="bg-red-950/60 border border-red-500/40 text-red-300 p-3 rounded-xl text-xs">
            {error}
          </div>
        )}

        {/* Step 1: Collect Name & WhatsApp Number */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Officer Sarah Davis"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">WhatsApp Phone Number</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="+1 (555) 019-2831"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 font-mono"
                />
                <Smartphone className="w-4 h-4 text-slate-500 absolute right-3 top-3" />
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                OTP will be dispatched via WhatsApp Meta Cloud API & synced to demo drawer.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Dispatching OTP...' : 'Send WhatsApp OTP Code'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Step 2: Verify 6-Digit OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="bg-emerald-950/40 border border-emerald-500/30 p-3 rounded-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300">OTP Sent to: <strong className="text-emerald-400 font-mono">{whatsappNumber}</strong></span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-[10px] text-cyan-400 hover:underline"
                >
                  Edit Number
                </button>
              </div>
              {simulatedOtp && (
                <div className="text-[11px] text-emerald-300 font-mono flex items-center gap-1.5 pt-1 border-t border-emerald-900/50">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Simulated OTP Code: <strong>{simulatedOtp}</strong> (Auto-filled)</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Enter 6-Digit OTP</label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-center text-lg font-mono font-bold tracking-widest text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Verifying OTP...' : 'Verify OTP & Authorize Session'}</span>
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
