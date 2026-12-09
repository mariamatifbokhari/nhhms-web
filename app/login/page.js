"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (error) {
      setMessage("❌ " + error.message);
    } else {
      router.push("/dashboard");
    }
  }

  const input = "w-full rounded border p-2";

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-md rounded-lg bg-white p-6 shadow">
        <Link href="/" className="text-sm text-blue-700">← Back to home</Link>
        <h1 className="mb-4 mt-2 text-2xl font-bold">Log in</h1>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input className={input} type="email" placeholder="Email"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className={input} type="password" placeholder="Password"
            value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" disabled={loading}
            className="w-full rounded bg-blue-700 p-2 text-white disabled:opacity-50">
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        {message && <p className="mt-4 text-sm">{message}</p>}

        <p className="mt-4 text-sm">
          No account?{" "}
          <Link href="/signup" className="text-blue-700 underline">Sign up</Link>
        </p>
      </div>
    </div>
  );
}