import React, { useState } from 'react';
import { 
  Shield, 
  Activity, 
  MessageSquare, 
  Zap, 
  Clock, 
  UserCheck, 
  Smartphone, 
  LogOut, 
  Radio, 
  ChevronDown,
  Navigation,
  HardHat,
  ShieldAlert,
  User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ 
  socketConnected, 
  peakHourStatus, 
  onSetPeakHour, 
  onOpenSimulator 
}) {
  const { 
    user, 
    switchRole, 
    logout, 
    setShowAuthModal, 
    setShowWhatsAppDrawer 
  } = useAuth();

  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  const roleConfigs = {
    citizen: { label: 'Citizen Portal', icon: Navigation, color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
    supervisor: { label: 'Supervisor / Builder', icon: HardHat, color: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
    police: { label: 'Police Control Room', icon: Shield, color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' },
    admin: { label: 'System Admin', icon: ShieldAlert, color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' }
  };

  const currentRoleCfg = roleConfigs[user?.role] || roleConfigs.citizen;
  const RoleIcon = currentRoleCfg.icon;

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        
        {/* Brand & Live Connection Status */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-emerald-400 p-0.5 shadow-lg shadow-cyan-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-heading font-extrabold text-slate-100 tracking-tight">
                FlowGuard
              </h1>
              <span className="text-[10px] bg-cyan-500/10 text-cyan-400 font-mono px-2 py-0.5 rounded border border-cyan-500/20">
                v1.0 Demo
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Smart Incident & Construction Signal Management
            </p>
          </div>
        </div>

        {/* Demo Fast-Forward Peak-Hour Simulator Controls */}
        <div className="hidden md:flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 p-1.5 rounded-xl text-xs">
          <div className="flex items-center gap-1 text-slate-400 font-semibold px-2">
            <Clock className="w-3.5 h-3.5 text-yellow-400" />
            <span>Time Sim:</span>
          </div>

          <button
            onClick={() => onSetPeakHour('OFF_PEAK')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-[11px] ${
              peakHourStatus?.window === 'OFF_PEAK' 
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Off-Peak (Normal)
          </button>

          <button
            onClick={() => onSetPeakHour('MORNING_PEAK')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-[11px] ${
              peakHourStatus?.window === 'MORNING_PEAK' 
                ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Morning Peak (9-12)
          </button>

          <button
            onClick={() => onSetPeakHour('EVENING_PEAK')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-[11px] ${
              peakHourStatus?.window === 'EVENING_PEAK' 
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Evening Peak (4-7)
          </button>
        </div>

        {/* Action Controls & User Role Swapper */}
        <div className="flex items-center gap-2">
          
          {/* Real-time Socket Indicator */}
          <div className="hidden lg:flex items-center gap-1.5 text-xs bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-xl font-mono">
            <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-slate-300">{socketConnected ? 'Socket Sync' : 'Connecting'}</span>
          </div>

          {/* WhatsApp Drawer Toggle Button */}
          <button
            onClick={() => setShowWhatsAppDrawer(true)}
            className="flex items-center gap-1.5 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/10"
            title="Open WhatsApp Simulated Live Messages Drawer"
          >
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">WhatsApp OTP Sandbox</span>
          </button>

          {/* Demo Role Swapper Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowRoleDropdown(!showRoleDropdown)}
              className={`flex items-center gap-2 border px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${currentRoleCfg.color}`}
            >
              <RoleIcon className="w-4 h-4" />
              <span>{user?.name || 'Guest User'}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>

            {showRoleDropdown && (
              <div 
                className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-2 z-50 space-y-1 backdrop-blur-xl"
                onMouseLeave={() => setShowRoleDropdown(false)}
              >
                <div className="px-3 py-2 border-b border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Switch Portal View (Demo Mode)
                  </span>
                  <p className="text-xs text-slate-200 font-bold truncate">{user?.name}</p>
                  <p className="text-[11px] text-cyan-400 font-mono">{user?.whatsapp_number}</p>
                </div>

                {Object.keys(roleConfigs).map((rKey) => {
                  const cfg = roleConfigs[rKey];
                  const Icon = cfg.icon;
                  return (
                    <button
                      key={rKey}
                      onClick={() => {
                        switchRole(rKey);
                        setShowRoleDropdown(false);
                      }}
                      className={`w-full text-left flex items-center justify-between p-2 rounded-xl text-xs font-semibold transition-all ${
                        user?.role === rKey 
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' 
                          : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4" />
                        <span>{cfg.label}</span>
                      </div>
                      {user?.role === rKey && <UserCheck className="w-3.5 h-3.5 text-cyan-400" />}
                    </button>
                  );
                })}

                <div className="border-t border-slate-800 pt-1">
                  <button
                    onClick={() => {
                      setShowAuthModal(true);
                      setShowRoleDropdown(false);
                    }}
                    className="w-full text-left p-2 rounded-xl text-xs text-cyan-400 hover:bg-slate-800 flex items-center gap-2 font-bold"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>WhatsApp OTP Auth Screen</span>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
}
