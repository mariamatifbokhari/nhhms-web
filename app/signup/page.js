"use client";
import Link from "next/link";
import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function Signup() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    cnic: "",
    date_of_birth: "",
    gender: "Male",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function update(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          full_name: form.full_name,
          phone: form.phone,
          cnic: form.cnic,
          date_of_birth: form.date_of_birth,
          gender: form.gender,
        },
      },
    });

    setLoading(false);
    if (error) {
      setMessage("❌ " + error.message);
    } else {
      setMessage("✅ Account created! You can now log in.");
    }
  }

  const input = "w-full rounded border p-2";

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-md rounded-lg bg-white p-6 shadow">
        <Link href="/" className="text-sm text-blue-700">← Back to home</Link>
        <h1 className="mb-4 mt-2 text-2xl font-bold">Create your account</h1>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input className={input} name="full_name" placeholder="Full name"
            value={form.full_name} onChange={update} required />
          <input className={input} name="email" type="email" placeholder="Email"
            value={form.email} onChange={update} required />
          <input className={input} name="password" type="password"
            placeholder="Password (min 6 characters)" minLength={6}
            value={form.password} onChange={update} required />
          <input className={input} name="phone" placeholder="Phone (03xx-xxxxxxx)"
            value={form.phone} onChange={update} required />
          <input className={input} name="cnic" placeholder="CNIC (xxxxx-xxxxxxx-x)"
            value={form.cnic} onChange={update} />
          <label className="block text-sm text-gray-600">Date of birth</label>
          <input className={input} name="date_of_birth" type="date"
            value={form.date_of_birth} onChange={update} required />
          <select className={input} name="gender" value={form.gender} onChange={update}>
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>

          <button type="submit" disabled={loading}
            className="w-full rounded bg-blue-700 p-2 text-white disabled:opacity-50">
            {loading ? "Creating..." : "Sign up"}
          </button>
        </form>

        {message && <p className="mt-4 text-sm">{message}</p>}

        <p className="mt-4 text-sm">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-700 underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}