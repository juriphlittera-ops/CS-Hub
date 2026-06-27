export type UserRole = "owner" | "manager" | "worker";

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  colorIndex: number;
  avatar?: string;
  status: "online" | "away" | "offline";
  createdAt: string;
  password?: string;
}

export interface WorkerPermission {
  userId: string;
  canViewTeamSchedule: boolean;
  canViewIncome: boolean;
  canEditInventory: boolean;
  canEditProjects: boolean;
  canManageUsers: boolean;
}

export interface Shift {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  label: string;
  workerIds: string[];
  weekOffset: number;
  createdAt: string;
}

export interface DailyRevenue {
  day: string;
  amount: number;
  weekOffset: number;
  date: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  minThreshold: number;
  status: "in_stock" | "low" | "out_of_stock" | "missing";
  notes: string;
  lastUpdated: string;
  updatedBy: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  progress: number;
  status: "planning" | "active" | "on_hold" | "completed";
  leaderId: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  timestamp: string;
  readBy: string[];
}

export interface Conversation {
  id: string;
  name: string;
  type: "dm" | "group";
  participantIds: string[];
  lastMessageAt: string;
  createdAt: string;
  createdBy: string;
}

export interface LeaveRequest {
  id: string;
  workerId: string;
  workerName: string;
  leaveType: "ferie" | "permesso";
  startDate: string;
  endDate: string;
  notes: string;
  status: "pending_manager" | "pending_owner" | "approved" | "rejected";
  managerId?: string;
  managerNote?: string;
  ownerId?: string;
  ownerNote?: string;
  requestedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  pinned?: boolean;
}

export interface ShiftSwapRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  shiftId: string;
  shiftDay: string;
  shiftDate: string;
  shiftStart: string;
  shiftEnd: string;
  targetWorkerId?: string;
  targetWorkerName?: string;
  status: "open" | "accepted" | "approved" | "rejected";
  managerId?: string;
  requestedAt: string;
}

export interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

export interface AppState {
  currentUser: User | null;
  users: User[];
  shifts: Shift[];
  revenues: DailyRevenue[];
  inventory: InventoryItem[];
  projects: Project[];
  conversations: Conversation[];
  messages: Message[];
  permissions: WorkerPermission[];
  leaveRequests: LeaveRequest[];
  swapRequests: ShiftSwapRequest[];
  announcements: Announcement[];
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: "Owner",
  manager: "Manager",
  worker: "Team Member",
};

export const DAYS = [
  { id: "mon", label: "Mon", full: "Monday" },
  { id: "tue", label: "Tue", full: "Tuesday" },
  { id: "wed", label: "Wed", full: "Wednesday" },
  { id: "thu", label: "Thu", full: "Thursday" },
  { id: "fri", label: "Fri", full: "Friday" },
  { id: "sat", label: "Sat", full: "Saturday" },
  { id: "sun", label: "Sun", full: "Sunday" },
] as const;
