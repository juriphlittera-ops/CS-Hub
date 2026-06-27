import { useState, useMemo } from "react";
import { useApp } from "@/context/AppContext";
import { DAYS, getWeekLabel, formatCurrency } from "@/lib/utils";
import { ChevronLeft, ChevronRight, TrendingUp, DollarSign, Calendar } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export function IncomePage() {
  const { state, setRevenue } = useApp();
  const [weekOffset, setWeekOffset] = useState(0);

  const weekStart = DAYS.map((_d, i) => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay() + 1 + i + weekOffset * 7);
    return d;
  });

  const weekRevenues = useMemo(() => {
    return DAYS.map((day, i) => {
      const rev = state.revenues.find((r) => r.day === day.id && r.weekOffset === weekOffset);
      return { day: day.label, date: weekStart[i], amount: rev?.amount || 0 };
    });
  }, [state.revenues, weekOffset]);

  const total = weekRevenues.reduce((s: number, d: { amount: number }) => s + d.amount, 0);
  const avg = total / 7;
  const best = weekRevenues.reduce((b, d) => d.amount > b.amount ? d : b, weekRevenues[0] || { amount: 0, day: "" });

  const handleUpdate = (day: string, value: string) => {
    const amount = parseFloat(value);
    if (!isNaN(amount) && amount >= 0) setRevenue(day, weekOffset, amount);
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Income</h1>
          <p className="text-xs text-slate-400 mt-0.5">Track revenue</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl shadow-sm">
            <button onClick={() => setWeekOffset(weekOffset - 1)} className="p-2 hover:bg-slate-50 text-slate-500 rounded-l-xl tap-target"><ChevronLeft className="w-4 h-4" /></button>
            <span className="px-3 py-1 text-xs font-semibold text-slate-700 border-x border-slate-100 min-w-[100px] text-center">{getWeekLabel(weekOffset)}</span>
            <button onClick={() => setWeekOffset(weekOffset + 1)} className="p-2 hover:bg-slate-50 text-slate-500 rounded-r-xl tap-target"><ChevronRight className="w-4 h-4" /></button>
          </div>
          {weekOffset !== 0 && <button onClick={() => setWeekOffset(0)} className="text-xs text-blue-500 font-semibold">Today</button>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"><div className="flex items-center gap-2 mb-2"><DollarSign className="w-4 h-4 text-emerald-500" /><span className="text-xs font-medium text-slate-400">Week Total</span></div><p className="text-2xl font-bold text-slate-900">{formatCurrency(total)}</p></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"><div className="flex items-center gap-2 mb-2"><TrendingUp className="w-4 h-4 text-blue-500" /><span className="text-xs font-medium text-slate-400">Daily Avg</span></div><p className="text-2xl font-bold text-slate-900">{formatCurrency(avg)}</p></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"><div className="flex items-center gap-2 mb-2"><Calendar className="w-4 h-4 text-violet-500" /><span className="text-xs font-medium text-slate-400">Best Day</span></div><p className="text-2xl font-bold text-slate-900">{best?.day || "-"}</p></div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-3">Daily Revenue</h3>
        <div className="grid grid-cols-7 gap-2">
          {DAYS.map((day, i) => {
            const rev = state.revenues.find((r) => r.day === day.id && r.weekOffset === weekOffset);
            return (
              <div key={day.id} className="text-center">
                <p className="text-[11px] font-bold text-slate-600">{day.label}</p>
                <p className="text-[9px] text-slate-400 mb-1.5">{weekStart[i] ? `${weekStart[i].getMonth() + 1}/${weekStart[i].getDate()}` : ""}</p>
                <div className="relative">
                  <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">$</span>
                  <input type="number" min="0" step="0.01" defaultValue={rev?.amount || ""} onBlur={(e) => handleUpdate(day.id, e.target.value)} placeholder="0" className="w-full pl-4 pr-1 py-2 text-xs text-center rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 tabular-nums" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-4">Weekly Chart</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={weekRevenues} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={{ stroke: "#e2e8f0" }} />
            <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={{ stroke: "#e2e8f0" }} tickFormatter={(v) => `$${v}`} />
            <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2e8f0", fontSize: "12px" }} formatter={(value: number) => [formatCurrency(value), "Revenue"]} />
            <Bar dataKey="amount" fill="#10b981" radius={[8, 8, 0, 0]} maxBarSize={50} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
