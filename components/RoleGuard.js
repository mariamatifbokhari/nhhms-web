"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Loading from "./Loading";
import Logo from "./Logo";

// Where each role lands after logging in
export const HOME = {
  patient: "/patient",
  doctor: "/doctor",
  nurse: "/nurse",
  pharmacist: "/pharmacist",
  admin: "/admin",
  canteen: "/canteen",
    technician: "/technician",
};

export default function RoleGuard({ allow, title, children }) {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const key = allow.join(",");

  useEffect(() => {
    async function check() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!data) {
        router.replace("/login");
        return;
      }
      if (!key.split(",").includes(data.role)) {
        router.replace(HOME[data.role] || "/");
        return;
      }
      setProfile(data);
    }
    check();
  }, [router, key]);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  if (!profile) return <Loading text="Loading your dashboard..." />;

  return (
    <div className="min-h-screen bg-blue-50">
      <header className="bg-[linear-gradient(90deg,#1d4ed8_0%,#1d4ed8_30%,#3b82f6_100%)] text-white shadow">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
          <div className="flex items-center gap-3">
  <Logo size="h-16" />
  <div>
    <h1 className="text-xl font-bold">{title}</h1>
    <p className="text-sm text-blue-100">
      {profile.full_name} · {profile.role}
    </p>
  </div>
</div>
          <div className="flex gap-3 text-sm">
            <Link href="/" className="rounded border border-white px-3 py-1">Home</Link>
            <button onClick={logout} className="rounded bg-white px-3 py-1 text-blue-700">
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 p-6">
        {typeof children === "function" ? children(profile) : children}
      </main>
    </div>
  );
}