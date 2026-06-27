import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { INVENTORY_STATUS_COLORS, INVENTORY_STATUS_LABELS, cn } from "@/lib/utils";
import { Plus, Trash2, Save, Package } from "lucide-react";

export function InventoryPage() {
  const { state, addInventoryItem, updateInventoryItem, removeInventoryItem, showToast } = useApp();
  const isManager = state.currentUser?.role === "manager";
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({ name: "", quantity: 0, minThreshold: 0, notes: "", updatedBy: state.currentUser?.name || "" });
  const [editing, setEditing] = useState<string | null>(null);
  const [editQty, setEditQty] = useState("");

  const stats = {
    total: state.inventory.length,
    inStock: state.inventory.filter((i) => i.status === "in_stock").length,
    low: state.inventory.filter((i) => i.status === "low" || i.status === "missing").length,
    out: state.inventory.filter((i) => i.status === "out_of_stock").length,
  };

  const handleSaveEdit = (id: string) => {
    const qty = parseInt(editQty);
    if (!isNaN(qty) && qty >= 0) {
      updateInventoryItem(id, { quantity: qty });
      setEditing(null);
      showToast("Quantity updated", "success");
    }
  };

  const handleAdd = () => {
    if (!newItem.name.trim()) { showToast("Enter item name", "error"); return; }
    addInventoryItem({ ...newItem, updatedBy: state.currentUser?.name || "Manager" });
    setNewItem({ name: "", quantity: 0, minThreshold: 0, notes: "", updatedBy: state.currentUser?.name || "" });
    setShowAdd(false);
    showToast("Item added", "success");
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Inventory</h1>
          <p className="text-xs text-slate-400 mt-0.5">Track stock levels</p>
        </div>
        {isManager && (
          <button onClick={() => setShowAdd(!showAdd)} className="px-4 py-2.5 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-500/20 tap-target">
            <Plus className="w-4 h-4" /> Add Item
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1"><Package className="w-3.5 h-3.5 text-slate-400" /><p className="text-xs text-slate-400 font-medium">Total</p></div>
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-emerald-500 font-semibold mb-1">In Stock</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.inStock}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-amber-500 font-semibold mb-1">Low</p>
          <p className="text-2xl font-bold text-amber-600">{stats.low}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-red-500 font-semibold mb-1">Out</p>
          <p className="text-2xl font-bold text-red-600">{stats.out}</p>
        </div>
      </div>

      {showAdd && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-4 shadow-sm slide-up">
          <h3 className="text-sm font-bold mb-3">New Item</h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} placeholder="Item name" className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500" />
            <input type="number" value={newItem.quantity || ""} onChange={(e) => setNewItem({ ...newItem, quantity: parseInt(e.target.value) || 0 })} placeholder="Qty" className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
            <input type="number" value={newItem.minThreshold || ""} onChange={(e) => setNewItem({ ...newItem, minThreshold: parseInt(e.target.value) || 0 })} placeholder="Min" className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
            <input value={newItem.notes} onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })} placeholder="Notes" className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
            <button onClick={handleAdd} className="px-3 py-2.5 bg-blue-500 text-white rounded-xl text-sm font-semibold hover:bg-blue-600">Add</button>
          </div>
        </div>
      )}

      {/* Mobile: Cards */}
      <div className="sm:hidden space-y-3">
        {state.inventory.map((item) => (
          <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-slate-800">{item.name}</span>
              <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold ${INVENTORY_STATUS_COLORS[item.status]}`}>{INVENTORY_STATUS_LABELS[item.status]}</span>
            </div>
            <div className="flex items-center justify-between">
              {isManager && editing === item.id ? (
                <div className="flex items-center gap-2">
                  <input type="number" defaultValue={item.quantity} onChange={(e) => setEditQty(e.target.value)} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-sm" autoFocus />
                  <button onClick={() => handleSaveEdit(item.id)} className="text-emerald-500 p-1"><Save className="w-4 h-4" /></button>
                </div>
              ) : (
                <button onClick={() => { if (isManager) { setEditing(item.id); setEditQty(String(item.quantity)); } }} className={cn("text-lg font-bold text-slate-900 tabular-nums", isManager && "cursor-pointer")}>{item.quantity}</button>
              )}
              <span className="text-xs text-slate-400">min: {item.minThreshold}</span>
              {isManager && <button onClick={() => { removeInventoryItem(item.id); showToast("Removed", "info"); }} className="text-slate-300 hover:text-red-400 p-1"><Trash2 className="w-4 h-4" /></button>}
            </div>
            {item.notes && <p className="text-xs text-slate-400 mt-2">{item.notes}</p>}
          </div>
        ))}
      </div>

      {/* Desktop: Table */}
      <div className="hidden sm:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 text-left">
              <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Item</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Qty</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Min</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Status</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Notes</th>
              {isManager && <th className="px-4 py-3 w-12"></th>}
            </tr>
          </thead>
          <tbody>
            {state.inventory.map((item) => (
              <tr key={item.id} className="border-t border-slate-50 hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-3 text-sm font-semibold text-slate-700">{item.name}</td>
                <td className="px-4 py-3">
                  {isManager && editing === item.id ? (
                    <div className="flex items-center gap-1">
                      <input type="number" defaultValue={item.quantity} onChange={(e) => setEditQty(e.target.value)} className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-sm" autoFocus />
                      <button onClick={() => handleSaveEdit(item.id)} className="text-emerald-500 p-1"><Save className="w-3.5 h-3.5" /></button>
                    </div>
                  ) : (
                    <button onClick={() => isManager && setEditing(item.id)} className={cn("text-sm font-medium tabular-nums", isManager && "hover:text-blue-500 cursor-pointer")}>{item.quantity}</button>
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-slate-500">{item.minThreshold}</td>
                <td className="px-4 py-3"><span className={cn("inline-flex px-2 py-1 rounded-full text-[10px] font-bold", INVENTORY_STATUS_COLORS[item.status])}>{INVENTORY_STATUS_LABELS[item.status]}</span></td>
                <td className="px-4 py-3 text-xs text-slate-400">{item.notes}</td>
                {isManager && <td className="px-4 py-3"><button onClick={() => { removeInventoryItem(item.id); showToast("Removed", "info"); }} className="text-slate-300 hover:text-red-400 p-1"><Trash2 className="w-3.5 h-3.5" /></button></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
