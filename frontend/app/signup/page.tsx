"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { emitToast, supabaseClient } from "../components/api";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  async function signup() {
    setLoading(true);
    const { error } = await supabaseClient.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    setLoading(false);
    if (error) {
      emitToast(error.message);
      return;
    }
    emitToast("Account created. Check email if confirmation is enabled.");
    router.push("/saved");
  }

  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center px-4">
      <div className="w-full max-w-md rounded-lg border border-gray-800 bg-gray-900 p-6">
        <h1 className="mb-1 text-2xl font-semibold">Signup</h1>
        <p className="mb-6 text-sm text-gray-400">Create a free CRM workspace.</p>
        <label className="mb-4 block text-sm text-gray-300">
          Full name
          <input className="focus-ring mt-2 w-full rounded-md border border-gray-800 bg-gray-950 px-3 py-3" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="mb-4 block text-sm text-gray-300">
          Email
          <input className="focus-ring mt-2 w-full rounded-md border border-gray-800 bg-gray-950 px-3 py-3" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="mb-6 block text-sm text-gray-300">
          Password
          <input className="focus-ring mt-2 w-full rounded-md border border-gray-800 bg-gray-950 px-3 py-3" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button className="focus-ring w-full rounded-md bg-emerald-400 px-4 py-3 font-medium text-gray-950 disabled:opacity-60" onClick={signup} disabled={loading}>
          {loading ? "Creating..." : "Create account"}
        </button>
        <p className="mt-4 text-center text-sm text-gray-400">
          Have an account? <Link className="text-emerald-300" href="/login">Login</Link>
        </p>
      </div>
    </main>
  );
}
