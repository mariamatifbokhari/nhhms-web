"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { HOME } from "../../components/RoleGuard";
import Loading from "../../components/Loading";

export default function Dashboard() {
  const router = useRouter();

  useEffect(() => {
    async function go() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      router.replace(HOME[data?.role] || "/patient");
    }
    go();
  }, [router]);

  return <Loading text="Taking you to your dashboard..." />;
}