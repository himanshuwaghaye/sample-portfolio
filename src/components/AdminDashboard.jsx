import React, { useState, useEffect } from 'react';
import { ShieldAlert, Users, Clock, Database, CheckCircle2, UserCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard({ 
  intersections = [], 
  incidents = [], 
  constructionReports = [], 
  logs = [], 
  onRefresh 
}) {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      setUsers(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleUpdateRole = async (userId, newRole) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`User #${userId} role upgraded to ${newRole.toUpperCase()}`);
        fetchUsers();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950/40 to-slate-900 border border-purple-500/30 rounded-2xl p-5 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30">
                PORTAL: SYSTEM ADMIN
              </span>
              <span className="text-xs text-slate-400 font-medium">Logged in as {user?.name}</span>
            </div>
            <h2 className="text-xl font-heading font-bold text-slate-100">
              FlowGuard Platform Administration & User Registry
            </h2>
          </div>
        </div>
      </div>

      {message && (
        <div className="bg-purple-950/60 border border-purple-500/40 text-purple-300 p-3 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* User Role Management Table */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-400" />
            <h3 className="font-heading font-bold text-slate-100 text-base">
              User Directory & Role Assignments
            </h3>
          </div>
          <button 
            onClick={fetchUsers}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-white bg-slate-800 p-2 rounded-xl"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Users</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px]">
              <tr>
                <th className="p-3">User ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">WhatsApp Number</th>
                <th className="p-3">Current Assigned Role</th>
                <th className="p-3 text-right">Action / Re-assign Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-900/50">
                  <td className="p-3 font-mono text-slate-400">#{u.id}</td>
                  <td className="p-3 font-bold text-slate-100">{u.name}</td>
                  <td className="p-3 font-mono text-cyan-400">{u.whatsapp_number}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase font-bold ${
                      u.role === 'admin' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                      u.role === 'police' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' :
                      u.role === 'supervisor' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                      'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <select
                      value={u.role}
                      onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                      className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-lg p-1.5 focus:outline-none focus:border-purple-500"
                    >
                      <option value="citizen">Citizen</option>
                      <option value="supervisor">Supervisor / Builder</option>
                      <option value="police">Traffic Police</option>
                      <option value="admin">System Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Database System Snapshot */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-semibold">Total Intersections</span>
          <p className="text-2xl font-bold font-heading text-slate-100">{intersections.length}</p>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-semibold">Total Incidents</span>
          <p className="text-2xl font-bold font-heading text-red-400">{incidents.length}</p>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-semibold">Construction Reports</span>
          <p className="text-2xl font-bold font-heading text-orange-400">{constructionReports.length}</p>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-semibold">Audit Log Entries</span>
          <p className="text-2xl font-bold font-heading text-cyan-400">{logs.length}</p>
        </div>
      </div>

    </div>
  );
}
