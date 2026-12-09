"use client";
import { useCallback, useEffect, useState } from "react";
import RoleGuard from "../../components/RoleGuard";
import { supabase } from "../../lib/supabase";

const rs = (n) => "Rs " + Number(n || 0).toLocaleString();
const ROLES = ["patient", "doctor", "nurse", "technician", "pharmacist", "canteen", "admin"];
const TYPES = ["Teaching Hospital", "Non-Teaching Hospital", "Clinic"];
const APPT_STATUS = ["Booked", "Completed", "Cancelled", "NoShow"];

async function count(table, filter) {
  let q = supabase.from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count } = await q;
  return count ?? 0;
}

function Bars({ title, rows, color = "bg-blue-600" }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="rounded-lg bg-white p-5 shadow">
      <h3 className="mb-3 font-bold text-blue-900">{title}</h3>
      <div className="space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="text-sm">
            <div className="flex justify-between">
              <span className="capitalize">{label}</span>
              <span className="font-medium">{value}</span>
            </div>
            <div className="h-2 rounded bg-blue-50">
              <div className={"h-2 rounded " + color} style={{ width: (value / max) * 100 + "%" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- OVERVIEW ---------- */
function Overview() {
  const [d, setD] = useState(null);

  useEffect(() => {
    async function load() {
      const [
        users, appts, teaching, nonTeaching, admitted, canteen, pharmacy, pharmRows, canteenRows,
      ] = await Promise.all([
        Promise.all(ROLES.map((r) => count("profiles", (q) => q.eq("role", r)))),
        Promise.all(APPT_STATUS.map((s) => count("appointments", (q) => q.eq("status", s)))),
        count("facility", (q) => q.eq("facility_type", "Teaching Hospital")),
        count("facility", (q) => q.neq("facility_type", "Teaching Hospital")),
        count("admissions", (q) => q.eq("status", "Admitted")),
        count("canteen_orders"),
        count("pharmacy_orders"),
        supabase.from("pharmacy_orders").select("total").neq("status", "Cancelled").limit(1000),
        supabase.from("canteen_orders").select("total").neq("status", "Cancelled").limit(1000),
      ]);
      const sum = (r) => (r.data || []).reduce((s, x) => s + Number(x.total), 0);
      setD({
        users, appts, teaching, nonTeaching, admitted, canteen, pharmacy,
        pharmRevenue: sum(pharmRows), canteenRevenue: sum(canteenRows),
      });
    }
    load();
  }, []);

  if (!d) return <p className="text-gray-500">Loading overview...</p>;

  const totalUsers = d.users.reduce((a, b) => a + b, 0);
  const tiles = [
    ["Total users", totalUsers, "text-blue-700"],
    ["Teaching hospitals", d.teaching, "text-indigo-600"],
    ["Non-teaching", d.nonTeaching, "text-sky-600"],
    ["In-patients now", d.admitted, "text-green-600"],
    ["Canteen orders", d.canteen, "text-orange-600"],
    ["Pharmacy orders", d.pharmacy, "text-purple-600"],
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map(([label, n, cls]) => (
          <div key={label} className="rounded-lg bg-white p-4 shadow">
            <p className={"text-3xl font-bold " + cls}>{n}</p>
            <p className="text-sm text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Bars title="Users by role" rows={ROLES.map((r, i) => [r, d.users[i]])} />
        <Bars title="Appointments by status" rows={APPT_STATUS.map((s, i) => [s, d.appts[i]])} color="bg-green-600" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Pharmacy sales (excluding cancelled)</p>
          <p className="text-2xl font-bold text-purple-700">{rs(d.pharmRevenue)}</p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Canteen sales (excluding cancelled)</p>
          <p className="text-2xl font-bold text-orange-600">{rs(d.canteenRevenue)}</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- HOSPITALS ---------- */
function HospitalRow({ h, stats, onSaved }) {
  const [type, setType] = useState(h.facility_type);
  const [phone, setPhone] = useState(h.phone || "");
  const [msg, setMsg] = useState("");
  const changed = type !== h.facility_type || phone !== (h.phone || "");

  async function save() {
    const { error } = await supabase
      .from("facility")
      .update({ facility_type: type, phone })
      .eq("facility_id", h.facility_id);
    if (error) setMsg("❌");
    else {
      setMsg("✅");
      onSaved();
    }
  }

  return (
    <tr className="border-b align-middle">
      <td className="p-2 font-medium">{h.name}</td>
      <td className="p-2">{h.city}</td>
      <td className="p-2">
        <select value={type} onChange={(e) => setType(e.target.value)} className="rounded border p-1 text-xs">
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </td>
      <td className="p-2">
        <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-32 rounded border p-1 text-xs" />
      </td>
      <td className="p-2">{stats.beds}</td>
      <td className="p-2">{stats.occupied}</td>
      <td className="p-2">{stats.staff}</td>
      <td className="p-2">
        {changed && (
          <button onClick={save} className="rounded bg-blue-700 px-2 py-1 text-xs text-white">Save</button>
        )}{" "}
        {msg}
      </td>
    </tr>
  );
}

function Hospitals() {
  const [facilities, setFacilities] = useState([]);
  const [stats, setStats] = useState({});

  const load = useCallback(async () => {
    const [f, w, b, a, s] = await Promise.all([
      supabase.from("facility").select("*").order("name"),
      supabase.from("wards").select("ward_id, facility_id"),
      supabase.from("beds").select("bed_id, ward_id"),
      supabase.from("admission_details").select("bed_id, facility_id").eq("status", "Admitted"),
      supabase.from("profiles").select("facility_id").not("facility_id", "is", null),
    ]);
    const wardFac = {};
    (w.data || []).forEach((x) => (wardFac[x.ward_id] = x.facility_id));
    const st = {};
    const get = (id) => (st[id] = st[id] || { beds: 0, occupied: 0, staff: 0 });
    (b.data || []).forEach((x) => { if (wardFac[x.ward_id]) get(wardFac[x.ward_id]).beds++; });
    (a.data || []).forEach((x) => get(x.facility_id).occupied++);
    (s.data || []).forEach((x) => get(x.facility_id).staff++);
    setStats(st);
    setFacilities(f.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const groups = [
    ["🎓 Teaching hospitals", facilities.filter((f) => f.facility_type === "Teaching Hospital")],
    ["🏥 Non-teaching hospitals and clinics", facilities.filter((f) => f.facility_type !== "Teaching Hospital")],
  ];

  return (
    <div className="space-y-6">
      {groups.map(([title, list]) => (
        <div key={title} className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-3 text-lg font-bold text-blue-900">{title} ({list.length})</h2>
          {list.length === 0 && <p className="text-sm text-gray-500">None.</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-blue-50">
                  <th className="p-2">Hospital</th>
                  <th className="p-2">City</th>
                  <th className="p-2">Type</th>
                  <th className="p-2">Phone</th>
                  <th className="p-2">Beds</th>
                  <th className="p-2">Occupied</th>
                  <th className="p-2">Staff</th>
                  <th className="p-2"></th>
                </tr>
              </thead>
              <tbody>
                {list.map((h) => (
                  <HospitalRow
                    key={h.facility_id + h.facility_type + (h.phone || "")}
                    h={h}
                    stats={stats[h.facility_id] || { beds: 0, occupied: 0, staff: 0 }}
                    onSaved={load}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <p className="text-xs text-gray-500">
        Changing a hospital's type or phone number updates the public home page too.
      </p>
    </div>
  );
}

/* ---------- USERS ---------- */
function UserRow({ u, facilities, onSaved }) {
  const [role, setRole] = useState(u.role);
  const [fac, setFac] = useState(u.facility_id ? String(u.facility_id) : "");
  const [msg, setMsg] = useState("");
  const changed = role !== u.role || fac !== (u.facility_id ? String(u.facility_id) : "");

  async function save() {
    setMsg("");
    const { error } = await supabase.rpc("admin_set_role", {
      p_user: u.id,
      p_role: role,
      p_facility: fac ? Number(fac) : null,
    });
    if (error) setMsg(error.message);
    else onSaved();
  }

  return (
    <tr className="border-b align-middle">
      <td className="p-2 font-medium">{u.full_name || "(no name)"}</td>
      <td className="p-2">{u.email}</td>
      <td className="p-2">{u.phone}</td>
      <td className="p-2">
        <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded border p-1 text-xs">
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
      </td>
      <td className="p-2">
        <select value={fac} onChange={(e) => setFac(e.target.value)} className="max-w-40 rounded border p-1 text-xs">
          <option value="">None</option>
          {facilities.map((f) => <option key={f.facility_id} value={f.facility_id}>{f.name}</option>)}
        </select>
      </td>
      <td className="p-2">
        {changed && (
          <button onClick={save} className="rounded bg-blue-700 px-2 py-1 text-xs text-white">Save</button>
        )}
        {msg && <p className="text-xs text-red-600">{msg}</p>}
      </td>
    </tr>
  );
}

function Users() {
  const [users, setUsers] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    const u = await supabase
      .from("profiles")
      .select("id, full_name, email, phone, role, facility_id")
      .order("role")
      .order("full_name");
    setUsers(u.data || []);
    const f = await supabase.from("facility").select("facility_id, name").order("name");
    setFacilities(f.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const shown = users.filter((u) =>
    ((u.full_name || "") + (u.email || "") + u.role).toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-blue-900">All users ({users.length})</h2>
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder="Search name, email or role..." className="rounded border p-2 text-sm" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-blue-50">
              <th className="p-2">Name</th>
              <th className="p-2">Email</th>
              <th className="p-2">Phone</th>
              <th className="p-2">Role</th>
              <th className="p-2">Hospital</th>
              <th className="p-2"></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((u) => (
              <UserRow key={u.id + u.role + (u.facility_id || "")} u={u} facilities={facilities} onSaved={load} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">
        Doctors and nurses need a hospital assigned to see their hospital's data.
      </p>
    </div>
  );
}

/* ---------- ACTIVITY ---------- */
const time = (t) => new Date(t).toLocaleString();

const FEEDS = {
  Appointments: {
    load: () =>
      supabase.from("appointments")
        .select("*, facility(name), patient:profiles!appointments_patient_id_fkey(full_name)")
        .order("appt_date", { ascending: false }).limit(50),
    cols: [
      ["Date", (r) => r.appt_date],
      ["Time", (r) => r.appt_time.slice(0, 5)],
      ["Patient", (r) => r.patient?.full_name],
      ["Hospital", (r) => r.facility?.name],
      ["Status", (r) => r.status],
      ["Fee", (r) => rs(r.amount)],
    ],
  },
    Admissions: {
    load: () =>
      supabase.from("admission_details")
        .select("*")
        .order("admitted_at", { ascending: false }).limit(50),
    cols: [
      ["Patient", (r) => r.patient_name],
      ["Hospital", (r) => r.facility_name],
      ["Ward", (r) => r.ward_name],
      ["Room / bed", (r) => r.room_number + " / " + r.bed_number],
      ["Reason", (r) => r.reason],
      ["Status", (r) => r.status],
      ["Admitted", (r) => time(r.admitted_at)],
    ],
  },
  "Canteen orders": {
    load: () =>
      supabase.from("canteen_orders").select("*, facility(name)")
        .order("created_at", { ascending: false }).limit(50),
    cols: [
      ["#", (r) => r.order_id],
      ["Customer", (r) => r.customer_name],
      ["Hospital", (r) => r.facility?.name],
      ["Deliver to", (r) => r.delivery_location],
      ["Total", (r) => rs(r.total)],
      ["Status", (r) => r.status],
      ["Time", (r) => time(r.created_at)],
    ],
  },
  "Pharmacy orders": {
    load: () =>
      supabase.from("pharmacy_orders").select("*")
        .order("created_at", { ascending: false }).limit(50),
    cols: [
      ["#", (r) => r.order_id],
      ["Customer", (r) => r.customer_name],
      ["Phone", (r) => r.phone],
      ["Total", (r) => rs(r.total)],
      ["Status", (r) => r.status],
      ["Time", (r) => time(r.created_at)],
    ],
  },
    "Lab tests": {
    load: () =>
      supabase.from("lab_tests")
        .select("*, facility(name), patient:profiles!lab_tests_patient_id_fkey(full_name)")
        .order("ordered_at", { ascending: false }).limit(50),
    cols: [
      ["Patient", (r) => r.patient?.full_name],
      ["Test", (r) => r.test_name],
      ["Hospital", (r) => r.facility?.name],
      ["Priority", (r) => r.priority],
      ["Status", (r) => r.status],
      ["Ordered", (r) => time(r.ordered_at)],
    ],
  },
    Parking: {
    load: () =>
      supabase.from("parking_records")
        .select("*, facility(name), patient:profiles!parking_records_patient_id_fkey(full_name)")
        .order("parked_at", { ascending: false }).limit(50),
    cols: [
      ["Patient", (r) => r.patient?.full_name],
      ["Plate", (r) => r.car_plate],
      ["Spot", (r) => r.parking_spot],
      ["Hospital", (r) => r.facility?.name],
      ["Status", (r) => r.status],
      ["Time", (r) => time(r.parked_at)],
    ],
  },
};

function Activity() {
  const [feed, setFeed] = useState("Appointments");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setRows([]);
    setError("");
    FEEDS[feed].load().then(({ data, error }) => {
      if (error) setError(error.message);
      setRows(data || []);
    });
  }, [feed]);

  const cols = FEEDS[feed].cols;

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="mb-4 flex flex-wrap gap-2">
        {Object.keys(FEEDS).map((f) => (
          <button key={f} onClick={() => setFeed(f)}
            className={"rounded-full px-4 py-1 text-sm " + (feed === f ? "bg-blue-700 text-white" : "bg-blue-50 text-blue-900")}>
            {f}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {rows.length === 0 && !error && <p className="text-sm text-gray-500">Nothing here yet.</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-blue-50">
              {cols.map(([h]) => <th key={h} className="p-2">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b">
                {cols.map(([h, fn]) => <td key={h} className="p-2">{fn(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gray-400">Showing the latest 50 records.</p>
    </div>
  );
}

/* ---------- PAGE ---------- */
function AdminWork() {
  const [tab, setTab] = useState("Overview");
  const tabs = ["Overview", "Hospitals", "Users", "Activity"];

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={"rounded-lg px-5 py-2 text-sm font-medium " + (tab === t ? "bg-blue-700 text-white shadow" : "bg-white text-blue-900")}>
            {t}
          </button>
        ))}
      </div>
      {tab === "Overview" && <Overview />}
      {tab === "Hospitals" && <Hospitals />}
      {tab === "Users" && <Users />}
      {tab === "Activity" && <Activity />}
    </>
  );
}

export default function AdminPage() {
  return (
    <RoleGuard allow={["admin"]} title="Admin Dashboard">
      <AdminWork />
    </RoleGuard>
  );
}