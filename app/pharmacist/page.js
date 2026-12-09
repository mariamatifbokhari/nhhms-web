"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import RoleGuard from "../../components/RoleGuard";
import { supabase } from "../../lib/supabase";

const NEXT = {
  Placed: ["Packing", "Start packing"],
  Packing: ["Out for delivery", "Send out for delivery"],
  "Out for delivery": ["Delivered", "Mark delivered"],
};
const BADGE = {
  Placed: "bg-yellow-100 text-yellow-800",
  Packing: "bg-blue-100 text-blue-800",
  "Out for delivery": "bg-purple-100 text-purple-800",
  Delivered: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-700",
};
const rs = (n) => "Rs " + Number(n).toLocaleString();

const todayStr = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];
const daysUntil = (d) => Math.ceil((new Date(d) - new Date(todayStr())) / 86400000);

function ProductRow({ p, batches, onChanged }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ batch_no: "", expiry: "", qty: "" });
  const [msg, setMsg] = useState("");

  const live = batches.filter((b) => b.quantity > 0);
  const expired = live.filter((b) => daysUntil(b.expiry_date) < 0);
  const soon = live.filter((b) => {
    const d = daysUntil(b.expiry_date);
    return d >= 0 && d <= 60;
  });

  async function addBatch(e) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.rpc("add_batch", {
      p_product: p.product_id,
      p_batch_no: form.batch_no,
      p_expiry: form.expiry,
      p_qty: Number(form.qty),
    });
    if (error) setMsg(error.message);
    else {
      setForm({ batch_no: "", expiry: "", qty: "" });
      onChanged();
    }
  }

  async function writeOff(id) {
    if (!window.confirm("Write off this batch? Its quantity becomes 0.")) return;
    const { error } = await supabase.rpc("write_off_batch", { p_batch: id });
    if (error) setMsg(error.message);
    else onChanged();
  }

  const input = "rounded border p-1 text-sm";

  return (
    <>
      <tr className="border-b align-middle">
        <td className="p-2">
          <p className="font-medium">{p.name}</p>
          <p className="text-xs text-gray-400">{p.category}</p>
        </td>
        <td className="p-2 font-bold">{p.stock}</td>
        <td className="p-2 space-x-1">
          {p.stock === 0 && <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">Out of stock</span>}
          {p.stock > 0 && p.stock <= p.reorder_level && (
            <span className="rounded bg-orange-100 px-2 py-0.5 text-xs text-orange-700">Low stock</span>
          )}
          {expired.length > 0 && (
            <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">Expired batch</span>
          )}
          {soon.length > 0 && (
            <span className="rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-800">Expiring soon</span>
          )}
        </td>
        <td className="p-2">{live.length}</td>
        <td className="p-2">
          <button onClick={() => setOpen(!open)} className="rounded border px-2 py-1 text-xs">
            {open ? "Hide batches" : "Batches"}
          </button>
        </td>
      </tr>

      {open && (
        <tr className="border-b bg-blue-50">
          <td colSpan={5} className="p-3">
            <p className="mb-2 text-sm font-medium">Batches of {p.name}</p>
            {batches.length === 0 && <p className="mb-2 text-sm text-gray-500">No batches yet.</p>}
            <ul className="mb-3 space-y-1 text-sm">
              {batches.map((b) => {
                const d = daysUntil(b.expiry_date);
                return (
                  <li key={b.batch_id} className="flex flex-wrap items-center gap-3">
                    <span className="w-24 font-medium">{b.batch_no}</span>
                    <span className="w-16">Qty {b.quantity}</span>
                    <span className="w-32">Expires {b.expiry_date}</span>
                    {d < 0 && <span className="rounded bg-red-100 px-2 text-xs text-red-700">Expired</span>}
                    {d >= 0 && d <= 60 && (
                      <span className="rounded bg-yellow-100 px-2 text-xs text-yellow-800">{d} days left</span>
                    )}
                    {b.quantity > 0 && (
                      <button onClick={() => writeOff(b.batch_id)} className="rounded border px-2 text-xs">
                        Write off
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <form onSubmit={addBatch} className="flex flex-wrap items-end gap-2">
              <input className={input + " w-28"} placeholder="Batch no." value={form.batch_no} required
                onChange={(e) => setForm({ ...form, batch_no: e.target.value })} />
              <input className={input} type="date" value={form.expiry} required
                onChange={(e) => setForm({ ...form, expiry: e.target.value })} />
              <input className={input + " w-20"} type="number" min="1" placeholder="Qty" value={form.qty} required
                onChange={(e) => setForm({ ...form, qty: e.target.value })} />
              <button className="rounded bg-blue-700 px-3 py-1 text-sm text-white">Add batch</button>
            </form>
            {msg && <p className="mt-1 text-sm text-red-600">{msg}</p>}
          </td>
        </tr>
      )}
    </>
  );
}

function PharmacyWork() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [tab, setTab] = useState("active");
  const [filter, setFilter] = useState("");
  const [toasts, setToasts] = useState([]);
  const [error, setError] = useState("");
  const known = useRef(null);

  const loadOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from("pharmacy_orders")
      .select("*, items:pharmacy_order_items(name, qty)")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) {
      setError(error.message);
      return;
    }
    const list = data || [];
    if (known.current) {
      const fresh = list.filter((o) => !known.current.has(o.order_id) && o.status === "Placed");
      if (fresh.length) {
        setToasts((t) => [
          ...t,
          ...fresh.map((o) => ({
            id: o.order_id,
            text: "New order #" + o.order_id + " from " + o.customer_name + " · " + rs(o.total),
          })),
        ]);
      }
    }
    known.current = new Set(list.map((o) => o.order_id));
    setOrders(list);
  }, []);

  const loadStock = useCallback(async () => {
    const p = await supabase.from("shop_products").select("*").order("name");
    setProducts(p.data || []);
    const b = await supabase.from("product_batches").select("*").order("expiry_date");
    setBatches(b.data || []);
  }, []);

  useEffect(() => {
    loadOrders();
    loadStock();
    const t = setInterval(() => {
      loadOrders();
      loadStock();
    }, 5000);
    return () => clearInterval(t);
  }, [loadOrders, loadStock]);

  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => setToasts((ts) => ts.slice(1)), 8000);
    return () => clearTimeout(t);
  }, [toasts]);

  async function setStatus(id, status) {
    await supabase.from("pharmacy_orders").update({ status }).eq("order_id", id);
    loadOrders();
    loadStock();
  }

  const active = orders.filter((o) => ["Placed", "Packing", "Out for delivery"].includes(o.status));
  const done = orders.filter((o) => ["Delivered", "Cancelled"].includes(o.status));
  const list = tab === "active" ? active : done;
  const newCount = orders.filter((o) => o.status === "Placed").length;

  const lowCount = products.filter((p) => p.stock <= p.reorder_level).length;
  const expiringProducts = new Set(
    batches
      .filter((b) => b.quantity > 0 && daysUntil(b.expiry_date) <= 60)
      .map((b) => b.product_id)
  ).size;

  const shown = products.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      <div className="fixed right-4 top-4 z-[100] space-y-2">
        {toasts.map((t, idx) => (
          <div key={t.id + "-" + idx}
            className="flex items-start gap-3 rounded-lg border-l-4 border-blue-600 bg-white p-4 shadow-xl">
            <span className="text-2xl">🔔</span>
            <div>
              <p className="font-bold text-blue-900">New online order!</p>
              <p className="text-sm">{t.text}</p>
            </div>
            <button onClick={() => setToasts((ts) => ts.filter((_, i) => i !== idx))}
              className="text-gray-400">✕</button>
          </div>
        ))}
      </div>

      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          ["New orders", newCount, "text-yellow-600"],
          ["Active orders", active.length, "text-blue-700"],
          ["Low or out of stock", lowCount, "text-orange-600"],
          ["Products with expiring or expired batches", expiringProducts, "text-red-600"],
        ].map(([label, n, cls]) => (
          <div key={label} className="rounded-lg bg-white p-4 shadow">
            <p className={"text-3xl font-bold " + cls}>{n}</p>
            <p className="text-sm text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg bg-white p-6 shadow">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-blue-900">Online orders</h2>
          <div className="flex gap-2">
            <button onClick={() => setTab("active")}
              className={"rounded px-3 py-1 text-sm " + (tab === "active" ? "bg-blue-700 text-white" : "bg-gray-100")}>
              Active ({active.length})
            </button>
            <button onClick={() => setTab("done")}
              className={"rounded px-3 py-1 text-sm " + (tab === "done" ? "bg-blue-700 text-white" : "bg-gray-100")}>
              Completed ({done.length})
            </button>
          </div>
        </div>

        {list.length === 0 && <p className="text-sm text-gray-500">No orders here.</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((o) => (
            <div key={o.order_id}
              className={"rounded-lg border p-4 " + (o.status === "Placed" ? "ring-2 ring-yellow-400" : "")}>
              <div className="flex items-center justify-between">
                <p className="font-bold">Order #{o.order_id}</p>
                <span className={"rounded px-2 py-0.5 text-xs " + BADGE[o.status]}>{o.status}</span>
              </div>
              <p className="text-sm text-gray-500">
                {o.customer_name} · {o.phone} ·{" "}
                {new Date(o.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
              <p className="text-sm">📍 {o.address}</p>
              <ul className="my-2 list-disc pl-5 text-sm">
                {(o.items || []).map((i, idx) => <li key={idx}>{i.qty}× {i.name}</li>)}
              </ul>
              <p className="text-sm font-medium">Total: {rs(o.total)}</p>
              {NEXT[o.status] && (
                <div className="mt-3 flex gap-2">
                  <button onClick={() => setStatus(o.order_id, NEXT[o.status][0])}
                    className="rounded bg-blue-700 px-3 py-1 text-sm text-white">
                    {NEXT[o.status][1]}
                  </button>
                  <button onClick={() => setStatus(o.order_id, "Cancelled")}
                    className="rounded border px-3 py-1 text-sm">
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-white p-6 shadow">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-blue-900">Inventory (by batch)</h2>
          <input value={filter} onChange={(e) => setFilter(e.target.value)}
            placeholder="Search products..." className="rounded border p-2 text-sm" />
        </div>
        <p className="mb-3 text-xs text-gray-500">
          "In stock" counts only unexpired batches. Orders use the earliest-expiring batch first.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-blue-50">
                <th className="p-2">Product</th>
                <th className="p-2">In stock</th>
                <th className="p-2">Alerts</th>
                <th className="p-2">Live batches</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <ProductRow
                  key={p.product_id}
                  p={p}
                  batches={batches.filter((b) => b.product_id === p.product_id)}
                  onChanged={loadStock}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default function PharmacistPage() {
  return (
    <RoleGuard allow={["pharmacist"]} title="Pharmacy Dashboard">
      <PharmacyWork />
    </RoleGuard>
  );
}