"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Logo from "../components/Logo";

// The map only works in the browser, so we load it this way
const CityMap = dynamic(() => import("../components/CityMap"), { ssr: false });

const HEADLINES = [
  "New OPD timings announced for all teaching hospitals",
  "Free dengue screening camps this month in Lahore and Islamabad",
  "Online appointment booking now available",
  "Pharmacy home delivery coming soon",
];

export default function Home() {
  const [city, setCity] = useState(null);
  const [hospitals, setHospitals] = useState([]);

  useEffect(() => {
    if (!city) {
      setHospitals([]);
      return;
    }
    supabase
      .from("facility")
      .select("*")
      .eq("city", city)
      .order("name")
      .limit(4)
      .then(({ data, error }) => {
        if (error) console.error(error);
        setHospitals(data || []);
      });
  }, [city]);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* MENU BAR */}
      <nav className="sticky top-0 z-50 bg-[linear-gradient(90deg,#1d4ed8_0%,#1d4ed8_30%,#3b82f6_100%)] text-white shadow">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
          <Link href="/">
  <Logo text="NHHMS" />
</Link>
          <div className="flex gap-6 text-sm">
            <a href="#headlines">Headlines</a>
            <a href="#hospitals">Hospitals</a>
            <Link href="/pharmacy">Pharmacy</Link>
            <Link href="/food">Canteen</Link>
            <Link href="/login">Login</Link>
            <Link href="/signup" className="rounded bg-white px-3 py-1 text-blue-700">
              Sign up
            </Link>
          </div>
        </div>
      </nav>
      <header
  className="relative bg-blue-800 bg-cover bg-center"
  style={{ backgroundImage: "url('/hero.jpg')" }}
>
  <div className="absolute inset-0 bg-blue-900/60" />
  <div className="relative mx-auto max-w-6xl px-6 py-24 text-white">
    <h1 className="text-4xl font-bold md:text-5xl">
      Quality healthcare, closer to you
    </h1>
    <p className="mt-3 max-w-xl text-lg text-blue-100">
      Find hospitals in Lahore and Islamabad, book appointments online,
      and order medicines.
    </p>
    <div className="mt-6 flex gap-3">
      <a href="#hospitals" className="rounded bg-white px-5 py-2 font-medium text-blue-700">
        Find a hospital
      </a>
      <Link href="/pharmacy" className="rounded border border-white px-5 py-2">
        Pharmacy
      </Link>
    </div>
  </div>
</header>

      <main className="mx-auto max-w-6xl space-y-12 p-6">
        {/* HEADLINES */}
        <section id="headlines">
          <h2 className="mb-3 text-2xl font-bold">Important Headlines</h2>
          <ul className="space-y-2">
            {HEADLINES.map((h) => (
              <li key={h} className="rounded border-l-4 border-blue-600 bg-blue-50 p-3">
                {h}
              </li>
            ))}
          </ul>
        </section>

        {/* MAP + HOSPITALS */}
        <section id="hospitals">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              {city ? `Hospitals in ${city}` : "Find a hospital: click a city"}
            </h2>
            {city && (
              <button
                onClick={() => setCity(null)}
                className="rounded border px-3 py-1 text-sm"
              >
                ← Back to all cities
              </button>
            )}
          </div>

          <CityMap selectedCity={city} hospitals={hospitals} onSelectCity={setCity} />

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {hospitals.map((h) => (
              <div key={h.facility_id} className="rounded-lg border p-4 shadow-sm">
                {h.image_url && (
  <img
    src={h.image_url}
    alt={h.name}
    className="mb-3 h-40 w-full rounded object-cover"
  />
)}
                <h3 className="text-lg font-bold">{h.name}</h3>
                <p className="text-sm text-gray-500">{h.facility_type}</p>
                <p className="mt-2">📍 {h.address}</p>
                <p>📞 {h.phone}</p>
                <div className="mt-3 flex gap-3">
                  <a
                    href={`https://www.google.com/maps?q=${h.latitude},${h.longitude}`}
                    target="_blank"
                    className="rounded border px-3 py-1 text-sm"
                  >
                    View on map
                  </a>
                  <Link
                    href={`/book?hospital=${h.facility_id}`}
                    className="rounded bg-blue-700 px-3 py-1 text-sm text-white"
                  >
                    Book appointment
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* PHARMACY (placeholder for now) */}
        <section id="pharmacy">
          <h2 className="mb-3 text-2xl font-bold">Pharmacy</h2>
          <Link
  href="/pharmacy"
  className="inline-block rounded bg-blue-700 px-5 py-3 text-white"
>
  Browse the pharmacy →
</Link>
        </section>
      </main>

      <footer className="bg-gray-100 p-6 text-center text-sm text-gray-500">
        NHHMS, National Hospital and Healthcare Management System
      </footer>
    </div>
  );
}