import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { cn, format } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CalendarDays, ArrowLeftRight, Send, Check, X, Forward, AlertCircle,
  Clock, User, ChevronRight, RotateCcw, Megaphone, Pin
} from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  pending_manager: "Awaiting Manager",
  pending_owner: "Awaiting Owner",
  approved: "Approved",
  rejected: "Rejected",
};

const STATUS_COLORS: Record<string, string> = {
  pending_manager: "bg-amber-100 text-amber-700",
  pending_owner: "bg-blue-100 text-blue-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-red-100 text-red-700",
};

const DAY_NAMES: Record<string, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday",
  fri: "Friday", sat: "Saturday", sun: "Sunday",
};

export function CommunicationsPage() {
  const {
    state, requestLeave, managerReviewLeave, ownerReviewLeave,
    requestShiftSwap, respondToSwap, managerReviewSwap,
    getPendingLeaveCount, getPendingSwapCount, showToast,
    createAnnouncement,
  } = useApp();

  const [activeTab, setActiveTab] = useState<"ferie" | "swap" | "announcements">("ferie");
  const user = state.currentUser!;
  const isManager = user.role === "manager";
  const isOwner = user.role === "owner";
  const isAdmin = isManager || isOwner;
  const hasOwner = state.users.some((u) => u.role === "owner");

  // Leave form state
  const [leaveStart, setLeaveStart] = useState("");
  const [leaveEnd, setLeaveEnd] = useState("");
  const [leaveNotes, setLeaveNotes] = useState("");
  const [leaveType, setLeaveType] = useState<"ferie" | "permesso">("ferie");

  // Manager forward note
  const [forwardNote, setForwardNote] = useState("");
  const [forwardingId, setForwardingId] = useState<string | null>(null);

  // Announcement form
  const [annTitle, setAnnTitle] = useState("");
  const [annContent, setAnnContent] = useState("");

  // My leave requests (worker view)
  const myLeaves = state.leaveRequests
    .filter((r) => r.workerId === user.id)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  // Pending for manager
  const pendingManagerLeaves = state.leaveRequests
    .filter((r) => r.status === "pending_manager")
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  // Pending for owner
  const pendingOwnerLeaves = state.leaveRequests
    .filter((r) => r.status === "pending_owner")
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  // Swap: my shifts that I can offer
  const myShifts = state.shifts
    .filter((s) => s.workerIds.includes(user.id))
    .sort((a, b) => a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime));

  // Open swap offers from others
  const openSwaps = state.swapRequests
    .filter((s) => s.status === "open" && s.requesterId !== user.id)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  // My swap requests
  const mySwaps = state.swapRequests
    .filter((s) => s.requesterId === user.id)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  // Swaps awaiting manager approval
  const swapsForManager = state.swapRequests
    .filter((s) => s.status === "accepted")
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  const handleSubmitLeave = () => {
    if (!leaveStart || !leaveEnd) {
      showToast("Select both start and end dates", "error");
      return;
    }
    if (leaveStart > leaveEnd) {
      showToast("Start date must be before end date", "error");
      return;
    }
    requestLeave(leaveStart, leaveEnd, leaveNotes, leaveType);
    setLeaveStart("");
    setLeaveEnd("");
    setLeaveNotes("");
  };

  const handlePostAnnouncement = () => {
    if (!annTitle.trim()) {
      showToast("Enter a title", "error");
      return;
    }
    if (!annContent.trim()) {
      showToast("Enter announcement content", "error");
      return;
    }
    createAnnouncement(annTitle, annContent);
    setAnnTitle("");
    setAnnContent("");
  };

  const formatDateRange = (start: string, end: string) => {
    const s = new Date(start + "T12:00:00");
    const e = new Date(end + "T12:00:00");
    return `${format(s, "MMM d, yyyy")} - ${format(e, "MMM d, yyyy")}`;
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + "T12:00:00");
    return format(d, "MMM d, yyyy");
  };

  const pendingCount = getPendingLeaveCount() + getPendingSwapCount();

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Send className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Communications</h1>
          <p className="text-sm text-slate-500">Leave requests, shift swaps, and announcements</p>
        </div>
        {pendingCount > 0 && (
          <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full min-w-[22px] h-[22px] flex items-center justify-center px-1.5">
            {pendingCount}
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-6">
        <button
          onClick={() => setActiveTab("ferie")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all",
            activeTab === "ferie" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          <CalendarDays className="w-4 h-4" />
          <span className="hidden sm:inline">Leave</span>
          {getPendingLeaveCount() > 0 && (
            <span className="bg-amber-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-[16px] flex items-center justify-center px-1">
              {getPendingLeaveCount()}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("swap")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all",
            activeTab === "swap" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span className="hidden sm:inline">Swap</span>
          {getPendingSwapCount() > 0 && (
            <span className="bg-amber-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-[16px] flex items-center justify-center px-1">
              {getPendingSwapCount()}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("announcements")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all",
            activeTab === "announcements" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          <Megaphone className="w-4 h-4" />
          <span className="hidden sm:inline">News</span>
        </button>
      </div>

      {/* ─── FERIE TAB ─── */}
      {activeTab === "ferie" && (
        <div className="space-y-6">
          {/* Worker: Submit leave request */}
          {!isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-indigo-500" />
                Request {leaveType === "permesso" ? "Permission" : "Leave"}
              </h3>
              {/* Toggle ferie/permesso */}
              <div className="flex gap-1 bg-slate-100 p-1 rounded-lg mb-4 max-w-[240px]">
                <button
                  onClick={() => setLeaveType("ferie")}
                  className={cn(
                    "flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-all",
                    leaveType === "ferie" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                  )}
                >
                  Ferie
                </button>
                <button
                  onClick={() => setLeaveType("permesso")}
                  className={cn(
                    "flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-all",
                    leaveType === "permesso" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                  )}
                >
                  Permesso
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1.5 block">{leaveType === "permesso" ? "Date" : "From"}</label>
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
                  className="min-h-[80px] resize-none"
                />
              </div>
              <Button onClick={handleSubmitLeave} className="bg-indigo-500 hover:bg-indigo-600 text-white">
                <Send className="w-4 h-4 mr-2" />
                Submit {leaveType === "permesso" ? "Permission" : "Leave"} Request
              </Button>
            </div>
          )}

          {/* Worker: My requests */}
          {!isAdmin && myLeaves.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">My Requests</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {myLeaves.map((req) => (
                  <div key={req.id} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                            req.leaveType === "permesso" ? "bg-purple-100 text-purple-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {req.leaveType}
                          </span>
                          <p className="text-sm font-medium text-slate-900">
                            {req.startDate === req.endDate ? formatDate(req.startDate) : formatDateRange(req.startDate, req.endDate)}
                          </p>
                        </div>
                        {req.notes && <p className="text-xs text-slate-500 mt-1">{req.notes}</p>}
                        <div className="flex items-center gap-2 mt-2">
                          <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full", STATUS_COLORS[req.status])}>
                            {STATUS_LABELS[req.status]}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Manager: Pending leave requests */}
          {isManager && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Pending Review ({pendingManagerLeaves.length})
                  </h3>
                </div>
                {pendingManagerLeaves.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-slate-400">
                    No pending leave requests
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {pendingManagerLeaves.map((req) => (
                      <div key={req.id} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              <p className="text-sm font-medium text-slate-900">{req.workerName}</p>
                              <span className={cn(
                                "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                                req.leaveType === "permesso" ? "bg-purple-100 text-purple-700" : "bg-indigo-100 text-indigo-700"
                              )}>
                                {req.leaveType}
                              </span>
                            </div>
                            <p className="text-sm text-slate-700 mt-1">
                              {req.startDate === req.endDate ? formatDate(req.startDate) : formatDateRange(req.startDate, req.endDate)}
                            </p>
                            {req.notes && <p className="text-xs text-slate-500 mt-1">{req.notes}</p>}
                            <span className={cn("inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-2", STATUS_COLORS[req.status])}>
                              {STATUS_LABELS[req.status]}
                            </span>
                          </div>
                          <div className="flex flex-col gap-2">
                            {hasOwner ? (
                              <>
                                {forwardingId === req.id ? (
                                  <div className="flex flex-col gap-2">
                                    <input
                                      type="text"
                                      placeholder="Note for owner (optional)..."
                                      value={forwardNote}
                                      onChange={(e) => setForwardNote(e.target.value)}
                                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                                      autoFocus
                                    />
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => { managerReviewLeave(req.id, true, forwardNote); setForwardingId(null); setForwardNote(""); }}
                                      className="h-8 text-xs border-blue-200 text-blue-600 hover:bg-blue-50"
                                    >
                                      <Forward className="w-3 h-3 mr-1" />
                                      Send
                                    </Button>
                                  </div>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setForwardingId(req.id)}
                                    className="h-8 text-xs border-blue-200 text-blue-600 hover:bg-blue-50"
                                  >
                                    <Forward className="w-3 h-3 mr-1" />
                                    Forward
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => managerReviewLeave(req.id, false)}
                                  className="h-8 text-xs border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  <X className="w-3 h-3 mr-1" />
                                  Reject
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => managerReviewLeave(req.id, true)}
                                  className="h-8 text-xs bg-emerald-500 hover:bg-emerald-600 text-white"
                                >
                                  <Check className="w-3 h-3 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => managerReviewLeave(req.id, false)}
                                  className="h-8 text-xs border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  <X className="w-3 h-3 mr-1" />
                                  Reject
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All requests history */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-900">All Requests</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {state.leaveRequests
                    .filter((r) => r.status !== "pending_manager")
                    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
                    .map((req) => (
                      <div key={req.id} className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <p className="text-sm font-medium text-slate-900">{req.workerName}</p>
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                            req.leaveType === "permesso" ? "bg-purple-100 text-purple-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {req.leaveType}
                          </span>
                          <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full ml-auto", STATUS_COLORS[req.status])}>
                            {STATUS_LABELS[req.status]}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">
                          {req.startDate === req.endDate ? formatDate(req.startDate) : formatDateRange(req.startDate, req.endDate)}
                        </p>
                      </div>
                    ))}
                  {state.leaveRequests.filter((r) => r.status !== "pending_manager").length === 0 && (
                    <div className="px-5 py-8 text-center text-sm text-slate-400">No other requests</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Owner: Pending forwarded requests */}
          {isOwner && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-blue-500" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Awaiting Your Decision ({pendingOwnerLeaves.length})
                  </h3>
                </div>
                {pendingOwnerLeaves.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-slate-400">
                    No requests forwarded by manager
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {pendingOwnerLeaves.map((req) => (
                      <div key={req.id} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              <p className="text-sm font-medium text-slate-900">{req.workerName}</p>
                              <span className={cn(
                                "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                                req.leaveType === "permesso" ? "bg-purple-100 text-purple-700" : "bg-indigo-100 text-indigo-700"
                              )}>
                                {req.leaveType}
                              </span>
                            </div>
                            <p className="text-sm text-slate-700 mt-1">
                              {req.startDate === req.endDate ? formatDate(req.startDate) : formatDateRange(req.startDate, req.endDate)}
                            </p>
                            {req.notes && <p className="text-xs text-slate-500 mt-1">{req.notes}</p>}
                            {req.managerNote && (
                              <p className="text-xs text-blue-600 mt-1">Manager note: {req.managerNote}</p>
                            )}
                          </div>
                          <div className="flex flex-col gap-2">
                            <Button
                              size="sm"
                              onClick={() => ownerReviewLeave(req.id, true)}
                              className="h-8 text-xs bg-emerald-500 hover:bg-emerald-600 text-white"
                            >
                              <Check className="w-3 h-3 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => ownerReviewLeave(req.id, false)}
                              className="h-8 text-xs border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <X className="w-3 h-3 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All requests */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-900">All Requests</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {state.leaveRequests
                    .filter((r) => r.status !== "pending_owner")
                    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
                    .map((req) => (
                      <div key={req.id} className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <p className="text-sm font-medium text-slate-900">{req.workerName}</p>
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                            req.leaveType === "permesso" ? "bg-purple-100 text-purple-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {req.leaveType}
                          </span>
                          <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full ml-auto", STATUS_COLORS[req.status])}>
                            {STATUS_LABELS[req.status]}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">
                          {req.startDate === req.endDate ? formatDate(req.startDate) : formatDateRange(req.startDate, req.endDate)}
                        </p>
                      </div>
                    ))}
                  {state.leaveRequests.filter((r) => r.status !== "pending_owner").length === 0 && (
                    <div className="px-5 py-8 text-center text-sm text-slate-400">No requests</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Empty state for worker */}
          {!isAdmin && myLeaves.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
              <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">No leave requests yet</p>
              <p className="text-xs text-slate-400 mt-1">Fill the form above to request time off</p>
            </div>
          )}
        </div>
      )}

      {/* ─── SHIFT SWAP TAB ─── */}
      {activeTab === "swap" && (
        <div className="space-y-6">
          {/* Worker: My shifts - offer to swap */}
          {!isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-indigo-500" />
                  My Shifts - Offer to Swap
                </h3>
              </div>
              {myShifts.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-400">
                  No upcoming shifts
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myShifts.map((shift) => {
                    const alreadyOffered = mySwaps.some((s) => s.shiftId === shift.id && s.status === "open");
                    return (
                      <div key={shift.id} className="px-5 py-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {DAY_NAMES[shift.day] || shift.day}
                          </p>
                          <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {shift.startTime} - {shift.endTime}
                            {shift.label && <span className="ml-2 text-indigo-500">{shift.label}</span>}
                          </div>
                        </div>
                        {alreadyOffered ? (
                          <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                            Offered
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => requestShiftSwap(shift.id)}
                            className="h-8 text-xs border-indigo-200 text-indigo-600 hover:bg-indigo-50"
                          >
                            <ArrowLeftRight className="w-3 h-3 mr-1" />
                            Offer Swap
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Worker: Open swap offers from others */}
          {!isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">
                  Available Swaps ({openSwaps.length})
                </h3>
              </div>
              {openSwaps.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-400">
                  No open swap offers
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {openSwaps.map((req) => (
                    <div key={req.id} className="px-5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <p className="text-sm font-medium text-slate-900">{req.requesterName}</p>
                          </div>
                          <p className="text-sm text-slate-700 mt-1">
                            {DAY_NAMES[req.shiftDay] || req.shiftDay} - {req.shiftStart} to {req.shiftEnd}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">{req.shiftDate}</p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => respondToSwap(req.id, true)}
                          className="h-8 text-xs bg-indigo-500 hover:bg-indigo-600 text-white"
                        >
                          <Check className="w-3 h-3 mr-1" />
                          Accept
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Worker: My swap history */}
          {!isAdmin && mySwaps.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">My Swap Requests</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {mySwaps.map((req) => (
                  <div key={req.id} className="px-5 py-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-700">
                          {DAY_NAMES[req.shiftDay] || req.shiftDay} - {req.shiftStart} to {req.shiftEnd}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{req.shiftDate}</p>
                      </div>
                      <span className={cn(
                        "text-[10px] font-semibold px-2 py-0.5 rounded-full",
                        req.status === "open" && "bg-amber-100 text-amber-700",
                        req.status === "accepted" && "bg-blue-100 text-blue-700",
                        req.status === "approved" && "bg-emerald-100 text-emerald-700",
                        req.status === "rejected" && "bg-red-100 text-red-700",
                      )}>
                        {req.status === "open" ? "Waiting" : req.status === "accepted" ? "Matched" : req.status}
                      </span>
                    </div>
                    {req.targetWorkerName && req.status !== "open" && (
                      <p className="text-xs text-slate-500 mt-1">
                        {req.status === "accepted" ? "With" : "Swapped with"} {req.targetWorkerName}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Manager/Owner: Swaps awaiting approval */}
          {isAdmin && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Swaps Awaiting Approval ({swapsForManager.length})
                  </h3>
                </div>
                {swapsForManager.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-slate-400">
                    No swaps waiting for approval
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {swapsForManager.map((req) => (
                      <div key={req.id} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5 text-slate-400" />
                                <p className="text-sm font-medium text-slate-900">{req.requesterName}</p>
                              </div>
                              <ArrowLeftRight className="w-3 h-3 text-slate-400" />
                              <div className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5 text-slate-400" />
                                <p className="text-sm font-medium text-slate-900">{req.targetWorkerName}</p>
                              </div>
                            </div>
                            <p className="text-sm text-slate-700 mt-1">
                              {DAY_NAMES[req.shiftDay] || req.shiftDay} - {req.shiftStart} to {req.shiftEnd}
                            </p>
                            <p className="text-xs text-slate-500">{req.shiftDate}</p>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Button
                              size="sm"
                              onClick={() => managerReviewSwap(req.id, true)}
                              className="h-8 text-xs bg-emerald-500 hover:bg-emerald-600 text-white"
                            >
                              <Check className="w-3 h-3 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => managerReviewSwap(req.id, false)}
                              className="h-8 text-xs border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <X className="w-3 h-3 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All swap history */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-900">All Swap Requests</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {state.swapRequests
                    .filter((r) => r.status !== "accepted")
                    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
                    .map((req) => (
                      <div key={req.id} className="px-5 py-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-slate-900">{req.requesterName}</p>
                              {req.targetWorkerName && (
                                <>
                                  <ChevronRight className="w-3 h-3 text-slate-400" />
                                  <p className="text-sm font-medium text-slate-900">{req.targetWorkerName}</p>
                                </>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {DAY_NAMES[req.shiftDay] || req.shiftDay} - {req.shiftStart} to {req.shiftEnd}
                            </p>
                          </div>
                          <span className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-full",
                            req.status === "open" && "bg-amber-100 text-amber-700",
                            req.status === "approved" && "bg-emerald-100 text-emerald-700",
                            req.status === "rejected" && "bg-red-100 text-red-700",
                          )}>
                            {req.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  {state.swapRequests.filter((r) => r.status !== "accepted").length === 0 && (
                    <div className="px-5 py-8 text-center text-sm text-slate-400">No swap history</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── ANNOUNCEMENTS TAB ─── */}
      {activeTab === "announcements" && (
        <div className="space-y-6">
          {/* Management: Post announcement */}
          {isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-500" />
                Post Announcement
              </h3>
              <div className="mb-3">
                <label className="text-xs font-medium text-slate-500 mb-1.5 block">Title</label>
                <Input
                  placeholder="Announcement title..."
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="mb-4">
                <label className="text-xs font-medium text-slate-500 mb-1.5 block">Content</label>
                <Textarea
                  placeholder="Write your announcement..."
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  className="min-h-[100px] resize-none"
                />
              </div>
              <Button onClick={handlePostAnnouncement} className="bg-indigo-500 hover:bg-indigo-600 text-white">
                <Megaphone className="w-4 h-4 mr-2" />
                Post Announcement
              </Button>
            </div>
          )}

          {/* Announcements list */}
          {state.announcements.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
              <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">No announcements yet</p>
              <p className="text-xs text-slate-400 mt-1">
                {isAdmin ? "Use the form above to post one" : "Check back later for updates"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {state.announcements
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((ann) => (
                  <div
                    key={ann.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Pin className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-slate-900">{ann.title}</h4>
                        <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap">{ann.content}</p>
                        <div className="flex items-center gap-2 mt-3">
                          <User className="w-3 h-3 text-slate-400" />
                          <span className="text-xs text-slate-500">{ann.authorName}</span>
                          <span className="text-slate-300">|</span>
                          <span className="text-xs text-slate-400">
                            {format(new Date(ann.createdAt), "MMM d, yyyy h:mm a")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
