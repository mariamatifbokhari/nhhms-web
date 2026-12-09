"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import RoleGuard from "../../components/RoleGuard";
import ParkingCard from "../../components/ParkingCard";
import FoodOrdersCard from "../../components/FoodOrdersCard";
import PharmacyOrdersCard from "../../components/PharmacyOrdersCard";
import LabTestsCard from "../../components/LabTestsCard";
import { supabase } from "../../lib/supabase";

const STATUS_COLORS = {
  Booked: "bg-blue-100 text-blue-800",
  Completed: "bg-green-100 text-green-800",
  Cancelled: "bg-gray-200 text-gray-600",
  NoShow: "bg-red-100 text-red-800",
};

const TYPE_STYLE = {
  Diagnosis: { icon: "🩺", cls: "bg-red-100 text-red-700" },
  Prescription: { icon: "💊", cls: "bg-blue-100 text-blue-700" },
  "Lab Result": { icon: "🧪", cls: "bg-purple-100 text-purple-700" },
  Vaccination: { icon: "💉", cls: "bg-green-100 text-green-700" },
  Note: { icon: "📝", cls: "bg-gray-100 text-gray-700" },
};

function MyAppointments() {
  const [rows, setRows] = useState([]);
  const [doctors, setDoctors] = useState({});
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("appointments")
      .select("*, facility(name)")
      .order("appt_date", { ascending: false })
      .order("appt_time", { ascending: false });
    if (error) setError(error.message);
    setRows(data || []);
    const { data: docs } = await supabase
      .from("doctor_directory")
      .select("id, full_name, specialization");
    const map = {};
    (docs || []).forEach((d) => (map[d.id] = d));
    setDoctors(map);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function cancel(id) {
    await supabase.from("appointments").update({ status: "Cancelled" }).eq("appointment_id", id);
    load();
  }

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-blue-900">My appointments</h2>
        <Link href="/book" className="rounded bg-blue-700 px-3 py-1 text-sm text-white">
          + Book new
        </Link>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {rows.length === 0 && <p className="text-gray-500">No appointments yet.</p>}
      <ul className="space-y-3">
        {rows.map((a) => (
          <li key={a.appointment_id} className="rounded border p-3 text-sm">
            <div className="flex items-center justify-between">
              <p className="font-bold">{a.appt_date} at {a.appt_time.slice(0, 5)}</p>
              <span className={"rounded px-2 py-0.5 text-xs " + STATUS_COLORS[a.status]}>
                {a.status}
              </span>
            </div>
            <p>{a.facility?.name}</p>
            <p>
              {doctors[a.doctor_id]?.full_name || "Doctor"}
              {doctors[a.doctor_id]?.specialization
                ? " (" + doctors[a.doctor_id].specialization + ")"
                : ""}
            </p>
            {a.reason && <p className="text-gray-500">Reason: {a.reason}</p>}
            <p className="text-gray-500">Fee: Rs {a.amount}</p>
            {a.status === "Booked" && (
              <button onClick={() => cancel(a.appointment_id)}
                className="mt-2 rounded border px-2 py-1 text-xs">
                Cancel appointment
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function HealthSummary({ profile }) {
  const [vals, setVals] = useState({
    blood_group: profile.blood_group || "",
    height_cm: profile.height_cm ?? "",
    weight_kg: profile.weight_kg ?? "",
  });
  const [msg, setMsg] = useState("");

  const h = Number(vals.height_cm);
  const w = Number(vals.weight_kg);
  const bmi = h > 0 && w > 0 ? w / ((h / 100) ** 2) : null;
  const label =
    bmi == null ? "" : bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy range" : bmi < 30 ? "Overweight" : "Obese";
  const pos = bmi == null ? 0 : Math.min(100, Math.max(0, ((bmi - 15) / 25) * 100));

  function change(e) {
    setVals({ ...vals, [e.target.name]: e.target.value });
  }

  async function save(e) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase
      .from("profiles")
      .update({
        blood_group: vals.blood_group || null,
        height_cm: vals.height_cm === "" ? null : Number(vals.height_cm),
        weight_kg: vals.weight_kg === "" ? null : Number(vals.weight_kg),
      })
      .eq("id", profile.id);
    setMsg(error ? "❌ " + error.message : "✅ Saved");
  }

  const input = "w-full rounded border p-1.5 text-sm";

  return (
    <div className="rounded-lg bg-white p-5 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">Health summary</h2>

      {bmi != null && (
        <div className="mb-4">
          <div className="flex justify-between text-sm">
            <span>BMI {bmi.toFixed(1)}</span>
            <span className="font-medium text-blue-700">{label}</span>
          </div>
          <div className="relative mt-2 h-3 rounded-full bg-gradient-to-r from-sky-300 via-green-400 to-red-400">
            <div className="absolute -top-1 h-5 w-1.5 rounded bg-blue-900" style={{ left: pos + "%" }} />
          </div>
          <p className="mt-1 text-xs text-gray-400">A general indicator only, not a diagnosis.</p>
        </div>
      )}

      <form onSubmit={save} className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-xs text-gray-500">Blood group</label>
            <select className={input} name="blood_group" value={vals.blood_group} onChange={change}>
              <option value="">Unknown</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Height (cm)</label>
            <input className={input} name="height_cm" type="number" value={vals.height_cm} onChange={change} />
          </div>
          <div>
            <label className="text-xs text-gray-500">Weight (kg)</label>
            <input className={input} name="weight_kg" type="number" value={vals.weight_kg} onChange={change} />
          </div>
        </div>
        <button className="w-full rounded bg-blue-700 py-1.5 text-sm text-white">Save</button>
        {msg && <p className="text-xs">{msg}</p>}
      </form>
    </div>
  );
}

function Allergies({ profile }) {
  const [list, setList] = useState([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("patient_allergies")
      .select("*")
      .order("allergen");
    setList(data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase
      .from("patient_allergies")
      .insert({ patient_id: profile.id, allergen: name.trim() });
    if (error) {
      setMsg(error.code === "23505" ? "Already on your list." : error.message);
    } else {
      setName("");
      load();
    }
  }

  async function remove(id) {
    await supabase.from("patient_allergies").delete().eq("allergy_id", id);
    load();
  }

  return (
    <div className="rounded-lg bg-white p-5 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">⚠️ Allergies</h2>
      {list.length === 0 && <p className="mb-2 text-sm text-gray-500">No allergies recorded.</p>}
      <div className="mb-3 flex flex-wrap gap-2">
        {list.map((a) => (
          <span key={a.allergy_id}
            className="flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-sm text-red-800">
            {a.allergen}
            <button onClick={() => remove(a.allergy_id)} className="text-red-500" aria-label="Remove">✕</button>
          </span>
        ))}
      </div>
      <form onSubmit={add} className="flex gap-2">
        <input className="w-full rounded border p-1.5 text-sm" placeholder="e.g. Penicillin"
          value={name} onChange={(e) => setName(e.target.value)} required />
        <button className="rounded bg-blue-700 px-3 text-sm text-white">Add</button>
      </form>
      {msg && <p className="mt-1 text-xs text-red-600">{msg}</p>}
    </div>
  );
}

function HealthTimeline() {
  const [records, setRecords] = useState([]);
  const [doctors, setDoctors] = useState({});

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("health_records")
        .select("*")
        .order("record_date", { ascending: false });
      setRecords(data || []);
      const { data: docs } = await supabase.from("doctor_directory").select("id, full_name");
      const map = {};
      (docs || []).forEach((d) => (map[d.id] = d.full_name));
      setDoctors(map);
    }
    load();
  }, []);

  return (
    <div className="rounded-lg bg-white p-5 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">Health history</h2>
      {records.length === 0 && <p className="text-sm text-gray-500">No records yet.</p>}
      <ul className="space-y-3 border-l-2 border-blue-200 pl-4">
        {records.map((r) => {
          const style = TYPE_STYLE[r.record_type] || TYPE_STYLE.Note;
          return (
            <li key={r.record_id} className="text-sm">
              <div className="flex items-center gap-2">
                <span className={"rounded px-2 py-0.5 text-xs " + style.cls}>
                  {style.icon} {r.record_type}
                </span>
                <span className="text-xs text-gray-400">{r.record_date}</span>
              </div>
              <p className="mt-1 font-medium">{r.title}</p>
              {r.details && <p className="text-gray-500">{r.details}</p>}
              {r.doctor_id && doctors[r.doctor_id] && (
                <p className="text-xs text-gray-400">by {doctors[r.doctor_id]}</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function HospitalStay() {
  const [stay, setStay] = useState(null);

  useEffect(() => {
    supabase
      .from("admission_details")
      .select("*")
      .eq("status", "Admitted")
      .limit(1)
      .then(({ data }) => setStay(data && data[0] ? data[0] : null));
  }, []);

  if (!stay) return null;

  return (
    <div className="rounded-lg border-l-4 border-blue-600 bg-white p-6 shadow">
      <h2 className="mb-2 text-lg font-bold text-blue-900">🏥 Current hospital stay</h2>
      <p>Hospital: {stay.facility_name}</p>
      <p>Ward: {stay.ward_name}</p>
      <p>
        Room {stay.room_number}, Bed {stay.bed_number}
      </p>
      <p className="text-sm text-gray-500">
        Admitted {new Date(stay.admitted_at).toLocaleDateString()} · {stay.reason}
      </p>
    </div>
  );
}

export default function PatientPage() {
  return (
    <RoleGuard allow={["patient"]} title="Patient Dashboard">
      {(p) => (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <div className="rounded-lg bg-white p-6 shadow">
              <h2 className="mb-3 text-lg font-bold text-blue-900">My details</h2>
              <p>Phone: {p.phone}</p>
              <p>Date of birth: {p.date_of_birth}</p>
              <p>Gender: {p.gender}</p>
            </div>
            <HospitalStay />
            <MyAppointments />
            <ParkingCard profile={p} />
            <FoodOrdersCard showOrderButton />
            <PharmacyOrdersCard />
            <LabTestsCard />
          </div>
          <aside className="h-fit space-y-6 lg:sticky lg:top-6">
            <HealthSummary profile={p} />
            <Allergies profile={p} />
            <HealthTimeline />
          </aside>
        </div>
      )}
    </RoleGuard>
  );
}