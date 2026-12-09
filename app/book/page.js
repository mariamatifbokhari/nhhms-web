"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import Loading from "../../components/Loading";

const SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
];
const FEE = 1000;

export default function Book() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [role, setRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [directory, setDirectory] = useState([]);
  const [hospitalId, setHospitalId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState(SLOTS[0]);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .split("T")[0];

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setLoggedIn(true);
        setUserId(user.id);
        const { data: p } = await supabase
          .from("profiles").select("role").eq("id", user.id).single();
        setRole(p?.role || null);
        const { data: d } = await supabase.from("doctor_directory").select("*");
        setDirectory(d || []);
      }
      const { data: h } = await supabase
        .from("facility")
        .select("facility_id, name, city")
        .order("city")
        .order("name");
      setHospitals(h || []);
      const fromUrl = new URLSearchParams(window.location.search).get("hospital");
      if (fromUrl) setHospitalId(fromUrl);
      setReady(true);
    }
    load();
  }, []);

  const doctors = directory.filter((d) => String(d.facility_id) === String(hospitalId));

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setSaving(true);
    const { error } = await supabase.from("appointments").insert({
      patient_id: userId,
      doctor_id: doctorId,
      facility_id: Number(hospitalId),
      appt_date: date,
      appt_time: time,
      reason,
      amount: FEE,
    });
    setSaving(false);
    if (error) {
      if (error.code === "23505") {
        setMessage("❌ That time slot is already taken. Please pick another time.");
      } else {
        setMessage("❌ " + error.message);
      }
    } else {
      router.push("/patient");
    }
  }

  const input = "w-full rounded border p-2";

  if (!ready) return <Loading text="Loading booking..." />;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-md rounded-lg bg-white p-6 shadow">
        <Link href="/" className="text-sm text-blue-700">← Back to home</Link>
        <h1 className="mb-4 mt-2 text-2xl font-bold">Book an appointment</h1>

        {!loggedIn && (
          <div className="space-y-3">
            <p>You need an account to book an appointment.</p>
            <div className="flex gap-3">
              <Link href="/signup" className="rounded bg-blue-700 px-4 py-2 text-white">Sign up</Link>
              <Link href="/login" className="rounded border px-4 py-2">Log in</Link>
            </div>
          </div>
        )}

        {loggedIn && role !== "patient" && (
          <p>Only patient accounts can book appointments.</p>
        )}

        {loggedIn && role === "patient" && (
          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="block text-sm text-gray-600">Hospital</label>
            <select className={input} value={hospitalId} required
              onChange={(e) => { setHospitalId(e.target.value); setDoctorId(""); }}>
              <option value="">Select a hospital</option>
              {hospitals.map((h) => (
                <option key={h.facility_id} value={h.facility_id}>
                  {h.name} ({h.city})
                </option>
              ))}
            </select>

            <label className="block text-sm text-gray-600">Doctor</label>
            <select className={input} value={doctorId} required
              onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">
                {hospitalId && doctors.length === 0 ? "No doctors at this hospital yet" : "Select a doctor"}
              </option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name} ({d.specialization})
                </option>
              ))}
            </select>

            <label className="block text-sm text-gray-600">Date</label>
            <input className={input} type="date" min={today} value={date}
              onChange={(e) => setDate(e.target.value)} required />

            <label className="block text-sm text-gray-600">Time</label>
            <select className={input} value={time} onChange={(e) => setTime(e.target.value)}>
              {SLOTS.map((s) => <option key={s}>{s}</option>)}
            </select>

            <textarea className={input} placeholder="Reason for visit (optional)"
              value={reason} onChange={(e) => setReason(e.target.value)} />

            <p className="text-sm text-gray-600">Consultation fee: Rs {FEE}</p>

            <button type="submit" disabled={saving}
              className="w-full rounded bg-blue-700 p-2 text-white disabled:opacity-50">
              {saving ? "Booking..." : "Confirm booking"}
            </button>
            {message && <p className="text-sm">{message}</p>}
          </form>
        )}
      </div>
    </div>
  );
}