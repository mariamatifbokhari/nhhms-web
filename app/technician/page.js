"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import RoleGuard from "../../components/RoleGuard";
import { supabase } from "../../lib/supabase";

const BADGE = {
  Ordered: "bg-yellow-100 text-yellow-800",
  "Sample collected": "bg-blue-100 text-blue-800",
  "In progress": "bg-purple-100 text-purple-800",
  Completed: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-700",
};

function TestCard({ t, onChanged }) {
  const [result, setResult] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function update(status) {
    setBusy(true);
    setMsg("");
    const { error } = await supabase.rpc("update_lab_test", {
      p_test: t.test_id,
      p_status: status,
      p_result: result,
    });
    setBusy(false);
    if (error) setMsg(error.message);
    else onChanged();
  }

  const open = !["Completed", "Cancelled"].includes(t.status);

  return (
    <div className={"rounded-lg border p-4 " + (t.status === "Ordered" ? "ring-2 ring-yellow-400" : "")}>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-bold">{t.test_name}</p>
          <p className="text-sm text-gray-500">
            Patient: {t.patient?.full_name || "-"} · Test #{t.test_id}
          </p>
        </div>
        <div className="text-right">
          <span className={"rounded px-2 py-0.5 text-xs " + BADGE[t.status]}>{t.status}</span>
          {t.priority === "Urgent" && (
            <p className="mt-1 text-xs font-bold text-red-600">URGENT</p>
          )}
        </div>
      </div>
      <p className="mt-1 text-xs text-gray-400">
        Ordered {new Date(t.ordered_at).toLocaleString()}
      </p>
      {t.notes && <p className="mt-1 text-sm">Doctor's note: {t.notes}</p>}
      {t.result_text && (
        <p className="mt-2 rounded bg-green-50 p-2 text-sm">Result: {t.result_text}</p>
      )}

      {open && (
        <div className="mt-3 space-y-2">
          {t.status === "In progress" && (
            <textarea
              className="w-full rounded border p-2 text-sm"
              rows={2}
              placeholder="Type the result here (e.g. Hb 13.2 g/dL, WBC normal)"
              value={result}
              onChange={(e) => setResult(e.target.value)}
            />
          )}
          <div className="flex flex-wrap gap-2">
            {t.status === "Ordered" && (
              <button disabled={busy} onClick={() => update("Sample collected")}
                className="rounded bg-blue-700 px-3 py-1 text-sm text-white disabled:opacity-50">
                Collect sample
              </button>
            )}
            {t.status === "Sample collected" && (
              <button disabled={busy} onClick={() => update("In progress")}
                className="rounded bg-blue-700 px-3 py-1 text-sm text-white disabled:opacity-50">
                Start testing
              </button>
            )}
            {t.status === "In progress" && (
              <button disabled={busy} onClick={() => update("Completed")}
                className="rounded bg-green-700 px-3 py-1 text-sm text-white disabled:opacity-50">
                Complete and send result
              </button>
            )}
            <button disabled={busy} onClick={() => update("Cancelled")}
              className="rounded border px-3 py-1 text-sm disabled:opacity-50">
              Cancel
            </button>
          </div>
          {msg && <p className="text-sm text-red-600">❌ {msg}</p>}
        </div>
      )}
    </div>
  );
}

function LabWork() {
  const [tests, setTests] = useState([]);
  const [tab, setTab] = useState("active");
  const [alert, setAlert] = useState("");
  const [error, setError] = useState("");
  const known = useRef(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("lab_tests")
      .select("*, patient:profiles!lab_tests_patient_id_fkey(full_name)")
      .order("ordered_at", { ascending: false })
      .limit(80);
    if (error) {
      setError(error.message);
      return;
    }
    const list = data || [];
    if (known.current) {
      const fresh = list.filter((t) => !known.current.has(t.test_id) && t.status === "Ordered");
      if (fresh.length) {
        setAlert(fresh.length + " new test" + (fresh.length > 1 ? "s" : "") + " ordered");
      }
    }
    known.current = new Set(list.map((t) => t.test_id));
    setTests(list);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!alert) return;
    const t = setTimeout(() => setAlert(""), 8000);
    return () => clearTimeout(t);
  }, [alert]);

  const active = tests.filter((t) => !["Completed", "Cancelled"].includes(t.status));
  const done = tests.filter((t) => ["Completed", "Cancelled"].includes(t.status));
  const list = tab === "active" ? active : done;
  const count = (s) => tests.filter((t) => t.status === s).length;

  return (
    <>
      {alert && (
        <div className="fixed right-4 top-4 z-[100] flex items-center gap-3 rounded-lg border-l-4 border-blue-600 bg-white p-4 shadow-xl">
          <span className="text-2xl">🧪</span>
          <div>
            <p className="font-bold text-blue-900">New lab order!</p>
            <p className="text-sm">{alert}</p>
          </div>
          <button onClick={() => setAlert("")} className="text-gray-400">✕</button>
        </div>
      )}

      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          ["Waiting", count("Ordered"), "text-yellow-600"],
          ["Sample collected", count("Sample collected"), "text-blue-700"],
          ["In progress", count("In progress"), "text-purple-600"],
          ["Completed", count("Completed"), "text-green-600"],
        ].map(([label, n, cls]) => (
          <div key={label} className="rounded-lg bg-white p-4 shadow">
            <p className={"text-3xl font-bold " + cls}>{n}</p>
            <p className="text-sm text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg bg-white p-6 shadow">
        <div className="mb-3 flex gap-2">
          <button onClick={() => setTab("active")}
            className={"rounded px-4 py-1 text-sm " + (tab === "active" ? "bg-blue-700 text-white" : "bg-gray-100")}>
            Active ({active.length})
          </button>
          <button onClick={() => setTab("done")}
            className={"rounded px-4 py-1 text-sm " + (tab === "done" ? "bg-blue-700 text-white" : "bg-gray-100")}>
            Completed ({done.length})
          </button>
        </div>
        {list.length === 0 && <p className="text-sm text-gray-500">No tests here.</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((t) => (
            <TestCard key={t.test_id + t.status} t={t} onChanged={load} />
          ))}
        </div>
      </div>
    </>
  );
}

export default function TechnicianPage() {
  return (
    <RoleGuard allow={["technician"]} title="Lab Technician Dashboard">
      <LabWork />
    </RoleGuard>
  );
}