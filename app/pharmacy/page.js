"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import Logo from "../../components/Logo";

const CATEGORIES = ["Tablets", "Capsules", "Vitamins", "Mother & Baby"];
const DELIVERY_FEE = 150;
const slug = (c) => c.replace(/\W+/g, "-").toLowerCase();
const rs = (n) => "Rs " + Number(n).toLocaleString();

export default function Pharmacy() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState({});
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "" });
  const [receipt, setReceipt] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  async function loadProducts() {
    const { data, error } = await supabase.from("shop_products").select("*").order("name");
    if (error) console.error(error);
    setProducts(data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadProducts();
    // If logged in, prefill name and phone
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setLoggedIn(true);
      const { data } = await supabase
        .from("profiles").select("full_name, phone").eq("id", user.id).single();
      if (data) {
        setCustomer((c) => ({ ...c, name: data.full_name || "", phone: data.phone || "" }));
      }
    });
  }, []);

  const visible = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())),
    [products, search]
  );

  function add(p) {
    setCart((c) => {
      const current = c[p.product_id] || 0;
      if (current >= p.stock || current >= 20) return c;
      return { ...c, [p.product_id]: current + 1 };
    });
  }

  function minus(p) {
    setCart((c) => {
      const q = (c[p.product_id] || 0) - 1;
      const next = { ...c };
      if (q <= 0) delete next[p.product_id];
      else next[p.product_id] = q;
      return next;
    });
  }

  const items = products
    .filter((p) => cart[p.product_id])
    .map((p) => ({ ...p, qty: cart[p.product_id] }));
  const itemCount = items.reduce((n, i) => n + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + Number(i.price) * i.qty, 0);
  const delivery = items.length ? DELIVERY_FEE : 0;
  const total = subtotal + delivery;

  async function placeOrder(e) {
    e.preventDefault();
    if (!items.length) return;
    setPlacing(true);
    setOrderError("");

    const { data, error } = await supabase.rpc("place_pharmacy_order", {
      p_name: customer.name,
      p_phone: customer.phone,
      p_address: customer.address,
      p_items: items.map((i) => ({ product_id: i.product_id, qty: i.qty })),
    });

    setPlacing(false);
    if (error) {
      setOrderError(error.message);
      loadProducts();
      return;
    }

    setReceipt({
      number: "ORD-" + data,
      customer,
      items,
      subtotal,
      delivery,
      total,
    });
    setCart({});
    loadProducts(); // refresh stock numbers
  }

  function updateCustomer(e) {
    setCustomer({ ...customer, [e.target.name]: e.target.value });
  }

  const input = "w-full rounded border p-2 text-sm";

  return (
    <div className="min-h-screen bg-blue-50 text-gray-900">
      {/* MENU BAR */}
      <nav className="sticky top-0 z-50 bg-[linear-gradient(90deg,#1d4ed8_0%,#1d4ed8_30%,#3b82f6_100%)] text-white shadow">
        <div className="mx-auto flex max-w-7xl items-center justify-between p-4">
          <Link href="/">
            <Logo text="NHHMS Pharmacy" />
          </Link>
          <div className="flex gap-4 text-sm">
            <Link href="/">Home</Link>
            <Link href="/dashboard">{loggedIn ? "My dashboard" : "Login"}</Link>
            {!loggedIn && (
              <Link href="/signup" className="rounded bg-white px-3 py-1 text-blue-700">
                Sign up
              </Link>
            )}
          </div>
        </div>
      </nav>

      <div className="mx-auto grid max-w-7xl gap-6 p-4 lg:grid-cols-[1fr_340px]">
        {/* LEFT: SHELVES */}
        <main>
          <input
            className="mb-3 w-full rounded-lg border bg-white p-3"
            placeholder="🔍 Search medicines and products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="mb-6 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <a
                key={c}
                href={"#" + slug(c)}
                className="rounded-full bg-blue-100 px-4 py-1 text-sm font-medium text-blue-900"
              >
                {c}
              </a>
            ))}
          </div>

          {loading && <p>Loading shelves...</p>}

          {CATEGORIES.map((cat) => {
            const shelfItems = visible.filter((p) => p.category === cat);
            if (!shelfItems.length) return null;
            return (
              <section key={cat} id={slug(cat)} className="mb-10 scroll-mt-24">
                <h2 className="mb-2 text-2xl font-bold text-blue-900">{cat}</h2>

                <div className="grid grid-cols-2 gap-3 px-2 xl:grid-cols-4">
                  {shelfItems.map((p) => {
                    const qty = cart[p.product_id] || 0;
                    return (
                      <div key={p.product_id} className="rounded-t-lg bg-white p-3 text-center shadow">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="mx-auto h-28 w-full rounded object-contain"
                          />
                        ) : (
                          <div className="text-5xl">{p.emoji}</div>
                        )}
                        <h3 className="mt-2 text-sm font-bold">{p.name}</h3>
                        <p className="text-xs text-gray-500">{p.description}</p>
                        <p className="mt-1 font-bold text-blue-700">{rs(p.price)}</p>

                        {p.requires_prescription ? (
                          <p className="mt-2 rounded bg-red-100 p-1 text-xs text-red-700">
                            Rx: prescription required
                          </p>
                        ) : p.stock === 0 ? (
                          <p className="mt-2 rounded bg-gray-100 p-1 text-xs text-gray-500">Out of stock</p>
                        ) : qty === 0 ? (
                          <button
                            onClick={() => add(p)}
                            className="mt-2 w-full rounded bg-blue-700 py-1 text-sm text-white"
                          >
                            Add
                          </button>
                        ) : (
                          <div className="mt-2 flex items-center justify-center gap-3">
                            <button onClick={() => minus(p)} className="h-7 w-7 rounded-full bg-gray-200">−</button>
                            <span className="font-bold">{qty}</span>
                            <button onClick={() => add(p)} className="h-7 w-7 rounded-full bg-blue-700 text-white">+</button>
                          </div>
                        )}
                        {!p.requires_prescription && p.stock > 0 && p.stock <= 10 && (
                          <p className="mt-1 text-xs text-orange-600">Only {p.stock} left</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* The wooden shelf plank */}
                <div className="h-4 rounded bg-gradient-to-b from-amber-600 to-amber-900 shadow-lg" />
              </section>
            );
          })}
        </main>

        {/* RIGHT: CART AND BILL */}
        <aside className="h-fit rounded-lg bg-white p-4 shadow lg:sticky lg:top-24">
          <h2 className="mb-3 text-lg font-bold">🛒 Your cart ({itemCount})</h2>

          {items.length === 0 && (
            <p className="text-sm text-gray-500">Your cart is empty. Add items from the shelves.</p>
          )}

          <ul className="space-y-3">
            {items.map((i) => (
              <li key={i.product_id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{i.name}</p>
                  <p className="text-xs text-gray-500">{rs(i.price)} each</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => minus(i)} className="h-6 w-6 rounded-full bg-gray-200">−</button>
                  <span>{i.qty}</span>
                  <button onClick={() => add(i)} className="h-6 w-6 rounded-full bg-blue-700 text-white">+</button>
                </div>
                <p className="w-20 text-right font-medium">{rs(i.price * i.qty)}</p>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{rs(subtotal)}</span></div>
            <div className="flex justify-between"><span>Delivery fee</span><span>{rs(delivery)}</span></div>
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>Total</span><span>{rs(total)}</span>
            </div>
          </div>

          <form onSubmit={placeOrder} className="mt-4 space-y-2">
            <input className={input} name="name" placeholder="Your name"
              value={customer.name} onChange={updateCustomer} required />
            <input className={input} name="phone" placeholder="Phone number"
              value={customer.phone} onChange={updateCustomer} required />
            <input className={input} name="address" placeholder="Delivery address"
              value={customer.address} onChange={updateCustomer} required />
            <button
              type="submit"
              disabled={!items.length || placing}
              className="w-full rounded bg-blue-700 py-2 text-white disabled:opacity-40"
            >
              {placing ? "Placing order..." : "Place order"}
            </button>
          </form>

          {orderError && <p className="mt-2 text-sm text-red-600">❌ {orderError}</p>}
          {!loggedIn && (
            <p className="mt-3 text-xs text-gray-500">
              Tip: <Link href="/login" className="text-blue-700 underline">log in</Link> to track
              your order from your dashboard.
            </p>
          )}
        </aside>
      </div>

      {/* RECEIPT POPUP */}
      {receipt && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-blue-700">✅ Order placed!</h2>
            <p className="text-sm text-gray-500">Order {receipt.number}</p>
            <p className="mt-2 text-sm">
              {receipt.customer.name} · {receipt.customer.phone}<br />
              {receipt.customer.address}
            </p>
            <ul className="mt-3 space-y-1 border-t pt-3 text-sm">
              {receipt.items.map((i) => (
                <li key={i.product_id} className="flex justify-between">
                  <span>{i.name} × {i.qty}</span>
                  <span>{rs(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{rs(receipt.subtotal)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{rs(receipt.delivery)}</span></div>
              <div className="flex justify-between text-base font-bold">
                <span>Total</span><span>{rs(receipt.total)}</span>
              </div>
            </div>
            <button
              onClick={() => setReceipt(null)}
              className="mt-4 w-full rounded bg-blue-700 py-2 text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}