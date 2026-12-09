"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import Loading from "../../components/Loading";
import FoodOrdersCard from "../../components/FoodOrdersCard";

const rs = (n) => "Rs " + Number(n).toLocaleString();

export default function Food() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [hospitalId, setHospitalId] = useState("");
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState({});
  const [location, setLocation] = useState("");
  const [placing, setPlacing] = useState(false);
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        const { data: p } = await supabase
          .from("profiles").select("id, full_name").eq("id", user.id).single();
        setProfile(p);

        // If admitted, prefill hospital and bed location
        const { data: adm } = await supabase
          .from("admission_details")
          .select("facility_id, ward_name, room_number, bed_number")
          .eq("status", "Admitted")
          .limit(1);
        if (adm && adm[0]) {
          setHospitalId(String(adm[0].facility_id));
          setLocation(
            adm[0].ward_name + ", Room " + adm[0].room_number + ", Bed " + adm[0].bed_number
          );
        }
      }
      const { data: h } = await supabase
        .from("facility").select("facility_id, name, city").order("city").order("name");
      setHospitals(h || []);
      setReady(true);
    }
    load();
  }, []);

  useEffect(() => {
    if (!hospitalId) {
      setItems([]);
      return;
    }
    setCart({});
    supabase
      .from("canteen_items")
      .select("*")
      .eq("facility_id", Number(hospitalId))
      .order("category")
      .order("name")
      .then(({ data }) => setItems(data || []));
  }, [hospitalId]);

  function add(i) {
    setCart((c) => ({ ...c, [i.item_id]: (c[i.item_id] || 0) + 1 }));
  }
  function minus(i) {
    setCart((c) => {
      const q = (c[i.item_id] || 0) - 1;
      const next = { ...c };
      if (q <= 0) delete next[i.item_id];
      else next[i.item_id] = q;
      return next;
    });
  }

  const chosen = items.filter((i) => cart[i.item_id]).map((i) => ({ ...i, qty: cart[i.item_id] }));
  const total = chosen.reduce((s, i) => s + Number(i.price) * i.qty, 0);

  async function placeOrder(e) {
    e.preventDefault();
    setMessage("");
    if (!chosen.length) return;
    setPlacing(true);

    const { data: order, error } = await supabase
      .from("canteen_orders")
      .insert({
        facility_id: Number(hospitalId),
        patient_id: user.id,
        customer_name: profile?.full_name || "Customer",
        delivery_location: location,
        total,
      })
      .select()
      .single();

    if (error) {
      setMessage("❌ " + error.message);
      setPlacing(false);
      return;
    }

    const lines = chosen.map((i) => ({
      order_id: order.order_id,
      item_id: i.item_id,
      name: i.name,
      price: i.price,
      qty: i.qty,
    }));
    const r = await supabase.from("canteen_order_items").insert(lines);
    setPlacing(false);

    if (r.error) {
      setMessage("❌ " + r.error.message);
    } else {
      setMessage("✅ Order #" + order.order_id + " placed! Track it below.");
      setCart({});
      setRefresh((n) => n + 1);
    }
  }

  const input = "w-full rounded border p-2 text-sm";
  const categories = ["Meals", "Drinks", "Snacks"];

  if (!ready) return <Loading text="Loading canteen..." />;

  return (
    <div className="min-h-screen bg-blue-50">
      <nav className="bg-[linear-gradient(90deg,#1d4ed8_0%,#1d4ed8_30%,#3b82f6_100%)] text-white shadow">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
          <Link href="/" className="text-xl font-bold">NHHMS Canteen</Link>
          <div className="flex gap-4 text-sm">
            <Link href="/">Home</Link>
            {user ? <Link href="/dashboard">My dashboard</Link> : <Link href="/login">Login</Link>}
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl space-y-6 p-4">
        {!user ? (
          <div className="rounded-lg bg-white p-6 shadow">
            <p className="mb-3">Please log in or sign up to order from the canteen, so you can track your order.</p>
            <div className="flex gap-3">
              <Link href="/signup" className="rounded bg-blue-700 px-4 py-2 text-white">Sign up</Link>
              <Link href="/login" className="rounded border px-4 py-2">Log in</Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="rounded-lg bg-white p-5 shadow">
              <label className="text-sm text-gray-600">Hospital canteen</label>
              <select className={input + " mb-4"} value={hospitalId} onChange={(e) => setHospitalId(e.target.value)}>
                <option value="">Select a hospital</option>
                {hospitals.map((h) => (
                  <option key={h.facility_id} value={h.facility_id}>{h.name} ({h.city})</option>
                ))}
              </select>

              {!hospitalId && <p className="text-sm text-gray-500">Choose a hospital to see its menu.</p>}

              {categories.map((cat) => {
                const list = items.filter((i) => i.category === cat);
                if (!list.length) return null;
                return (
                  <div key={cat} className="mb-5">
                    <h2 className="mb-2 text-lg font-bold text-blue-900">{cat}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {list.map((i) => {
                        const q = cart[i.item_id] || 0;
                        return (
                          <div key={i.item_id} className="flex items-center justify-between rounded border p-3">
                            <div className="flex items-center gap-3">
  {i.image_url ? (
    <img
      src={i.image_url}
      alt={i.name}
      className="h-16 w-16 rounded object-cover"
    />
  ) : (
    <div className="flex h-16 w-16 items-center justify-center rounded bg-blue-50 text-3xl">
      {i.emoji}
    </div>
  )}
  <div>
    <p className="font-medium">{i.name}</p>
    <p className="text-sm text-blue-700">{rs(i.price)}</p>
  </div>
</div>
                            {!i.available ? (
                              <span className="text-xs text-gray-400">Unavailable</span>
                            ) : q === 0 ? (
                              <button onClick={() => add(i)} className="rounded bg-blue-700 px-3 py-1 text-sm text-white">Add</button>
                            ) : (
                              <div className="flex items-center gap-2">
                                <button onClick={() => minus(i)} className="h-7 w-7 rounded-full bg-gray-200">−</button>
                                <span className="font-bold">{q}</span>
                                <button onClick={() => add(i)} className="h-7 w-7 rounded-full bg-blue-700 text-white">+</button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="h-fit rounded-lg bg-white p-5 shadow lg:sticky lg:top-4">
              <h2 className="mb-3 text-lg font-bold">🛒 Your order</h2>
              {chosen.length === 0 && <p className="text-sm text-gray-500">Nothing added yet.</p>}
              <ul className="space-y-1 text-sm">
                {chosen.map((i) => (
                  <li key={i.item_id} className="flex justify-between">
                    <span>{i.qty}× {i.name}</span>
                    <span>{rs(i.price * i.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t pt-2 font-bold">
                <span>Total</span><span>{rs(total)}</span>
              </div>
              <form onSubmit={placeOrder} className="mt-3 space-y-2">
                <input className={input} placeholder="Deliver to (ward, room, or 'Canteen pickup')"
                  value={location} onChange={(e) => setLocation(e.target.value)} required />
                <button disabled={!chosen.length || placing}
                  className="w-full rounded bg-blue-700 py-2 text-white disabled:opacity-40">
                  {placing ? "Placing..." : "Place order"}
                </button>
              </form>
              {message && <p className="mt-2 text-sm">{message}</p>}
            </aside>
          </div>
        )}

        {user && <FoodOrdersCard key={refresh} />}
      </div>
    </div>
  );
}