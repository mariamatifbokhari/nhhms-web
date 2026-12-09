"use client";
import { useCallback, useEffect, useState } from "react";
import RoleGuard from "../../components/RoleGuard";
import { supabase } from "../../lib/supabase";

const NEXT = {
  Placed: ["Preparing", "Start preparing"],
  Preparing: ["Ready", "Mark ready"],
  Ready: ["Delivered", "Mark delivered"],
};
const BADGE = {
  Placed: "bg-yellow-100 text-yellow-800",
  Preparing: "bg-blue-100 text-blue-800",
  Ready: "bg-green-100 text-green-800",
  Delivered: "bg-gray-200 text-gray-600",
  Cancelled: "bg-red-100 text-red-700",
};

function Orders() {
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("active");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("canteen_orders")
      .select("*, items:canteen_order_items(name, qty)")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) setError(error.message);
    setOrders(data || []);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 6000); // new orders appear automatically
    return () => clearInterval(t);
  }, [load]);

  async function setStatus(id, status) {
    await supabase.from("canteen_orders").update({ status }).eq("order_id", id);
    load();
  }

  const active = orders.filter((o) => ["Placed", "Preparing", "Ready"].includes(o.status));
  const done = orders.filter((o) => ["Delivered", "Cancelled"].includes(o.status));
  const newCount = orders.filter((o) => o.status === "Placed").length;
  const list = tab === "active" ? active : done;

  return (
    <div className="space-y-4">
      {newCount > 0 && (
        <div className="animate-pulse rounded-lg bg-yellow-100 p-3 font-medium text-yellow-900">
          🔔 {newCount} new order{newCount > 1 ? "s" : ""} waiting
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button onClick={() => setTab("active")}
          className={"rounded px-4 py-1 text-sm " + (tab === "active" ? "bg-blue-700 text-white" : "bg-white")}>
          Active ({active.length})
        </button>
        <button onClick={() => setTab("done")}
          className={"rounded px-4 py-1 text-sm " + (tab === "done" ? "bg-blue-700 text-white" : "bg-white")}>
          Completed ({done.length})
        </button>
      </div>

      {list.length === 0 && <p className="rounded bg-white p-4 text-gray-500 shadow">No orders here.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {list.map((o) => (
          <div key={o.order_id} className={"rounded-lg bg-white p-4 shadow " + (o.status === "Placed" ? "ring-2 ring-yellow-400" : "")}>
            <div className="flex items-center justify-between">
              <p className="font-bold">Order #{o.order_id}</p>
              <span className={"rounded px-2 py-0.5 text-xs " + BADGE[o.status]}>{o.status}</span>
            </div>
            <p className="text-sm text-gray-500">
              {o.customer_name} · {new Date(o.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
            <p className="text-sm">📍 {o.delivery_location}</p>
            <ul className="my-2 list-disc pl-5 text-sm">
              {(o.items || []).map((i, idx) => <li key={idx}>{i.qty}× {i.name}</li>)}
            </ul>
            <p className="text-sm font-medium">Total: Rs {o.total}</p>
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
  );
}

function MenuAvailability() {
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("canteen_items").select("*").order("category").order("name");
    setItems(data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggle(i) {
    await supabase.from("canteen_items").update({ available: !i.available }).eq("item_id", i.item_id);
    load();
  }

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">Menu availability</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.filter((i) => true).map((i) => (
          <div key={i.item_id} className="flex items-center justify-between rounded border p-2 text-sm">
            <span>{i.emoji} {i.name}</span>
            <button onClick={() => toggle(i)}
              className={"rounded px-3 py-1 text-xs " + (i.available ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600")}>
              {i.available ? "Available" : "Sold out"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CanteenPage() {
  return (
    <RoleGuard allow={["canteen"]} title="Canteen Dashboard">
      <Orders />
      <MenuAvailability />
    </RoleGuard>
  );
}