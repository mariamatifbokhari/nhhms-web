"use client";
import { useEffect, useState } from "react";
import RoleGuard from "../../components/RoleGuard";
import { supabase } from "../../lib/supabase";

function NurseWork() {
  const [assignments, setAssignments] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [outpatients, setOutpatients] = useState([]);
  const [doctors, setDoctors] = useState({});
  const [parking, setParking] = useState({});
  const [food, setFood] = useState({});
  const [error, setError] = useState("");
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString().split("T")[0];

  useEffect(() => {
    async function load() {
      const a = await supabase
        .from("nurse_assignments")
        .select("*, ward:wards(name, ward_type, floor)");
      if (a.error) setError(a.error.message);
      setAssignments(a.data || []);

      const adm = await supabase
        .from("admission_details")
        .select("*")
        .eq("status", "Admitted")
        .order("ward_id");
      if (adm.error) setError(adm.error.message);
      setAdmissions(adm.data || []);

      const op = await supabase
        .from("appointments")
        .select("*, patient:profiles!appointments_patient_id_fkey(full_name, phone)")
        .eq("appt_date", today)
        .order("appt_time");
      setOutpatients(op.data || []);

      const { data: docs } = await supabase.from("doctor_directory").select("id, full_name");
      const dmap = {};
      (docs || []).forEach((d) => (dmap[d.id] = d.full_name));
      setDoctors(dmap);

      const pk = await supabase.from("parking_records").select("*").eq("status", "Parked");
      const pmap = {};
      (pk.data || []).forEach((r) => (pmap[r.patient_id] = r));
      setParking(pmap);

      const fd = await supabase
        .from("canteen_orders")
        .select("patient_id, status, items:canteen_order_items(name, qty)")
        .in("status", ["Placed", "Preparing", "Ready"])
        .order("created_at", { ascending: false });
      const fmap = {};
      (fd.data || []).forEach((o) => {
        if (!fmap[o.patient_id]) fmap[o.patient_id] = [];
        fmap[o.patient_id].push(o);
      });
      setFood(fmap);
    }
    load();
  }, [today]);

  const shiftColor = {
    Morning: "bg-yellow-100 text-yellow-800",
    Evening: "bg-orange-100 text-orange-800",
    Night: "bg-indigo-100 text-indigo-800",
  };

  return (
    <>
      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div>
        <h2 className="mb-3 text-lg font-bold text-blue-900">My assigned wards</h2>
        {assignments.length === 0 && (
          <p className="rounded bg-white p-4 text-gray-500 shadow">No ward assigned yet.</p>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          {assignments.map((a) => {
            const count = admissions.filter((x) => x.ward_id === a.ward_id).length;
            return (
              <div key={a.assignment_id} className="rounded-lg border-t-4 border-blue-600 bg-white p-4 shadow">
                <p className="text-lg font-bold">{a.ward?.name}</p>
                <p className="text-sm text-gray-500">{a.ward?.ward_type} · Floor {a.ward?.floor}</p>
                <span className={"mt-2 inline-block rounded px-2 py-0.5 text-xs " + shiftColor[a.shift_type]}>
                  {a.shift_type} shift
                </span>
                <p className="mt-3 text-2xl font-bold text-blue-700">{count}</p>
                <p className="text-xs text-gray-500">in-patients</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-3 text-lg font-bold text-blue-900">In-patients</h2>
        {assignments.map((a) => {
          const rows = admissions.filter((x) => x.ward_id === a.ward_id);
          return (
            <div key={a.assignment_id} className="mb-5">
              <h3 className="mb-1 font-bold text-blue-700">{a.ward?.name}</h3>
              {rows.length === 0 ? (
                <p className="text-sm text-gray-500">No in-patients in this ward.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b bg-blue-50">
                        <th className="p-2">Patient</th>
                        <th className="p-2">Room</th>
                        <th className="p-2">Bed</th>
                        <th className="p-2">Doctor</th>
                        <th className="p-2">Reason</th>
                        <th className="p-2">🚗 Parking</th>
                        <th className="p-2">🍽️ Canteen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => {
                        const pk = parking[r.patient_id];
                        const orders = food[r.patient_id] || [];
                        return (
                          <tr key={r.admission_id} className="border-b align-top">
                            <td className="p-2 font-medium">{r.patient_name}</td>
                            <td className="p-2">{r.room_number}</td>
                            <td className="p-2">{r.bed_number}</td>
                            <td className="p-2">{doctors[r.doctor_id] || "-"}</td>
                            <td className="p-2">{r.reason}</td>
                            <td className="p-2">
                              {pk ? (
                                <div>
                                  <p>{pk.car_plate} · Spot {pk.parking_spot}</p>
                                  {pk.photo_url && (
                                    <a href={pk.photo_url} target="_blank" className="text-blue-700 underline">
                                      view photo
                                    </a>
                                  )}
                                </div>
                              ) : "-"}
                            </td>
                            <td className="p-2">
                              {orders.length === 0 ? "-" : orders.map((o, idx) => (
                                <div key={idx} className="mb-1">
                                  <span className="rounded bg-blue-100 px-1.5 text-xs text-blue-800">{o.status}</span>{" "}
                                  {(o.items || []).map((i) => i.qty + "× " + i.name).join(", ")}
                                </div>
                              ))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-3 text-lg font-bold text-blue-900">Out-patients today (appointments)</h2>
        {outpatients.length === 0 && <p className="text-sm text-gray-500">No out-patient appointments today.</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-blue-50">
                <th className="p-2">Time</th>
                <th className="p-2">Patient</th>
                <th className="p-2">Phone</th>
                <th className="p-2">Doctor</th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {outpatients.map((o) => (
                <tr key={o.appointment_id} className="border-b">
                  <td className="p-2">{o.appt_time.slice(0, 5)}</td>
                  <td className="p-2">{o.patient?.full_name}</td>
                  <td className="p-2">{o.patient?.phone}</td>
                  <td className="p-2">{doctors[o.doctor_id]}</td>
                  <td className="p-2">{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default function NursePage() {
  return (
    <RoleGuard allow={["nurse"]} title="Nurse Dashboard">
      <NurseWork />
    </RoleGuard>
  );
}