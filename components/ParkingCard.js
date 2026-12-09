"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function ParkingCard({ profile }) {
  const [records, setRecords] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [facilityId, setFacilityId] = useState("");
  const [plate, setPlate] = useState("");
  const [spot, setSpot] = useState("");
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("parking_records")
      .select("*, facility(name)")
      .order("parked_at", { ascending: false })
      .limit(5);
    setRecords(data || []);
  }, []);

  useEffect(() => {
    load();
    supabase
      .from("facility")
      .select("facility_id, name")
      .order("name")
      .then(({ data }) => setHospitals(data || []));
    // Default to the hospital the patient is admitted in
    supabase
      .from("admission_details")
      .select("facility_id")
      .eq("status", "Admitted")
      .limit(1)
      .then(({ data }) => {
        if (data && data[0]) setFacilityId(String(data[0].facility_id));
      });
  }, [load]);

  async function save(e) {
    e.preventDefault();
    setMsg("");
    setSaving(true);

    let photo_url = null;
    if (file) {
      if (file.size > 3 * 1024 * 1024) {
        setMsg("❌ Photo must be under 3 MB.");
        setSaving(false);
        return;
      }
      const ext = file.name.split(".").pop().toLowerCase();
      const path = profile.id + "/" + Date.now() + "." + ext;
      const up = await supabase.storage.from("parking-photos").upload(path, file);
      if (up.error) {
        setMsg("❌ Photo upload failed: " + up.error.message);
        setSaving(false);
        return;
      }
      photo_url = supabase.storage.from("parking-photos").getPublicUrl(path).data.publicUrl;
    }

    const { error } = await supabase.from("parking_records").insert({
      facility_id: Number(facilityId),
      patient_id: profile.id,

      car_plate: plate.toUpperCase(),
      parking_spot: spot,
      photo_url,
    });

    setSaving(false);
    if (error) {
      setMsg("❌ " + error.message);
    } else {
      setMsg("✅ Parking saved");
      setPlate("");
      setSpot("");
      setFile(null);
      setFileKey((k) => k + 1);
      load();
    }
  }

  async function markLeft(id) {
    await supabase
      .from("parking_records")
      .update({ status: "Left", left_at: new Date().toISOString() })
      .eq("parking_id", id);
    load();
  }

  const input = "w-full rounded border p-2 text-sm";

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h2 className="mb-3 text-lg font-bold text-blue-900">🚗 My parking</h2>

      <ul className="mb-4 space-y-3">
        {records.length === 0 && <p className="text-sm text-gray-500">No parking records yet.</p>}
        {records.map((r) => (
          <li key={r.parking_id} className="flex gap-3 rounded border p-3 text-sm">
            {r.photo_url ? (
              <img src={r.photo_url} alt="Car" className="h-16 w-24 rounded object-cover" />
            ) : (
              <div className="flex h-16 w-24 items-center justify-center rounded bg-blue-50 text-2xl">🚗</div>
            )}
            <div className="flex-1">
              <p className="font-bold">{r.car_plate}</p>
              <p className="text-gray-500">
                Spot {r.parking_spot} · {r.facility?.name}
              </p>
              <p className="text-xs text-gray-400">
                {new Date(r.parked_at).toLocaleString()}
              </p>
            </div>
            <div className="text-right">
              <span className={"rounded px-2 py-0.5 text-xs " + (r.status === "Parked" ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600")}>
                {r.status}
              </span>
              {r.status === "Parked" && (
                <button onClick={() => markLeft(r.parking_id)} className="mt-2 block rounded border px-2 py-1 text-xs">
                  Mark as left
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={save} className="space-y-2 border-t pt-3">
        <p className="text-sm font-medium">Register a car</p>
        <select className={input} value={facilityId} onChange={(e) => setFacilityId(e.target.value)} required>
          <option value="">Select hospital</option>
          {hospitals.map((h) => (
            <option key={h.facility_id} value={h.facility_id}>{h.name}</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input className={input} placeholder="Car plate (e.g. LEA-1234)"
            value={plate} onChange={(e) => setPlate(e.target.value)} required />
          <input className={input} placeholder="Parking spot (e.g. B-12)"
            value={spot} onChange={(e) => setSpot(e.target.value)} required />
        </div>
        <input key={fileKey} className={input} type="file" accept="image/*"
          onChange={(e) => setFile(e.target.files[0] || null)} />
        <button disabled={saving} className="w-full rounded bg-blue-700 py-2 text-sm text-white disabled:opacity-50">
          {saving ? "Saving..." : "Save parking"}
        </button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
    </div>
  );
}