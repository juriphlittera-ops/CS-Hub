import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { DAYS, getWeekLabel, getWeekRange, timeToMinutes, START_HOUR, END_HOUR, PIXELS_PER_HOUR, GRID_HEIGHT, detectOverlaps, cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Plus, Trash2, X, Users } from "lucide-react";

const SHIFT_COLORS = [
  "bg-blue-50/80 border-blue-200",
  "bg-emerald-50/80 border-emerald-200",
  "bg-violet-50/80 border-violet-200",
  "bg-amber-50/80 border-amber-200",
  "bg-rose-50/80 border-rose-200",
  "bg-cyan-50/80 border-cyan-200",
];

export function TeamSchedulePage() {
  const { state, addShift, removeShift, updateShift, getUserHours, showToast } = useApp();
  const [weekOffset, setWeekOffset] = useState(0);
  const [editingShift, setEditingShift] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");

  const weekShifts = state.shifts.filter((s) => s.weekOffset === weekOffset);
  const workers = state.users.filter((u) => u.role === "worker");

  const handleAddShift = (day: string) => {
    addShift({ day, startTime: "09:00", endTime: "14:00", label: "New Shift", workerIds: [], weekOffset });
    showToast("Shift added", "success");
  };

  const toggleWorkerOnShift = (shiftId: string, workerId: string) => {
    const shift = state.shifts.find((s) => s.id === shiftId);
    if (!shift) return;
    updateShift(shiftId, {
      workerIds: shift.workerIds.includes(workerId)
        ? shift.workerIds.filter((w) => w !== workerId)
        : [...shift.workerIds, workerId],
    });
  };

  const openEdit = (shiftId: string) => {
    const shift = state.shifts.find((s) => s.id === shiftId);
    if (!shift) return;
    setEditLabel(shift.label);
    setEditStart(shift.startTime);
    setEditEnd(shift.endTime);
    setEditingShift(shiftId);
  };

  const handleSaveEdit = () => {
    if (!editingShift) return;
    if (editLabel.trim()) updateShift(editingShift, { label: editLabel.trim() });
    if (editStart && editEnd) {
      const startMin = timeToMinutes(editStart);
      const endMin = timeToMinutes(editEnd);
      if (endMin - startMin >= 30) updateShift(editingShift, { startTime: editStart, endTime: editEnd });
    }
    setEditingShift(null);
    showToast("Shift updated", "success");
  };

  const hours: number[] = [];
  for (let h = START_HOUR; h <= END_HOUR; h++) hours.push(h);

  return (
    <div className="p-4 md:p-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Team Schedule</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {getWeekRange(weekOffset).start} - {getWeekRange(weekOffset).end}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl shadow-sm">
            <button onClick={() => setWeekOffset(weekOffset - 1)} className="p-2 hover:bg-slate-50 text-slate-500 rounded-l-xl tap-target">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 text-xs font-semibold text-slate-700 border-x border-slate-100 min-w-[120px] text-center">
              {getWeekLabel(weekOffset)}
            </span>
            <button onClick={() => setWeekOffset(weekOffset + 1)} className="p-2 hover:bg-slate-50 text-slate-500 rounded-r-xl tap-target">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          {weekOffset !== 0 && (
            <button onClick={() => setWeekOffset(0)} className="text-xs text-blue-500 hover:text-blue-600 font-semibold">
              Today
            </button>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {editingShift && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setEditingShift(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-5 z-10 slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Edit Shift</h3>
              <button onClick={() => setEditingShift(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 tap-target">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-500 mb-1.5 block">Label</label>
                <input value={editLabel} onChange={(e) => setEditLabel(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1.5 block">Start</label>
                  <input type="time" value={editStart} onChange={(e) => setEditStart(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1.5 block">End</label>
                  <input type="time" value={editEnd} onChange={(e) => setEditEnd(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 mb-2 block">Assigned Workers</label>
                <div className="flex flex-wrap gap-2">
                  {workers.map((w) => {
                    const shift = state.shifts.find((s) => s.id === editingShift);
                    const isAssigned = shift?.workerIds.includes(w.id);
                    return (
                      <button key={w.id} onClick={() => toggleWorkerOnShift(editingShift, w.id)} className={cn("px-3 py-1.5 rounded-xl text-xs font-medium border transition-all", isAssigned ? "bg-blue-50 border-blue-300 text-blue-700 shadow-sm" : "bg-white border-slate-200 text-slate-400")}>
                        {w.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={handleSaveEdit} className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-blue-500/20">Save</button>
                <button onClick={() => { removeShift(editingShift); setEditingShift(null); showToast("Shift deleted", "info"); }} className="px-4 py-2.5 border border-red-200 text-red-500 hover:bg-red-50 rounded-xl text-sm transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile: Day cards */}
      <div className="md:hidden space-y-3 mb-4">
        {DAYS.map((day) => {
          const dayShifts = weekShifts.filter((s) => s.day === day.id).sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <div key={day.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-slate-800">{day.full}</span>
                </div>
                <button onClick={() => handleAddShift(day.id)} className="p-1.5 rounded-lg hover:bg-blue-100 text-slate-400 hover:text-blue-600 tap-target">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 space-y-2">
                {dayShifts.length === 0 ? (
                  <p className="text-xs text-slate-300 py-3 text-center">No shifts</p>
                ) : (
                  dayShifts.map((shift) => {
                    const duration = (timeToMinutes(shift.endTime) - timeToMinutes(shift.startTime)) / 60;
                    const colorIdx = parseInt(shift.id.replace(/\D/g, "")) % SHIFT_COLORS.length;
                    return (
                      <button key={shift.id} onClick={() => openEdit(shift.id)} className={cn("w-full text-left p-3 rounded-xl border transition-all active:scale-[0.98]", SHIFT_COLORS[colorIdx])}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-bold text-slate-800">{shift.label}</span>
                          <span className="text-xs font-semibold text-slate-500 tabular-nums">{duration}h</span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">{shift.startTime} - {shift.endTime}</p>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {shift.workerIds.map((wid) => {
                            const w = state.users.find((u) => u.id === wid);
                            return w ? (
                              <span key={wid} className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/70 rounded-lg text-[10px] font-medium text-slate-600">
                                <Users className="w-2.5 h-2.5" />{w.name.split(" ")[0]}
                              </span>
                            ) : null;
                          })}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop: Grid */}
      <div className="hidden md:block overflow-x-auto pb-2">
        <div className="grid" style={{ gridTemplateColumns: "40px repeat(7, 1fr)", minWidth: "900px" }}>
          <div className="relative" style={{ height: `${GRID_HEIGHT + 40}px` }}>
            {hours.map((hour) => (
              <div key={hour} className="absolute right-1 text-[10px] font-medium text-slate-400 tabular-nums" style={{ top: `${(hour - START_HOUR) * PIXELS_PER_HOUR + 30}px`, transform: "translateY(-50%)" }}>
                {hour >= 24 ? `${(hour - 24).toString().padStart(2, "0")}:00` : `${hour.toString().padStart(2, "0")}:00`}
              </div>
            ))}
          </div>

          {DAYS.map((day, dayIdx) => {
            const dayShifts = weekShifts.filter((s) => s.day === day.id).sort((a, b) => a.startTime.localeCompare(b.startTime));
            const overlaps = detectOverlaps(dayShifts);

            return (
              <div key={day.id} className={cn("relative", dayIdx < 6 ? "border-r border-slate-100" : "")} style={{ height: `${GRID_HEIGHT + 40}px` }}>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-1 px-1.5">
                  <span className="text-[13px] font-bold text-slate-800">{day.label}</span>
                  <button onClick={() => handleAddShift(day.id)} className="p-1 rounded-lg hover:bg-blue-100 text-slate-400 hover:text-blue-600 transition-colors tap-target">
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="relative" style={{ height: `${GRID_HEIGHT}px` }}>
                  {hours.map((hour) => {
                    const top = (hour - START_HOUR) * PIXELS_PER_HOUR;
                    const isEven = hour % 2 === 0;
                    return (
                      <div key={hour} className="absolute left-0 right-0 pointer-events-none" style={{ top: `${top}px` }}>
                        <div className="w-full" style={{ height: "1px", backgroundColor: isEven ? "#e2e8f0" : "transparent", borderTop: isEven ? "none" : "1px dashed #f1f5f9" }} />
                      </div>
                    );
                  })}

                  {dayShifts.length === 0 && (
                    <div className="absolute left-0 right-0 flex items-center justify-center" style={{ top: "30%" }}>
                      <button onClick={() => handleAddShift(day.id)} className="flex flex-col items-center gap-1 px-3 py-4 rounded-xl border border-dashed border-slate-300 hover:border-blue-300 hover:bg-blue-50/30 transition-all">
                        <Plus className="w-4 h-4 text-slate-300" />
                        <span className="text-[10px] text-slate-400 font-medium">Add shift</span>
                      </button>
                    </div>
                  )}

                  {dayShifts.map((shift) => {
                    const startMin = timeToMinutes(shift.startTime);
                    const endMin = timeToMinutes(shift.endTime);
                    const duration = endMin - startMin;
                    const top = (startMin - START_HOUR * 60) / 60 * PIXELS_PER_HOUR;
                    const height = (duration / 60) * PIXELS_PER_HOUR;
                    const overlap = overlaps.get(shift.id);
                    const colWidth = overlap && overlap.total > 0 ? 100 / overlap.total : 100;
                    const left = overlap ? overlap.column * colWidth : 0;
                    const colorIdx = parseInt(shift.id.replace(/\D/g, "")) % SHIFT_COLORS.length;

                    return (
                      <button
                        key={shift.id}
                        onClick={() => openEdit(shift.id)}
                        className={cn("absolute rounded-xl border shadow-sm transition-all hover:shadow-md hover:scale-[1.02]", SHIFT_COLORS[colorIdx])}
                        style={{ top: `${top}px`, height: `${Math.max(height - 2, 24)}px`, left: `calc(${left}% + 2px)`, width: `calc(${colWidth}% - 4px)` }}
                      >
                        <div className="px-2 py-1.5 h-full flex flex-col justify-center">
                          <div className="flex items-center gap-1 min-w-0">
                            <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40 flex-shrink-0" />
                            <span className="text-[11px] font-bold text-slate-700 truncate leading-tight">{shift.label}</span>
                          </div>
                          <span className="text-[9px] text-slate-500 tabular-nums leading-tight">{shift.startTime} - {shift.endTime} ({duration / 60}h)</span>
                          <div className="flex gap-0.5 mt-auto pt-0.5 flex-wrap">
                            {shift.workerIds.map((wid) => {
                              const w = state.users.find((u) => u.id === wid);
                              return w ? <span key={wid} className="text-[9px] px-1 py-0.5 rounded bg-white/70 text-slate-600 font-medium">{w.name.split(" ")[0]}</span> : null;
                            })}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Worker Hours */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
        {workers.map((w) => (
          <div key={w.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold shadow-sm">{w.name.charAt(0)}</div>
              <span className="text-sm font-semibold text-slate-700">{w.name}</span>
            </div>
            <span className="text-base font-bold text-slate-900 tabular-nums">{getUserHours(w.id, weekOffset).toFixed(1)}h</span>
          </div>
        ))}
      </div>
    </div>
  );
}
