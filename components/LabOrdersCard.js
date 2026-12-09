"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const TESTS = [
  "Complete Blood Count (CBC)",
  "Blood Sugar (Fasting)",
  "Liver Function Test",
  "Kidney Function Test",
  "Lipid Profile",
  "Urine Routine",
  "Chest X-ray",
  "ECG",
  "Dengue NS1",
  "Thyroid Profile (TSH)",
];

const BADGE = {
  Ordered: "bg-yellow-100 text-yellow-800",
  "Sample collected": "bg-blue-100 text-blue-800",
  "In progress": "bg-purple-100 text-purple-800",
  Completed: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-700",
};

export default function LabOrdersCard({ patients }) {
  const [tests, setTests] = useState([]);
  const [form, setForm] = useState({ patient: "", test: TESTS[0], priority: "Routine", notes: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("lab_tests")
      .select("*, patient:profiles!lab_tests_patient_id_fkey(full_name)")
      .order("ordered_at", { ascending: false })
      .limit(30);
    setTests(data || []);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  async function order(e) {
    e.preventDefault();
    setMsg("");
    setBusy(true);
    const { error } = await supabase.rpc("order_lab_test", {
      p_patient: form.patient,
      p_test: form.test,
      p_priority: form.priority,
      p_notes: form.notes,
    });
    setBusy(false);
    if (error) setMsg("❌ " + error.message);
    else {
      setMsg("✅ Test ordered");
      setForm({ ...form, notes: "" });
      load();
    }
  }

  const input = "w-full rounded border p-2 text-sm";

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">🧪 Lab tests</h2>

      <form onSubmit={order} className="mb-5 space-y-2 border-b pb-4">
        <p className="text-sm font-medium">Order a test</p>
        <div className="grid gap-2 md:grid-cols-4">
          <select className={input} value={form.patient} required
            onChange={(e) => setForm({ ...form, patient: e.target.value })}>
            <option value="">Select patient</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className={input} value={form.test}
            onChange={(e) => setForm({ ...form, test: e.target.value })}>
            {TESTS.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className={input} value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option>Routine</option>
            <option>Urgent</option>
          </select>
          <input className={input} placeholder="Note for the lab (optional)" value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>
        <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-sm text-white disabled:opacity-50">
          Order test
        </button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>

      {tests.length === 0 && <p className="text-sm text-gray-500">No lab tests ordered yet.</p>}
      <div className="overflow-x-auto">
        {tests.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-blue-50">
                <th className="p-2">Patient</th>
                <th className="p-2">Test</th>
                <th className="p-2">Priority</th>
                <th className="p-2">Status</th>
                <th className="p-2">Result</th>
              </tr>
            </thead>
            <tbody>
              {tests.map((t) => (
                <tr key={t.test_id} className="border-b align-top">
                  <td className="p-2">{t.patient?.full_name}</td>
                  <td className="p-2">{t.test_name}</td>
                  <td className="p-2">{t.priority}</td>
                  <td className="p-2">
                    <span className={"rounded px-2 py-0.5 text-xs " + BADGE[t.status]}>{t.status}</span>
                  </td>
                  <td className="p-2">{t.result_text || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}