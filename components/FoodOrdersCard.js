"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const STEPS = ["Placed", "Preparing", "Ready", "Delivered"];

export default function FoodOrdersCard({ showOrderButton = false }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from("canteen_orders")
      .select("*, facility(name), items:canteen_order_items(name, qty, price)")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);
    if (error) setError(error.message);
    setOrders(data || []);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000); // refresh status every 8 seconds
    return () => clearInterval(t);
  }, [load]);

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-blue-900">🍽️ My canteen orders</h2>
        {showOrderButton && (
          <Link href="/food" className="rounded bg-blue-700 px-3 py-1 text-sm text-white">
            Order food
          </Link>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {orders.length === 0 && <p className="text-sm text-gray-500">No orders yet.</p>}

      <ul className="space-y-4">
        {orders.map((o) => {
          const step = STEPS.indexOf(o.status);
          return (
            <li key={o.order_id} className="rounded border p-3 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-bold">Order #{o.order_id}</p>
                <p className="text-xs text-gray-400">
                  {new Date(o.created_at).toLocaleString()}
                </p>
              </div>
              <p className="text-gray-500">
                {o.facility?.name} · deliver to: {o.delivery_location}
              </p>
              <p className="mt-1">
                {(o.items || []).map((i) => i.qty + "× " + i.name).join(", ")}
              </p>
              <p className="font-medium">Total: Rs {o.total}</p>

              {o.status === "Cancelled" ? (
                <p className="mt-2 rounded bg-red-100 px-2 py-1 text-red-700">Cancelled</p>
              ) : (
                <div className="mt-3 flex items-center">
                  {STEPS.map((s, idx) => (
                    <div key={s} className="flex flex-1 flex-col items-center">
                      <div className="flex w-full items-center">
                        <div className={"h-1 flex-1 " + (idx === 0 ? "bg-transparent" : idx <= step ? "bg-blue-600" : "bg-gray-200")} />
                        <div className={"h-4 w-4 rounded-full " + (idx <= step ? "bg-blue-600" : "bg-gray-200")} />
                        <div className={"h-1 flex-1 " + (idx === STEPS.length - 1 ? "bg-transparent" : idx < step ? "bg-blue-600" : "bg-gray-200")} />
                      </div>
                      <span className={"mt-1 text-xs " + (idx === step ? "font-bold text-blue-700" : "text-gray-400")}>
                        {s}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}