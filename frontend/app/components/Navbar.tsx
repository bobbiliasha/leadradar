"use client";

import Link from "next/link";
import { Radar } from "lucide-react";
import { useEffect, useState } from "react";
import { supabaseClient } from "./api";

export default function Navbar() {
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    supabaseClient.auth.getSession().then(({ data }) => setAuthed(Boolean(data.session)));
    const { data } = supabaseClient.auth.onAuthStateChange((_event, session) => setAuthed(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <nav className="sticky top-0 z-40 border-b border-gray-800 bg-gray-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-emerald-500 text-gray-950">
            <Radar size={20} />
          </span>
          LeadRadar
        </Link>
        <div className="flex items-center gap-2">
          {authed ? (
            <>
              <Link className="rounded-md px-3 py-2 text-sm text-gray-300 hover:bg-gray-900" href="/saved">
                My Saved Leads
              </Link>
              <button
                className="rounded-md border border-gray-700 px-3 py-2 text-sm text-gray-300 hover:bg-gray-900"
                onClick={() => supabaseClient.auth.signOut()}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link className="rounded-md px-3 py-2 text-sm text-gray-300 hover:bg-gray-900" href="/login">
                Login
              </Link>
              <Link className="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-950 hover:bg-white" href="/signup">
                Signup
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
