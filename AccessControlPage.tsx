import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Trash2, Shield, UserPlus, Crown, XCircle } from "lucide-react";

export function AccessControlPage() {
  const { state, addUser, removeUser, updatePermission, setUserRole, showToast } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [newUser, setNewUser] = useState({ username: "", name: "", email: "", password: "", role: "worker" as "owner" | "manager" | "worker" });

  const manager = state.users.find((u) => u.role === "manager");
  const owner = state.users.find((u) => u.role === "owner");
  const workers = state.users.filter((u) => u.role === "worker");

  const handleAddUser = () => {
    if (!newUser.username.trim()) { showToast("Enter a username", "error"); return; }
    if (!newUser.name.trim()) { showToast("Enter a name", "error"); return; }
    if (!newUser.email.trim()) { showToast("Enter an email", "error"); return; }
    if (!newUser.password.trim()) { showToast("Enter a password", "error"); return; }
    // If adding an owner, demote any existing owner first
    const result = addUser(newUser.username, newUser.name, newUser.email, newUser.password, newUser.role);
    if (result && newUser.role === "owner" && owner) {
      setUserRole(owner.id, "worker");
    }
    setNewUser({ username: "", name: "", email: "", password: "", role: "worker" });
    setShowAdd(false);
  };

  const handleSetOwner = (userId: string) => {
    // Demote current owner if exists
    if (owner) {
      setUserRole(owner.id, "worker");
    }
    setUserRole(userId, "owner");
  };

  const handleRemoveOwner = () => {
    if (!owner) return;
    setUserRole(owner.id, "worker");
    showToast("Owner role removed", "info");
  };

  const getPermission = (userId: string) => {
    return state.permissions.find((p) => p.userId === userId) || {
      userId, canViewTeamSchedule: false, canViewIncome: false, canEditInventory: false, canEditProjects: false, canManageUsers: false,
    };
  };

  const Toggle = ({ active, onChange }: { active: boolean; onChange: () => void }) => (
    <button onClick={onChange} className={`w-10 h-5 rounded-full transition-colors relative ${active ? "bg-blue-500" : "bg-slate-200"}`}>
      <div className={`w-4 h-4 bg-white rounded-full shadow-sm absolute top-0.5 transition-transform ${active ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Access Control</h1>
          <p className="text-xs text-slate-400 mt-0.5">Manage users, roles, and permissions</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-sm shadow-blue-500/20 tap-target">
          <UserPlus className="w-4 h-4" /> Add User
        </button>
      </div>

      {/* Manager Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm">
            {manager?.name?.charAt(0) || "J"}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">{manager?.name || "Manager"}</span>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-[10px] font-semibold">Manager</span>
            </div>
            <p className="text-xs text-slate-400">Full access to all features. Cannot be removed.</p>
          </div>
          <Shield className="w-5 h-5 text-blue-500" />
        </div>
      </div>

      {/* Owner Card */}
      {owner ? (
        <div className="bg-white border border-amber-200 rounded-2xl p-4 mb-4 shadow-sm bg-amber-50/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center text-white font-bold text-sm">
              {owner.name.charAt(0)}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900">{owner.name}</span>
                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-[10px] font-semibold flex items-center gap-1">
                  <Crown className="w-3 h-3" /> Owner
                </span>
              </div>
              <p className="text-xs text-slate-400">Receives forwarded leave requests for final approval</p>
            </div>
            <button
              onClick={handleRemoveOwner}
              className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
              title="Remove owner role"
            >
              <XCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-4 mb-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400">
              <Crown className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <span className="text-sm font-semibold text-slate-500">No Owner Designated</span>
              <p className="text-xs text-slate-400">Manager can approve leave requests directly without forwarding</p>
            </div>
          </div>
        </div>
      )}

      {/* Add User Form */}
      {showAdd && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-4 shadow-sm slide-up">
          <h3 className="text-sm font-bold mb-4">New User</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Username *</label>
              <input value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} placeholder="Login username" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Password *</label>
              <input type="text" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="Login password" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Full Name *</label>
              <input value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder="Display name" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Email *</label>
              <input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder="Email address" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500" />
            </div>
          </div>
          <div className="flex items-center gap-3 mb-4">
            <label className="text-xs font-semibold text-slate-500">Role:</label>
            <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value as "owner" | "manager" | "worker" })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
              <option value="worker">Team Member</option>
              <option value="owner">Owner</option>
            </select>
            {owner && newUser.role === "owner" && (
              <p className="text-xs text-amber-600">This will replace {owner.name} as owner</p>
            )}
          </div>
          <button onClick={handleAddUser} className="w-full sm:w-auto px-6 py-2.5 bg-blue-500 text-white rounded-xl text-sm font-semibold hover:bg-blue-600 transition-colors">Create User</button>
        </div>
      )}

      {/* Workers Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-700">Team Members</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">User</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-center">Team Schedule</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-center">Income</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-center">Edit Stock</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-center">Edit Projects</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-center">Manage Users</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-center">Owner</th>
                <th className="px-4 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {workers.map((worker) => {
                const perm = getPermission(worker.id);
                return (
                  <tr key={worker.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center text-white text-[10px] font-bold">{worker.name.charAt(0)}</div>
                        <div>
                          <p className="text-xs font-semibold text-slate-700">{worker.name}</p>
                          <p className="text-[10px] text-slate-400">@{worker.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center"><Toggle active={perm.canViewTeamSchedule} onChange={() => updatePermission(worker.id, { canViewTeamSchedule: !perm.canViewTeamSchedule })} /></td>
                    <td className="px-4 py-3 text-center"><Toggle active={perm.canViewIncome} onChange={() => updatePermission(worker.id, { canViewIncome: !perm.canViewIncome })} /></td>
                    <td className="px-4 py-3 text-center"><Toggle active={perm.canEditInventory} onChange={() => updatePermission(worker.id, { canEditInventory: !perm.canEditInventory })} /></td>
                    <td className="px-4 py-3 text-center"><Toggle active={perm.canEditProjects} onChange={() => updatePermission(worker.id, { canEditProjects: !perm.canEditProjects })} /></td>
                    <td className="px-4 py-3 text-center"><Toggle active={perm.canManageUsers} onChange={() => updatePermission(worker.id, { canManageUsers: !perm.canManageUsers })} /></td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleSetOwner(worker.id)}
                        className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1 mx-auto px-2 py-1 rounded-lg hover:bg-amber-50 transition-colors"
                        title="Set as Owner"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Set</span>
                      </button>
                    </td>
                    <td className="px-4 py-3"><button onClick={() => { removeUser(worker.id); showToast("User removed", "info"); }} className="text-slate-300 hover:text-red-400 p-1"><Trash2 className="w-3.5 h-3.5" /></button></td>
                  </tr>
                );
              })}
              {workers.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-400">No workers yet. Add your first team member.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
