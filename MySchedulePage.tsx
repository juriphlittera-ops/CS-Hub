import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { DAYS, getWeekLabel, getWeekRange, timeToMinutes, START_HOUR, END_HOUR, PIXELS_PER_HOUR, GRID_HEIGHT, detectOverlaps, cn, format } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, ChevronRight, Clock, CalendarDays, Send, X } from "lucide-react";

const SHIFT_COLORS = [
  "bg-blue-50/80 border-blue-200",
  "bg-emerald-50/80 border-emerald-200",
  "bg-violet-50/80 border-violet-200",
  "bg-amber-50/80 border-amber-200",
  "bg-rose-50/80 border-rose-200",
  "bg-cyan-50/80 border-cyan-200",
];

export function MySchedulePage() {
  const { state, getUserShifts, getUserHours, requestLeave } = useApp();
  const [weekOffset, setWeekOffset] = useState(0);
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveType, setLeaveType] = useState<"ferie" | "permesso">("ferie");
  const [leaveStart, setLeaveStart] = useState("");
  const [leaveEnd, setLeaveEnd] = useState("");
  const [leaveNotes, setLeaveNotes] = useState("");
  const user = state.currentUser!;

  const shifts = getUserShifts(user.id, weekOffset);
  const totalHours = getUserHours(user.id, weekOffset);
  const weekRange = getWeekRange(weekOffset);
  const weekLabel = getWeekLabel(weekOffset);

  const hours: number[] = [];
  for (let h = START_HOUR; h <= END_HOUR; h++) hours.push(h);

  const handleSubmitLeave = () => {
    if (!leaveStart || (leaveType === "ferie" && !leaveEnd)) return;
    const end = leaveType === "permesso" ? leaveStart : leaveEnd;
    if (leaveStart > end) return;
    requestLeave(leaveStart, end, leaveNotes, leaveType);
    setShowLeaveForm(false);
    setLeaveStart("");
    setLeaveEnd("");
    setLeaveNotes("");
  };

  const openFerie = () => {
    setLeaveType("ferie");
    setLeaveStart("");
    setLeaveEnd("");
    setLeaveNotes("");
    setShowLeaveForm(true);
  };

  const openPermesso = () => {
    setLeaveType("permesso");
    const today = format(new Date(), "yyyy-MM-dd");
    setLeaveStart(today);
    setLeaveEnd(today);
    setLeaveNotes("");
    setShowLeaveForm(true);
  };

  return (
    <div className="p-4 md:p-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Schedule</h1>
          <p className="text-xs text-slate-400 mt-0.5">{weekRange.start} - {weekRange.end}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Request buttons */}
          <div className="flex items-center gap-1 mr-1">
            <Button
              size="sm"
              variant="outline"
              onClick={openPermesso}
              className="h-8 text-[11px] border-purple-200 text-purple-600 hover:bg-purple-50"
            >
              <CalendarDays className="w-3 h-3 mr-1" />
              Permesso
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={openFerie}
              className="h-8 text-[11px] border-indigo-200 text-indigo-600 hover:bg-indigo-50"
            >
              <CalendarDays className="w-3 h-3 mr-1" />
              Ferie
            </Button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 flex items-center gap-2 shadow-sm">
            <Clock className="w-3.5 h-3.5 text-blue-500" />
            <span className="text-xs font-semibold text-slate-700 tabular-nums">{totalHours.toFixed(1)}h this week</span>
          </div>
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl shadow-sm">
            <button onClick={() => setWeekOffset(weekOffset - 1)} className="p-2 hover:bg-slate-50 text-slate-500 rounded-l-xl tap-target">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 text-xs font-semibold text-slate-700 border-x border-slate-100 min-w-[100px] text-center">
              {weekLabel}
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

      {/* Leave/Permesso Request Form */}
      {showLeaveForm && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <CalendarDays className={cn("w-4 h-4", leaveType === "permesso" ? "text-purple-500" : "text-indigo-500")} />
              Request {leaveType === "permesso" ? "Permission" : "Leave"}
            </h3>
            <button onClick={() => setShowLeaveForm(false)} className="text-slate-400 hover:text-slate-600 p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1.5 block">
                {leaveType === "permesso" ? "Date" : "From"}
              </label>
              <Input type="date" value={leaveStart} onChange={(e) => { setLeaveStart(e.target.value); if (leaveType === "permesso") setLeaveEnd(e.target.value); }} className="h-10" />
            </div>
            {leaveType === "ferie" && (
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1.5 block">To</label>
                <Input type="date" value={leaveEnd} onChange={(e) => setLeaveEnd(e.target.value)} className="h-10" />
              </div>
            )}
          </div>
          <div className="mb-4">
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Notes</label>
            <Textarea
              placeholder={leaveType === "permesso" ? "Reason for permission..." : "Reason for leave..."}
              value={leaveNotes}
              onChange={(e) => setLeaveNotes(e.target.value)}
              className="min-h-[60px] resize-none"
            />
          </div>
          <Button
            onClick={handleSubmitLeave}
            className={cn("text-white", leaveType === "permesso" ? "bg-purple-500 hover:bg-purple-600" : "bg-indigo-500 hover:bg-indigo-600")}
          >
            <Send className="w-4 h-4 mr-2" />
            Submit {leaveType === "permesso" ? "Permission" : "Leave"} Request
          </Button>
        </div>
      )}

      {/* Mobile: Day cards */}
      <div className="md:hidden space-y-3 mb-4">
        {DAYS.map((day) => {
          const dayShifts = shifts.filter((s) => s.day === day.id);
          return (
            <div key={day.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-slate-700">{day.full}</span>
                  <span className="text-xs text-slate-400 ml-2">{day.label}</span>
                </div>
                {dayShifts.length > 0 && (
                  <span className="text-xs font-semibold text-blue-500">{dayShifts.length} shift{dayShifts.length > 1 ? "s" : ""}</span>
                )}
              </div>
              <div className="p-3 space-y-2">
                {dayShifts.length === 0 ? (
                  <p className="text-xs text-slate-300 py-2 text-center">No shifts scheduled</p>
                ) : (
                  dayShifts.map((shift) => {
                    const duration = (timeToMinutes(shift.endTime) - timeToMinutes(shift.startTime)) / 60;
                    const colorIdx = parseInt(shift.id.replace(/\D/g, "")) % SHIFT_COLORS.length;
                    return (
                      <div key={shift.id} className={cn("p-3 rounded-xl border", SHIFT_COLORS[colorIdx])}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-bold text-slate-800">{shift.label}</span>
                          <span className="text-xs font-semibold text-slate-500 tabular-nums">{duration}h</span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">{shift.startTime} - {shift.endTime}</p>
                      </div>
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
            const dayShifts = shifts.filter((s) => s.day === day.id);
            const overlaps = detectOverlaps(dayShifts);

            return (
              <div key={day.id} className={cn("relative", dayIdx < 6 ? "border-r border-slate-100" : "")} style={{ height: `${GRID_HEIGHT + 40}px` }}>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-1 px-1.5">
                  <span className="text-[13px] font-bold text-slate-800">{day.label}</span>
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
                      <span className="text-[10px] text-slate-300 font-medium">No shifts</span>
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
                      <div
                        key={shift.id}
                        className={cn("absolute rounded-xl border shadow-sm", SHIFT_COLORS[colorIdx])}
                        style={{ top: `${top}px`, height: `${Math.max(height - 2, 24)}px`, left: `calc(${left}% + 2px)`, width: `calc(${colWidth}% - 4px)` }}
                      >
                        <div className="px-2 py-1.5 h-full flex flex-col justify-center">
                          <span className="text-[11px] font-bold text-slate-700 truncate leading-tight">{shift.label}</span>
                          <span className="text-[9px] text-slate-500 tabular-nums leading-tight">{shift.startTime} - {shift.endTime}</span>
                          <span className="text-[9px] text-slate-400 tabular-nums">{duration / 60}h</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
