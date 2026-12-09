"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const BADGE = {
  Ordered: "bg-yellow-100 text-yellow-800",
  "Sample collected": "bg-blue-100 text-blue-800",
  "In progress": "bg-purple-100 text-purple-800",
  Completed: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-700",
};

export default function LabTestsCard() {
  const [tests, setTests] = useState([]);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("lab_tests")
      .select("*")
      .order("ordered_at", { ascending: false })
      .limit(10);
    setTests(data || []);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">🧪 My lab tests</h2>
      {tests.length === 0 && <p className="text-sm text-gray-500">No lab tests yet.</p>}
      <ul className="space-y-3">
        {tests.map((t) => (
          <li key={t.test_id} className="rounded border p-3 text-sm">
            <div className="flex items-center justify-between">
              <p className="font-bold">{t.test_name}</p>
              <span className={"rounded px-2 py-0.5 text-xs " + BADGE[t.status]}>{t.status}</span>
            </div>
            <p className="text-xs text-gray-400">
              Ordered {new Date(t.ordered_at).toLocaleDateString()}
              {t.priority === "Urgent" ? " · Urgent" : ""}
            </p>
            {t.result_text && (
              <p className="mt-2 rounded bg-green-50 p-2">Result: {t.result_text}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}