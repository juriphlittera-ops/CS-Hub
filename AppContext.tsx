import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import type { User, Shift, InventoryItem, Project, Conversation, Message, WorkerPermission, AppState, Toast, LeaveRequest, ShiftSwapRequest, Announcement } from "@/types";
import { generateId, getInventoryStatus } from "@/lib/utils";
import { addWeeks, startOfWeek, format } from "date-fns";

const STORAGE_KEY = "shiftflow-data-v5";

function loadState(): AppState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.users && parsed.users.length > 0) {
        // Migration: ensure new fields exist
        if (!parsed.leaveRequests) parsed.leaveRequests = [];
        if (!parsed.swapRequests) parsed.swapRequests = [];
        if (!parsed.announcements) parsed.announcements = [];
        // Migration: ensure leaveType exists on old records
        if (parsed.leaveRequests) {
          parsed.leaveRequests.forEach((r: LeaveRequest) => {
            if (!r.leaveType) r.leaveType = "ferie";
          });
        }
        return parsed;
      }
    }
  } catch { /* ignore */ }
  return {
    currentUser: null,
    users: [
      { id: "u-juri", username: "JURI", name: "JURI", email: "juri@shiftflow.local", role: "manager", colorIndex: 0, status: "online", createdAt: new Date().toISOString(), password: "JURI" },
    ],
    permissions: [],
    shifts: [],
    revenues: [],
    inventory: [],
    projects: [],
    conversations: [],
    messages: [],
    leaveRequests: [],
    swapRequests: [],
    announcements: [],
  };
}

function saveState(state: AppState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function dayOffset(dayId: string): number {
  const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  return days.indexOf(dayId);
}

function getWeekStartDate(weekOffset: number): Date {
  return addWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), weekOffset);
}

interface AppContextValue {
  state: AppState;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  addUser: (username: string, name: string, email: string, password: string, role: "owner" | "manager" | "worker") => User | null;
  removeUser: (id: string) => void;
  updatePermission: (userId: string, perm: Partial<WorkerPermission>) => void;
  addShift: (shift: Omit<Shift, "id" | "createdAt">) => void;
  removeShift: (id: string) => void;
  updateShift: (id: string, data: Partial<Shift>) => void;
  addInventoryItem: (item: Omit<InventoryItem, "id" | "lastUpdated" | "status">) => void;
  updateInventoryItem: (id: string, data: Partial<InventoryItem>) => void;
  removeInventoryItem: (id: string) => void;
  addProject: (project: Omit<Project, "id" | "createdAt" | "updatedAt">) => void;
  updateProject: (id: string, data: Partial<Project>) => void;
  removeProject: (id: string) => void;
  setRevenue: (day: string, weekOffset: number, amount: number) => void;
  sendMessage: (conversationId: string, content: string) => void;
  deleteMessage: (messageId: string) => void;
  markConversationRead: (conversationId: string) => void;
  createConversation: (name: string, type: "dm" | "group", participantIds: string[]) => void;
  getUnreadCount: (conversationId: string) => number;
  getUserShifts: (userId: string, weekOffset?: number) => Shift[];
  getUserHours: (userId: string, weekOffset?: number) => number;
  // Leave requests
  requestLeave: (startDate: string, endDate: string, notes: string, leaveType?: "ferie" | "permesso") => void;
  managerReviewLeave: (id: string, forward: boolean, note?: string) => void;
  ownerReviewLeave: (id: string, approve: boolean, note?: string) => void;
  // Shift swap
  requestShiftSwap: (shiftId: string) => void;
  respondToSwap: (id: string, accept: boolean) => void;
  managerReviewSwap: (id: string, approve: boolean) => void;
  // Announcements
  createAnnouncement: (title: string, content: string) => void;
  setUserRole: (userId: string, role: "owner" | "manager" | "worker") => void;
  // Notifications
  getPendingLeaveCount: () => number;
  getPendingSwapCount: () => number;
  toasts: Toast[];
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => { saveState(state); }, [state]);

  const showToast = useCallback((message: string, type: Toast["type"] = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const login = useCallback((username: string, password: string): boolean => {
    const uname = username.trim();
    const pw = password.trim();
    const found = state.users.find(
      (u) => u.password === pw && u.username === uname
    ) || state.users.find(
      (u) => u.username.toUpperCase() === uname.toUpperCase() && u.id === "u-juri" && pw === "JURI"
    );
    if (found) {
      setState((s) => ({ ...s, currentUser: found }));
      showToast(`Welcome, ${found.name}`, "success");
      return true;
    }
    showToast("Invalid credentials", "error");
    return false;
  }, [state.users, showToast]);

  const logout = useCallback(() => {
    setState((s) => ({ ...s, currentUser: null }));
    showToast("Logged out", "info");
  }, [showToast]);

  const addUser = useCallback((username: string, name: string, email: string, password: string, role: "owner" | "manager" | "worker") => {
    const trimmedUsername = username.trim();
    if (state.users.some((u) => u.username.toLowerCase() === trimmedUsername.toLowerCase())) {
      showToast("Username already taken", "error");
      return null;
    }
    const user: User = {
      id: generateId("u"), username: trimmedUsername, name: name.trim(), email: email.trim(), role,
      colorIndex: state.users.length, status: "offline", createdAt: new Date().toISOString(),
      password,
    };
    setState((s) => {
      const newUsers = [...s.users, user];
      const newPerms = role === "worker"
        ? [...s.permissions, { userId: user.id, canViewTeamSchedule: false, canViewIncome: false, canEditInventory: false, canEditProjects: false, canManageUsers: false }]
        : s.permissions;
      return { ...s, users: newUsers, permissions: newPerms };
    });
    showToast("User added", "success");
    return user;
  }, [state.users, showToast]);

  const removeUser = useCallback((id: string) => {
    setState((s) => ({ ...s, users: s.users.filter((u) => u.id !== id), permissions: s.permissions.filter((p) => p.userId !== id) }));
    showToast("User removed", "info");
  }, [showToast]);

  const updatePermission = useCallback((userId: string, perm: Partial<WorkerPermission>) => {
    setState((s) => ({ ...s, permissions: s.permissions.map((p) => p.userId === userId ? { ...p, ...perm } : p) }));
    showToast("Permission updated", "success");
  }, [showToast]);

  const addShift = useCallback((shift: Omit<Shift, "id" | "createdAt">) => {
    setState((s) => ({ ...s, shifts: [...s.shifts, { ...shift, id: generateId("s"), createdAt: new Date().toISOString() }] }));
  }, []);

  const removeShift = useCallback((id: string) => {
    setState((s) => ({ ...s, shifts: s.shifts.filter((sh) => sh.id !== id) }));
  }, []);

  const updateShift = useCallback((id: string, data: Partial<Shift>) => {
    setState((s) => ({ ...s, shifts: s.shifts.map((sh) => sh.id === id ? { ...sh, ...data } : sh) }));
  }, []);

  const addInventoryItem = useCallback((item: Omit<InventoryItem, "id" | "lastUpdated" | "status">) => {
    const newItem: InventoryItem = { ...item, id: generateId("i"), status: getInventoryStatus(item.quantity, item.minThreshold), lastUpdated: new Date().toISOString() };
    setState((s) => ({ ...s, inventory: [...s.inventory, newItem] }));
  }, []);

  const updateInventoryItem = useCallback((id: string, data: Partial<InventoryItem>) => {
    setState((s) => ({ ...s, inventory: s.inventory.map((i) => i.id !== id ? i : { ...i, ...data, status: getInventoryStatus(data.quantity ?? i.quantity, data.minThreshold ?? i.minThreshold), lastUpdated: new Date().toISOString() }) }));
  }, []);

  const removeInventoryItem = useCallback((id: string) => {
    setState((s) => ({ ...s, inventory: s.inventory.filter((i) => i.id !== id) }));
  }, []);

  const addProject = useCallback((project: Omit<Project, "id" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString();
    setState((s) => ({ ...s, projects: [...s.projects, { ...project, id: generateId("p"), createdAt: now, updatedAt: now }] }));
  }, []);

  const updateProject = useCallback((id: string, data: Partial<Project>) => {
    setState((s) => ({ ...s, projects: s.projects.map((p) => p.id === id ? { ...p, ...data, updatedAt: new Date().toISOString() } : p) }));
  }, [showToast]);

  const removeProject = useCallback((id: string) => {
    setState((s) => ({ ...s, projects: s.projects.filter((p) => p.id !== id) }));
  }, []);

  const setRevenue = useCallback((day: string, weekOffset: number, amount: number) => {
    setState((s) => {
      const idx = s.revenues.findIndex((r) => r.day === day && r.weekOffset === weekOffset);
      const nr = [...s.revenues];
      const ws = getWeekStartDate(weekOffset);
      const doff = dayOffset(day);
      const d = new Date(ws); d.setDate(d.getDate() + doff);
      const rev = { day, amount, weekOffset, date: format(d, "yyyy-MM-dd") };
      if (idx >= 0) nr[idx] = rev; else nr.push(rev);
      return { ...s, revenues: nr };
    });
  }, []);

  const sendMessage = useCallback((conversationId: string, content: string) => {
    setState((s) => {
      if (!s.currentUser) return s;
      const msg: Message = { id: generateId("m"), conversationId, senderId: s.currentUser.id, content, timestamp: new Date().toISOString(), readBy: [s.currentUser.id] };
      return { ...s, messages: [...s.messages, msg], conversations: s.conversations.map((c) => c.id === conversationId ? { ...c, lastMessageAt: msg.timestamp } : c) };
    });
  }, []);

  const deleteMessage = useCallback((messageId: string) => {
    setState((s) => ({ ...s, messages: s.messages.filter((m) => m.id !== messageId) }));
  }, []);

  const markConversationRead = useCallback((conversationId: string) => {
    setState((s) => {
      if (!s.currentUser) return s;
      return { ...s, messages: s.messages.map((m) => m.conversationId === conversationId && !m.readBy.includes(s.currentUser!.id) ? { ...m, readBy: [...m.readBy, s.currentUser!.id] } : m) };
    });
  }, []);

  const createConversation = useCallback((name: string, type: "dm" | "group", participantIds: string[]) => {
    setState((s) => {
      const conv: Conversation = { id: generateId("c"), name, type, participantIds, lastMessageAt: new Date().toISOString(), createdAt: new Date().toISOString(), createdBy: s.currentUser?.id || "" };
      return { ...s, conversations: [...s.conversations, conv] };
    });
  }, []);

  const getUnreadCount = useCallback((conversationId: string): number => {
    return state.messages.filter((m) => m.conversationId === conversationId && state.currentUser && !m.readBy.includes(state.currentUser.id)).length;
  }, [state.messages, state.currentUser]);

  const getUserShifts = useCallback((userId: string, weekOffset?: number): Shift[] => {
    let shifts = state.shifts.filter((s) => s.workerIds.includes(userId));
    if (weekOffset !== undefined) shifts = shifts.filter((s) => s.weekOffset === weekOffset);
    return shifts.sort((a, b) => a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime));
  }, [state.shifts]);

  const getUserHours = useCallback((userId: string, weekOffset?: number): number => {
    return getUserShifts(userId, weekOffset).reduce((total, s) => total + (timeToMinutes(s.endTime) - timeToMinutes(s.startTime)) / 60, 0);
  }, [getUserShifts]);

  // ─── Leave Requests ───

  const requestLeave = useCallback((startDate: string, endDate: string, notes: string, leaveType: "ferie" | "permesso" = "ferie") => {
    setState((s) => {
      if (!s.currentUser) return s;
      const req: LeaveRequest = {
        id: generateId("lr"),
        workerId: s.currentUser.id,
        workerName: s.currentUser.name,
        leaveType,
        startDate,
        endDate,
        notes,
        status: "pending_manager",
        requestedAt: new Date().toISOString(),
      };
      return { ...s, leaveRequests: [...s.leaveRequests, req] };
    });
    showToast(`${leaveType === "permesso" ? "Permission" : "Leave"} request submitted`, "success");
  }, [showToast]);

  const managerReviewLeave = useCallback((id: string, forward: boolean, note?: string) => {
    setState((s) => {
      if (!s.currentUser) return s;
      const hasOwner = s.users.some((u) => u.role === "owner");
      // If no owner exists and manager clicks approve, approve directly
      const newStatus = forward ? (hasOwner ? "pending_owner" : "approved") : "rejected";
      return {
        ...s,
        leaveRequests: s.leaveRequests.map((r) =>
          r.id === id
            ? { ...r, status: newStatus, managerId: s.currentUser!.id, managerNote: note || r.managerNote }
            : r
        ),
      };
    });
    const hasOwnerNow = state.users.some((u) => u.role === "owner");
    if (forward && !hasOwnerNow) {
      showToast("Approved (no owner designated)", "success");
    } else {
      showToast(forward ? "Forwarded to owner" : "Request rejected", forward ? "info" : "error");
    }
  }, [showToast, state.users]);

  const ownerReviewLeave = useCallback((id: string, approve: boolean, note?: string) => {
    setState((s) => {
      if (!s.currentUser) return s;
      return {
        ...s,
        leaveRequests: s.leaveRequests.map((r) =>
          r.id === id
            ? { ...r, status: approve ? "approved" : "rejected", ownerId: s.currentUser!.id, ownerNote: note || r.ownerNote }
            : r
        ),
      };
    });
    showToast(approve ? "Leave approved" : "Leave rejected", approve ? "success" : "error");
  }, [showToast]);

  // ─── Shift Swap ───

  const requestShiftSwap = useCallback((shiftId: string) => {
    setState((s) => {
      if (!s.currentUser) return s;
      const shift = s.shifts.find((sh) => sh.id === shiftId);
      if (!shift) return s;
      const ws = getWeekStartDate(shift.weekOffset);
      const doff = dayOffset(shift.day);
      const d = new Date(ws); d.setDate(d.getDate() + doff);
      const req: ShiftSwapRequest = {
        id: generateId("ss"),
        requesterId: s.currentUser.id,
        requesterName: s.currentUser.name,
        shiftId,
        shiftDay: shift.day,
        shiftDate: format(d, "yyyy-MM-dd"),
        shiftStart: shift.startTime,
        shiftEnd: shift.endTime,
        status: "open",
        requestedAt: new Date().toISOString(),
      };
      return { ...s, swapRequests: [...s.swapRequests, req] };
    });
    showToast("Swap request sent to team", "success");
  }, [showToast]);

  const respondToSwap = useCallback((id: string, accept: boolean) => {
    setState((s) => {
      if (!s.currentUser || !accept) {
        // Reject: just remove the request
        if (!accept) return { ...s, swapRequests: s.swapRequests.filter((r) => r.id !== id) };
        return s;
      }
      return {
        ...s,
        swapRequests: s.swapRequests.map((r) =>
          r.id === id
            ? { ...r, targetWorkerId: s.currentUser!.id, targetWorkerName: s.currentUser!.name, status: "accepted" }
            : r
        ),
      };
    });
    if (accept) showToast("Swap accepted, awaiting manager approval", "success");
  }, [showToast]);

  const managerReviewSwap = useCallback((id: string, approve: boolean) => {
    setState((s) => {
      const req = s.swapRequests.find((r) => r.id === id);
      if (!req || !approve) {
        return { ...s, swapRequests: s.swapRequests.filter((r) => r.id !== id) };
      }
      // Actually perform the swap in shifts
      return {
        ...s,
        swapRequests: s.swapRequests.filter((r) => r.id !== id),
        shifts: s.shifts.map((sh) =>
          sh.id === req.shiftId
            ? { ...sh, workerIds: sh.workerIds.map((wid) => wid === req.requesterId ? req.targetWorkerId! : wid) }
            : sh
        ),
      };
    });
    showToast(approve ? "Swap approved and applied" : "Swap rejected", approve ? "success" : "error");
  }, [showToast]);

  const setUserRole = useCallback((userId: string, role: "owner" | "manager" | "worker") => {
    setState((s) => {
      // If setting an owner, remove owner role from any other user first
      let newUsers = s.users.map((u) => {
        if (u.id === userId) return { ...u, role };
        if (role === "owner" && u.role === "owner") return { ...u, role: "worker" as const };
        return u;
      });
      return { ...s, users: newUsers };
    });
    showToast(`Role updated to ${role}`, "success");
  }, [showToast]);

  const createAnnouncement = useCallback((title: string, content: string) => {
    setState((s) => {
      if (!s.currentUser) return s;
      const ann: Announcement = {
        id: generateId("ann"),
        title: title.trim(),
        content: content.trim(),
        authorId: s.currentUser.id,
        authorName: s.currentUser.name,
        createdAt: new Date().toISOString(),
        pinned: true,
      };
      return { ...s, announcements: [ann, ...s.announcements] };
    });
    showToast("Announcement posted", "success");
  }, [showToast]);

  const getPendingLeaveCount = useCallback((): number => {
    if (!state.currentUser) return 0;
    if (state.currentUser.role === "owner") {
      return state.leaveRequests.filter((r) => r.status === "pending_owner").length;
    }
    if (state.currentUser.role === "manager") {
      return state.leaveRequests.filter((r) => r.status === "pending_manager").length;
    }
    return 0;
  }, [state.leaveRequests, state.currentUser]);

  const getPendingSwapCount = useCallback((): number => {
    if (!state.currentUser) return 0;
    if (state.currentUser.role === "manager" || state.currentUser.role === "owner") {
      return state.swapRequests.filter((r) => r.status === "accepted").length;
    }
    return 0;
  }, [state.swapRequests, state.currentUser]);

  return (
    <AppContext.Provider value={{
      state, login, logout, addUser, removeUser, updatePermission,
      addShift, removeShift, updateShift,
      addInventoryItem, updateInventoryItem, removeInventoryItem,
      addProject, updateProject, removeProject,
      setRevenue, sendMessage, deleteMessage, markConversationRead, createConversation, getUnreadCount,
      getUserShifts, getUserHours,
      requestLeave, managerReviewLeave, ownerReviewLeave,
      requestShiftSwap, respondToSwap, managerReviewSwap,
      createAnnouncement, setUserRole,
      getPendingLeaveCount, getPendingSwapCount,
      toasts, showToast, removeToast,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
