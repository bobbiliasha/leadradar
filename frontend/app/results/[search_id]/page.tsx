"use client";

import { Download } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { API_URL, api, emitToast, Lead } from "../../components/api";
import FilterPanel, { Filters } from "../../components/FilterPanel";
import LeadCard from "../../components/LeadCard";
import ProgressBar from "../../components/ProgressBar";

type Status = {
  search_id: string;
  status: string;
  progress: number;
  leads_found: number;
};

export default function ResultsPage() {
  const params = useParams<{ search_id: string }>();
  const searchId = params.search_id;
  const [status, setStatus] = useState<Status | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [platform, setPlatform] = useState("");
  const [sortBy, setSortBy] = useState("score");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({ platforms: [], minScore: 0, intentTypes: [], dateRange: "all" });

  const fetchLeads = useCallback(async () => {
    const platformParam = platform || filters.platforms[0] || undefined;
    const intentParam = filters.intentTypes[0] || undefined;
    const { data } = await api.get(`/api/search/${searchId}/leads`, {
      params: {
        platform: platformParam,
        min_score: filters.minScore,
        intent_type: intentParam,
        sort_by: sortBy,
        page,
        page_size: 20,
        date_range: filters.dateRange
      }
    });
    setLeads(data.leads);
  }, [searchId, platform, filters, sortBy, page]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    async function poll() {
      const { data } = await api.get(`/api/search/${searchId}/status`);
      setStatus(data);
      if (data.status === "done" || data.status === "failed") {
        if (timer) clearInterval(timer);
        await fetchLeads();
      }
    }
    poll().catch(() => emitToast("Could not load search status."));
    timer = setInterval(() => poll().catch(() => undefined), 2000);
    return () => timer && clearInterval(timer);
  }, [searchId, fetchLeads]);

  useEffect(() => {
    if (status?.status === "done") fetchLeads().catch(() => emitToast("Could not load leads."));
  }, [fetchLeads, status?.status]);

  const counts = useMemo(() => {
    const grouped: Record<string, number> = { all: leads.length, reddit: 0, twitter: 0, hackernews: 0, indiehackers: 0 };
    leads.forEach((lead) => {
      grouped[lead.platform] = (grouped[lead.platform] || 0) + 1;
    });
    return grouped;
  }, [leads]);

  function exportCsv() {
    window.location.href = `${API_URL}/api/export/${searchId}`;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {status?.status !== "done" && (
        <div className="mx-auto max-w-3xl">
          <ProgressBar progress={status?.progress || 0} status={status?.status || "pending"} />
        </div>
      )}

      {status?.status === "failed" && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-200">
          Search failed. Check backend logs and API keys, then try again.
        </div>
      )}

      {status?.status === "done" && (
        <>
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-lg border border-gray-800 bg-gray-900 p-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-semibold">Found {leads.length} leads across {Object.values(counts).filter(Boolean).length - 1 || 0} platforms</h1>
              <p className="mt-1 text-sm text-gray-400">Ranked by buying intent and fit.</p>
            </div>
            <button className="focus-ring inline-flex items-center justify-center gap-2 rounded-md bg-emerald-400 px-4 py-2 font-medium text-gray-950" onClick={exportCsv}>
              <Download size={18} />
              Export CSV
            </button>
          </div>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                ["", `All (${counts.all})`],
                ["reddit", `Reddit (${counts.reddit})`],
                ["twitter", `Twitter (${counts.twitter})`],
                ["hackernews", `HN (${counts.hackernews})`],
                ["indiehackers", `IH (${counts.indiehackers})`]
              ].map(([id, label]) => (
                <button
                  key={id || "all"}
                  className={`rounded-md border px-3 py-2 text-sm ${platform === id ? "border-emerald-400 bg-emerald-400/10 text-emerald-200" : "border-gray-800 bg-gray-900 text-gray-400"}`}
                  onClick={() => {
                    setPlatform(id);
                    setPage(1);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <select className="focus-ring rounded-md border border-gray-800 bg-gray-900 px-3 py-2 text-sm" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="score">Score</option>
              <option value="recency">Recency</option>
              <option value="urgency">Urgency</option>
              <option value="budget">Budget Signal</option>
            </select>
          </div>

          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <FilterPanel onApply={(next) => { setFilters(next); setPage(1); }} />
            <section>
              <div className="grid gap-4 xl:grid-cols-2">
                {leads.map((lead) => <LeadCard key={lead.id} lead={lead} />)}
              </div>
              {leads.length === 0 && <div className="rounded-lg border border-gray-800 bg-gray-900 p-8 text-center text-gray-400">No leads match these filters.</div>}
              <div className="mt-6 flex justify-center gap-2">
                <button className="rounded-md border border-gray-800 px-3 py-2 text-sm text-gray-300 disabled:opacity-40" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
                <span className="rounded-md bg-gray-900 px-3 py-2 text-sm text-gray-400">Page {page}</span>
                <button className="rounded-md border border-gray-800 px-3 py-2 text-sm text-gray-300 disabled:opacity-40" disabled={leads.length < 20} onClick={() => setPage((value) => value + 1)}>Next</button>
              </div>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
