import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS, cn } from "@/lib/utils";
import { Plus, Trash2, Save } from "lucide-react";

export function ProjectsPage() {
  const { state, addProject, updateProject, removeProject, showToast } = useApp();
  const isManager = state.currentUser?.role === "manager";
  const [showAdd, setShowAdd] = useState(false);
  const [newProject, setNewProject] = useState({ name: "", description: "", dueDate: "", leaderId: "" });
  const [editingProgress, setEditingProgress] = useState<string | null>(null);
  const [progressVal, setProgressVal] = useState("");

  const workers = state.users.filter((u) => u.role === "worker");
  const stats = {
    active: state.projects.filter((p) => p.status === "active").length,
    completed: state.projects.filter((p) => p.status === "completed").length,
    hold: state.projects.filter((p) => p.status === "on_hold").length,
  };

  const handleAdd = () => {
    if (!newProject.name.trim()) { showToast("Enter project name", "error"); return; }
    addProject({ ...newProject, progress: 0, status: "planning", createdBy: state.currentUser?.id || "", leaderId: newProject.leaderId || workers[0]?.id || "" });
    setNewProject({ name: "", description: "", dueDate: "", leaderId: "" });
    setShowAdd(false);
    showToast("Project created", "success");
  };

  const getProgressColor = (p: number) => p >= 80 ? "from-emerald-400 to-emerald-500" : p >= 50 ? "from-blue-400 to-blue-500" : p >= 20 ? "from-amber-400 to-amber-500" : "from-slate-300 to-slate-400";

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Projects</h1>
          <p className="text-xs text-slate-400 mt-0.5">Track progress and leads</p>
        </div>
        {isManager && (
          <button onClick={() => setShowAdd(!showAdd)} className="px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-sm shadow-blue-500/20 tap-target">
            <Plus className="w-4 h-4" /> New Project
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"><p className="text-xs text-blue-500 font-semibold mb-1">Active</p><p className="text-2xl font-bold text-slate-900">{stats.active}</p></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"><p className="text-xs text-emerald-500 font-semibold mb-1">Completed</p><p className="text-2xl font-bold text-slate-900">{stats.completed}</p></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"><p className="text-xs text-amber-500 font-semibold mb-1">On Hold</p><p className="text-2xl font-bold text-slate-900">{stats.hold}</p></div>
      </div>

      {showAdd && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-4 shadow-sm slide-up">
          <h3 className="text-sm font-bold mb-3">New Project</h3>
          <input value={newProject.name} onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} placeholder="Project name" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm mb-2" />
          <textarea value={newProject.description} onChange={(e) => setNewProject({ ...newProject, description: e.target.value })} placeholder="Description" rows={2} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm mb-2" />
          <div className="flex gap-2">
            <input type="date" value={newProject.dueDate} onChange={(e) => setNewProject({ ...newProject, dueDate: e.target.value })} className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm flex-1" />
            <select value={newProject.leaderId} onChange={(e) => setNewProject({ ...newProject, leaderId: e.target.value })} className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm flex-1">
              <option value="">Select leader</option>
              {workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <button onClick={handleAdd} className="w-full mt-3 py-2.5 bg-blue-500 text-white rounded-xl text-sm font-semibold hover:bg-blue-600">Create Project</button>
        </div>
      )}

      <div className="space-y-3">
        {state.projects.map((project) => {
          const leader = state.users.find((u) => u.id === project.leaderId);
          const isEditing = editingProgress === project.id;
          return (
            <div key={project.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900">{project.name}</h3>
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${PROJECT_STATUS_COLORS[project.status]}`}>{PROJECT_STATUS_LABELS[project.status]}</span>
                  </div>
                  <p className="text-xs text-slate-500">{project.description}</p>
                </div>
                {isManager && <button onClick={() => { removeProject(project.id); showToast("Removed", "info"); }} className="text-slate-300 hover:text-red-400 p-1 ml-2"><Trash2 className="w-4 h-4" /></button>}
              </div>

              <div className="flex items-center gap-3 mb-3">
                <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-500", getProgressColor(project.progress))} style={{ width: `${project.progress}%` }} />
                </div>
                {isManager && isEditing ? (
                  <div className="flex items-center gap-1">
                    <input type="number" min="0" max="100" defaultValue={project.progress} onChange={(e) => setProgressVal(e.target.value)} className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-sm" autoFocus />
                    <button onClick={() => { updateProject(project.id, { progress: parseInt(progressVal) || 0 }); setEditingProgress(null); showToast("Updated", "success"); }} className="text-emerald-500 p-1"><Save className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <button onClick={() => isManager && setEditingProgress(project.id)} className={cn("text-sm font-bold tabular-nums text-slate-700", isManager && "cursor-pointer hover:text-blue-500")}>{project.progress}%</button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                {leader && <span className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center text-white text-[9px] font-bold">{leader.name.charAt(0)}</div>{leader.name}</span>}
                <span>Due: {project.dueDate || "TBD"}</span>
                {isManager && (
                  <select value={project.status} onChange={(e) => { updateProject(project.id, { status: e.target.value as any }); showToast("Updated", "success"); }} className="text-xs border border-slate-200 rounded-lg px-2 py-1">
                    <option value="planning">Planning</option><option value="active">Active</option><option value="on_hold">On Hold</option><option value="completed">Completed</option>
                  </select>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
