"use client";
import { useCallback, useEffect, useState } from "react";
import RoleGuard from "../../components/RoleGuard";
import LabOrdersCard from "../../components/LabOrdersCard";
import { supabase } from "../../lib/supabase";

const COLORS = {
  Booked: "bg-blue-100 text-blue-800",
  Completed: "bg-green-100 text-green-800",
  Cancelled: "bg-gray-200 text-gray-600",
  NoShow: "bg-red-100 text-red-800",
};
const TYPES = ["Diagnosis", "Prescription", "Lab Result", "Vaccination", "Note"];

/* ---------- SCHEDULE ---------- */
function Schedule() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString().split("T")[0];

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("appointments")
      .select("*, facility(name), patient:profiles!appointments_patient_id_fkey(full_name, phone)")
      .gte("appt_date", today)
      .order("appt_date")
      .order("appt_time");
    if (error) setError(error.message);
    setRows(data || []);
  }, [today]);

  useEffect(() => { load(); }, [load]);

  async function setStatus(id, status) {
    await supabase.from("appointments").update({ status }).eq("appointment_id", id);
    load();
  }

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">My schedule (today and upcoming)</h2>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {rows.length === 0 && <p className="text-gray-500">No upcoming appointments.</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-blue-50">
              <th className="p-2">Date</th>
              <th className="p-2">Time</th>
              <th className="p-2">Patient</th>
              <th className="p-2">Phone</th>
              <th className="p-2">Reason</th>
              <th className="p-2">Status</th>
              <th className="p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.appointment_id} className="border-b">
                <td className="p-2">{a.appt_date}</td>
                <td className="p-2">{a.appt_time.slice(0, 5)}</td>
                <td className="p-2">{a.patient?.full_name}</td>
                <td className="p-2">{a.patient?.phone}</td>
                <td className="p-2">{a.reason}</td>
                <td className="p-2">
                  <span className={"rounded px-2 py-0.5 text-xs " + COLORS[a.status]}>{a.status}</span>
                </td>
                <td className="p-2">
                  {a.status === "Booked" && (
                    <div className="flex gap-2">
                      <button onClick={() => setStatus(a.appointment_id, "Completed")}
                        className="rounded bg-blue-700 px-2 py-1 text-xs text-white">Complete</button>
                      <button onClick={() => setStatus(a.appointment_id, "NoShow")}
                        className="rounded border px-2 py-1 text-xs">No-show</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- IN-PATIENTS: ADMIT AND DISCHARGE ---------- */
function Inpatients({ patients }) {
  const [admitted, setAdmitted] = useState([]);
  const [beds, setBeds] = useState([]);
  const [form, setForm] = useState({ patient: "", bed: "", reason: "" });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const a = await supabase
      .from("admission_details")
      .select("*")
      .eq("status", "Admitted")
      .order("admitted_at", { ascending: false });
    setAdmitted(a.data || []);
    const b = await supabase.rpc("free_beds");
    setBeds(b.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const admittedIds = admitted.map((a) => a.patient_id);
  const candidates = patients.filter((p) => !admittedIds.includes(p.id));

  async function admit(e) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.rpc("admit_patient", {
      p_patient: form.patient,
      p_bed: Number(form.bed),
      p_reason: form.reason,
    });
    if (error) setMsg("❌ " + error.message);
    else {
      setMsg("✅ Patient admitted");
      setForm({ patient: "", bed: "", reason: "" });
      load();
    }
  }

  async function discharge(id) {
    if (!window.confirm("Discharge this patient?")) return;
    const { error } = await supabase.rpc("discharge_patient", { p_admission: id });
    if (error) setMsg("❌ " + error.message);
    else setMsg("✅ Patient discharged");
    load();
  }

  const input = "w-full rounded border p-2 text-sm";

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">My in-patients</h2>

      {admitted.length === 0 && <p className="mb-3 text-sm text-gray-500">No patients admitted under you.</p>}
      <div className="mb-5 overflow-x-auto">
        {admitted.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-blue-50">
                <th className="p-2">Patient</th>
                <th className="p-2">Ward</th>
                <th className="p-2">Room / bed</th>
                <th className="p-2">Reason</th>
                <th className="p-2">Admitted</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {admitted.map((a) => (
                <tr key={a.admission_id} className="border-b">
                  <td className="p-2 font-medium">{a.patient_name}</td>
                  <td className="p-2">{a.ward_name}</td>
                  <td className="p-2">{a.room_number} / {a.bed_number}</td>
                  <td className="p-2">{a.reason}</td>
                  <td className="p-2">{new Date(a.admitted_at).toLocaleDateString()}</td>
                  <td className="p-2">
                    <button onClick={() => discharge(a.admission_id)}
                      className="rounded border px-2 py-1 text-xs">Discharge</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <form onSubmit={admit} className="space-y-2 border-t pt-4">
        <p className="text-sm font-medium">Admit a patient</p>
        <div className="grid gap-2 md:grid-cols-3">
          <select className={input} value={form.patient} required
            onChange={(e) => setForm({ ...form, patient: e.target.value })}>
            <option value="">Select patient (from your appointments)</option>
            {candidates.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className={input} value={form.bed} required
            onChange={(e) => setForm({ ...form, bed: e.target.value })}>
            <option value="">{beds.length ? "Select a free bed" : "No free beds"}</option>
            {beds.map((b) => (
              <option key={b.bed_id} value={b.bed_id}>
                {b.ward_name}, Room {b.room_number}, Bed {b.bed_number}
              </option>
            ))}
          </select>
          <input className={input} placeholder="Reason for admission" value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </div>
        <button className="rounded bg-blue-700 px-4 py-2 text-sm text-white">Admit patient</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
    </div>
  );
}

/* ---------- PATIENT HISTORY ---------- */
function PatientHistory({ doctor, patients }) {
  const [patientId, setPatientId] = useState("");
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ record_type: "Diagnosis", title: "", details: "" });
  const [msg, setMsg] = useState("");

  const load = useCallback(async (id) => {
    if (!id) {
      setRecords([]);
      return;
    }
    const { data } = await supabase
      .from("health_records")
      .select("*")
      .eq("patient_id", id)
      .order("record_date", { ascending: false })
      .order("record_id", { ascending: false });
    setRecords(data || []);
  }, []);

  useEffect(() => { load(patientId); }, [patientId, load]);

  async function add(e) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.from("health_records").insert({
      patient_id: patientId,
      doctor_id: doctor.id,
      record_type: form.record_type,
      title: form.title,
      details: form.details || null,
    });
    if (error) setMsg("❌ " + error.message);
    else {
      setMsg("✅ Record saved");
      setForm({ ...form, title: "", details: "" });
      load(patientId);
    }
  }

  const input = "w-full rounded border p-2 text-sm";

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">Patient history</h2>
      <select className={input + " mb-4"} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
        <option value="">Select one of your patients</option>
        {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>

      {patientId && (
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 font-bold">Records</h3>
            {records.length === 0 && <p className="text-sm text-gray-500">No records yet.</p>}
            <ul className="space-y-3 border-l-2 border-blue-200 pl-4">
              {records.map((r) => (
                <li key={r.record_id} className="text-sm">
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800">{r.record_type}</span>
                  <span className="ml-2 text-xs text-gray-400">{r.record_date}</span>
                  <p className="mt-1 font-medium">{r.title}</p>
                  {r.details && <p className="text-gray-500">{r.details}</p>}
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={add} className="space-y-2">
            <h3 className="font-bold">Add a record</h3>
            <select className={input} value={form.record_type}
              onChange={(e) => setForm({ ...form, record_type: e.target.value })}>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input className={input} placeholder="Title (e.g. Seasonal flu)" value={form.title} required
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <textarea className={input} rows={3} placeholder="Details (optional)" value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })} />
            <button className="rounded bg-blue-700 px-4 py-2 text-sm text-white">Save record</button>
            {msg && <p className="text-sm">{msg}</p>}
          </form>
        </div>
      )}
    </div>
  );
}

/* ---------- PAGE ---------- */
function DoctorWork({ doctor }) {
  const [patients, setPatients] = useState([]);

  useEffect(() => {
    supabase
      .from("appointments")
      .select("patient_id, patient:profiles!appointments_patient_id_fkey(full_name)")
      .eq("doctor_id", doctor.id)
      .then(({ data }) => {
        const seen = {};
        (data || []).forEach((a) => {
          seen[a.patient_id] = a.patient?.full_name || "Patient";
        });
        setPatients(Object.entries(seen).map(([id, name]) => ({ id, name })));
      });
  }, [doctor.id]);

  return (
    <>
      <Schedule />
      <Inpatients patients={patients} />
      <PatientHistory doctor={doctor} patients={patients} />
      <LabOrdersCard patients={patients} />
    </>
  );
}

export default function DoctorPage() {
  return (
    <RoleGuard allow={["doctor"]} title="Doctor Dashboard">
      {(d) => <DoctorWork doctor={d} />}
    </RoleGuard>
  );
}