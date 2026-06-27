import { useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";
import { ToastContainer } from "./ToastContainer";
import {
  CalendarDays, DollarSign, Package, FolderKanban, MessageSquare,
  Shield, LogOut, ChevronRight, ChevronLeft, Clock, Menu, X, Send
} from "lucide-react";

const NAV_ITEMS = [
  { key: "my-schedule", label: "Schedule", icon: Clock, worker: true },
  { key: "inventory", label: "Stock", icon: Package, worker: true },
  { key: "chat", label: "Chat", icon: MessageSquare, worker: true },
  { key: "communications", label: "Comms", icon: Send, worker: true },
  { key: "projects", label: "Projects", icon: FolderKanban, worker: true },
  { key: "team-schedule", label: "Team", icon: CalendarDays, worker: false },
  { key: "income", label: "Income", icon: DollarSign, worker: false },
  { key: "access", label: "Access", icon: Shield, worker: false },
];

export function Layout({ children }: { children: ReactNode }) {
  const { state, logout, getUnreadCount, getPendingLeaveCount, getPendingSwapCount } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const user = state.currentUser;
  const isManager = user?.role === "manager" || user?.role === "owner";

  const totalUnread = state.conversations.reduce((sum, c) => {
    if (!c.participantIds.includes(user?.id || "")) return sum;
    return sum + getUnreadCount(c.id);
  }, 0);

  const commsPending = getPendingLeaveCount() + getPendingSwapCount();

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (isManager) return true;
    return item.worker;
  });

  const currentPage = location.pathname.slice(1) || "my-schedule";

  return (
    <div className="flex h-screen w-screen bg-slate-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex bg-slate-900 flex-col transition-all duration-200 flex-shrink-0 z-30",
          collapsed ? "w-16" : "w-52"
        )}
      >
        <div className="flex items-center gap-2 px-3 py-3 border-b border-slate-800 flex-shrink-0">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/20">
            <CalendarDays className="w-4 h-4 text-white" />
          </div>
          {!collapsed && <span className="text-white font-bold text-sm tracking-tight">ShiftFlow</span>}
          <button onClick={() => setCollapsed(!collapsed)} className="ml-auto text-slate-500 hover:text-slate-300 transition-colors p-1">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 py-3 space-y-0.5 px-2 overflow-y-auto">
          {visibleNav.map((item) => {
            const active = currentPage === item.key;
            const Icon = item.icon;
            let badge = 0;
            if (item.key === "chat") badge = totalUnread;
            if (item.key === "communications") badge = commsPending;
            return (
              <button
                key={item.key}
                onClick={() => navigate(`/${item.key}`)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 relative",
                  active ? "bg-blue-500/15 text-blue-400 shadow-sm" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                )}
              >
                <Icon className={cn("w-4 h-4 flex-shrink-0", active && "text-blue-400")} />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {badge > 0 && (
                  <span className={cn("bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center min-w-[18px] h-[18px] px-1", collapsed ? "absolute -top-0.5 -right-0.5" : "ml-auto")}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className={cn("rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 shadow-md",
              user?.role === "manager" ? "w-8 h-8 bg-blue-500" : user?.role === "owner" ? "w-8 h-8 bg-amber-500" : "w-8 h-8 bg-emerald-500"
            )}>
              {user?.name?.charAt(0) || "?"}
            </div>
            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs font-semibold truncate">{user?.name || "User"}</p>
                  <p className="text-slate-500 text-[10px] truncate">
                    {user?.role === "manager" ? "Manager" : user?.role === "owner" ? "Owner" : "Team Member"}
                  </p>
                </div>
                <button onClick={logout} className="text-slate-500 hover:text-red-400 transition-colors p-1" title="Logout">
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
              <CalendarDays className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-bold text-sm">ShiftFlow</span>
          </div>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-slate-400 hover:text-white p-1">
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="border-t border-slate-800 bg-slate-900 max-h-[60vh] overflow-y-auto">
            <nav className="py-2 px-3 space-y-0.5">
              {visibleNav.map((item) => {
                const active = currentPage === item.key;
                const Icon = item.icon;
                let badge = 0;
                if (item.key === "chat") badge = totalUnread;
                if (item.key === "communications") badge = commsPending;
                return (
                  <button key={item.key} onClick={() => { navigate(`/${item.key}`); setMobileMenuOpen(false); }}
                    className={cn("w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all", active ? "bg-blue-500/15 text-blue-400" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200")}>
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {badge > 0 && <span className="ml-auto bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">{badge}</span>}
                  </button>
                );
              })}
              <div className="border-t border-slate-800 mt-2 pt-2">
                <button onClick={logout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all">
                  <LogOut className="w-4 h-4" /><span>Logout</span>
                </button>
              </div>
            </nav>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen">
        {/* Content */}
        <main className="flex-1 overflow-y-auto pt-14 md:pt-0 pb-16 md:pb-0">
          {children}
        </main>

        {/* Mobile Bottom Nav */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 flex items-center justify-around px-1">
          {visibleNav.filter((i) => i.worker || isManager).slice(0, 5).map((item) => {
            const active = currentPage === item.key;
            const Icon = item.icon;
            let badge = 0;
            if (item.key === "chat") badge = totalUnread;
            if (item.key === "communications") badge = commsPending;
            return (
              <button key={item.key} onClick={() => navigate(`/${item.key}`)}
                className={cn("flex flex-col items-center justify-center py-1.5 px-2 rounded-lg transition-colors min-h-[56px] min-w-[56px]", active ? "text-blue-500" : "text-slate-400")}>
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {badge > 0 && <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{badge}</span>}
                </div>
                <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <ToastContainer />
    </div>
  );
}
