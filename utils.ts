import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, addWeeks, startOfWeek } from "date-fns";
export { format, addWeeks, startOfWeek };

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

export function getInitials(name: string): string {
  const parts = name.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const AVATAR_COLORS = [
  "bg-blue-500", "bg-emerald-500", "bg-violet-500", "bg-amber-500",
  "bg-rose-500", "bg-cyan-500", "bg-orange-500", "bg-teal-500",
];

export const START_HOUR = 7;
export const END_HOUR = 24;
export const PIXELS_PER_HOUR = 56;
export const HOUR_COUNT = END_HOUR - START_HOUR;
export const GRID_HEIGHT = HOUR_COUNT * PIXELS_PER_HOUR;

export function roundToInterval(minutes: number, interval = 15): number {
  return Math.round(minutes / interval) * interval;
}

export function detectOverlaps(shifts: Array<{ id: string; startTime: string; endTime: string }>): Map<string, { column: number; total: number }> {
  if (shifts.length === 0) return new Map();
  const sorted = [...shifts].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  const groups: typeof sorted[] = [];
  let current = [sorted[0]];
  let maxEnd = timeToMinutes(sorted[0].endTime);

  for (let i = 1; i < sorted.length; i++) {
    const s = sorted[i];
    if (timeToMinutes(s.startTime) < maxEnd) {
      current.push(s);
      maxEnd = Math.max(maxEnd, timeToMinutes(s.endTime));
    } else {
      groups.push(current);
      current = [s];
      maxEnd = timeToMinutes(s.endTime);
    }
  }
  groups.push(current);

  const result = new Map<string, { column: number; total: number }>();
  for (const group of groups) {
    const columns: typeof group[] = [];
    for (const shift of group) {
      let placed = false;
      for (let c = 0; c < columns.length; c++) {
        const last = columns[c][columns[c].length - 1];
        if (timeToMinutes(shift.startTime) >= timeToMinutes(last.endTime)) {
          columns[c].push(shift);
          result.set(shift.id, { column: c, total: 0 });
          placed = true;
          break;
        }
      }
      if (!placed) {
        const col = columns.length;
        columns.push([shift]);
        result.set(shift.id, { column: col, total: 0 });
      }
    }
    const totalCols = columns.length;
    for (const shift of group) {
      const r = result.get(shift.id)!;
      result.set(shift.id, { column: r.column, total: totalCols });
    }
  }
  return result;
}

export function getWeekStart(weekOffset: number): Date {
  return addWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), weekOffset);
}

export function getWeekRange(weekOffset: number): { start: string; end: string } {
  const start = getWeekStart(weekOffset);
  const end = addWeeks(start, 1);
  return { start: format(start, "MMM d"), end: format(end, "MMM d") };
}

export function getWeekLabel(weekOffset: number): string {
  if (weekOffset === 0) return "This Week";
  if (weekOffset === 1) return "Next Week";
  if (weekOffset === -1) return "Last Week";
  return `Week of ${format(getWeekStart(weekOffset), "MMM d")}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD",
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(amount);
}

export function getInventoryStatus(qty: number, min: number): "in_stock" | "low" | "out_of_stock" | "missing" {
  if (qty <= 0) return "out_of_stock";
  if (qty < min * 0.5) return "missing";
  if (qty < min) return "low";
  return "in_stock";
}

export const INVENTORY_STATUS_COLORS: Record<string, string> = {
  in_stock: "bg-emerald-100 text-emerald-700",
  low: "bg-amber-100 text-amber-700",
  out_of_stock: "bg-red-100 text-red-700",
  missing: "bg-gray-100 text-gray-600",
};

export const INVENTORY_STATUS_LABELS: Record<string, string> = {
  in_stock: "In Stock", low: "Low Stock", out_of_stock: "Out of Stock", missing: "Missing",
};

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  planning: "Planning", active: "Active", on_hold: "On Hold", completed: "Completed",
};

export const PROJECT_STATUS_COLORS: Record<string, string> = {
  planning: "bg-slate-100 text-slate-700",
  active: "bg-blue-100 text-blue-700",
  on_hold: "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
};

export function formatChatTime(ts: string): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return format(d, "h:mm a");
  const yest = new Date(now); yest.setDate(yest.getDate() - 1);
  if (d.toDateString() === yest.toDateString()) return `Yesterday ${format(d, "h:mm a")}`;
  return format(d, "MMM d, h:mm a");
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}


export const DAYS = [
  { id: "mon", label: "Mon", full: "Monday" },
  { id: "tue", label: "Tue", full: "Tuesday" },
  { id: "wed", label: "Wed", full: "Wednesday" },
  { id: "thu", label: "Thu", full: "Thursday" },
  { id: "fri", label: "Fri", full: "Friday" },
  { id: "sat", label: "Sat", full: "Saturday" },
  { id: "sun", label: "Sun", full: "Sunday" },
] as const;
