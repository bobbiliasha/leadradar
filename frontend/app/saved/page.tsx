"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api, authHeaders, emitToast, supabaseClient } from "../components/api";
import CRMBoard from "../components/CRMBoard";

const empty = { new: [], contacted: [], interested: [], negotiating: [], closed: [], ignored: [] };

export default function SavedPage() {
  const router = useRouter();
  const [grouped, setGrouped] = useState<Record<string, any[]>>(empty);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data } = await supabaseClient.auth.getSession();
      if (!data.session) {
        router.replace("/login");
        return;
      }
      try {
        const response = await api.get("/api/saved", { headers: await authHeaders() });
        setGrouped({ ...empty, ...response.data });
      } catch (error) {
        emitToast("Could not load saved leads.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  const total = useMemo(() => Object.values(grouped).reduce((sum, rows) => sum + rows.length, 0), [grouped]);

  if (loading) return <main className="p-8 text-gray-400">Loading saved leads...</main>;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold">Saved Leads</h1>
        <p className="mt-2 text-gray-400">Move leads through your outreach pipeline.</p>
      </div>
      {total === 0 ? (
        <div className="rounded-lg border border-gray-800 bg-gray-900 p-10 text-center">
          <h2 className="text-xl font-semibold">No saved leads yet</h2>
          <p className="mt-2 text-gray-400">Run a search and save your best matches to build a CRM board.</p>
        </div>
      ) : (
        <CRMBoard grouped={grouped} />
      )}
    </main>
  );
}
