"use client";

import { useState } from "react";

export type Filters = {
  platforms: string[];
  minScore: number;
  intentTypes: string[];
  dateRange: string;
};

const platforms = ["reddit", "twitter", "hackernews", "indiehackers"];
const intents = ["explicit", "implicit", "complaint", "research", "recommendation_request"];

export default function FilterPanel({ onApply }: { onApply: (filters: Filters) => void }) {
  const [filters, setFilters] = useState<Filters>({ platforms: [], minScore: 0, intentTypes: [], dateRange: "all" });

  function toggle(list: "platforms" | "intentTypes", value: string) {
    setFilters((current) => ({
      ...current,
      [list]: current[list].includes(value) ? current[list].filter((item) => item !== value) : [...current[list], value]
    }));
  }

  function reset() {
    const fresh = { platforms: [], minScore: 0, intentTypes: [], dateRange: "all" };
    setFilters(fresh);
    onApply(fresh);
  }

  return (
    <aside className="rounded-lg border border-gray-800 bg-gray-900 p-4">
      <h2 className="mb-4 font-semibold">Filters</h2>
      <div className="mb-5">
        <p className="mb-2 text-sm text-gray-400">Platforms</p>
        <div className="space-y-2">
          {platforms.map((platform) => (
            <label key={platform} className="flex items-center gap-2 text-sm capitalize text-gray-300">
              <input type="checkbox" checked={filters.platforms.includes(platform)} onChange={() => toggle("platforms", platform)} />
              {platform}
            </label>
          ))}
        </div>
      </div>
      <div className="mb-5">
        <div className="mb-2 flex justify-between text-sm text-gray-400">
          <span>Minimum score</span>
          <span>{filters.minScore}</span>
        </div>
        <input className="w-full accent-emerald-400" type="range" min={0} max={100} value={filters.minScore} onChange={(e) => setFilters({ ...filters, minScore: Number(e.target.value) })} />
      </div>
      <div className="mb-5">
        <p className="mb-2 text-sm text-gray-400">Intent type</p>
        <div className="space-y-2">
          {intents.map((intent) => (
            <label key={intent} className="flex items-center gap-2 text-sm text-gray-300">
              <input type="checkbox" checked={filters.intentTypes.includes(intent)} onChange={() => toggle("intentTypes", intent)} />
              {intent.replace("_", " ")}
            </label>
          ))}
        </div>
      </div>
      <div className="mb-5">
        <p className="mb-2 text-sm text-gray-400">Date range</p>
        <select className="focus-ring w-full rounded-md border border-gray-800 bg-gray-950 px-3 py-2 text-sm" value={filters.dateRange} onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}>
          <option value="24h">Last 24h</option>
          <option value="week">Last week</option>
          <option value="month">Last month</option>
          <option value="all">All time</option>
        </select>
      </div>
      <button className="focus-ring w-full rounded-md bg-emerald-400 px-4 py-2 font-medium text-gray-950" onClick={() => onApply(filters)}>
        Apply Filters
      </button>
      <button className="mt-3 w-full text-sm text-gray-500 hover:text-gray-300" onClick={reset}>
        Reset Filters
      </button>
    </aside>
  );
}
