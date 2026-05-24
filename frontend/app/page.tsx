"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, emitToast } from "./components/api";
import PlatformToggle from "./components/PlatformToggle";
import QueryExpansionPreview from "./components/QueryExpansionPreview";
import SearchBar from "./components/SearchBar";

const examples = [
  "find people who need a website built",
  "find buyers for Apple Music account",
  "find clients who need logo design"
];

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [platforms, setPlatforms] = useState(["reddit", "twitter", "hackernews", "indiehackers"]);
  const [loading, setLoading] = useState(false);

  async function search() {
    if (query.trim().length < 3) return;
    setLoading(true);
    try {
      const { data } = await api.post("/api/search", { query, platforms });
      router.push(`/results/${data.search_id}`);
    } catch (error) {
      emitToast("Search could not be started. Check backend and env keys.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] px-4">
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl flex-col items-center justify-center py-16 text-center">
        <div className="mb-10">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.22em] text-emerald-300">LeadRadar</p>
          <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-6xl">
            Find your next client on the internet
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-gray-400">
            AI searches Reddit, Twitter, HackerNews and more to surface people who need exactly what you offer, instantly.
          </p>
        </div>
        <div className="w-full max-w-3xl">
          <SearchBar value={query} onChange={setQuery} onSearch={search} loading={loading} />
          <div className="mt-5">
            <PlatformToggle selected={platforms} onChange={setPlatforms} />
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {examples.map((example) => (
              <button
                key={example}
                className="focus-ring rounded-md border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-gray-300 hover:border-gray-700"
                onClick={() => setQuery(example)}
              >
                {example}
              </button>
            ))}
          </div>
          {loading && (
            <div className="mt-6 text-left">
              <QueryExpansionPreview query={query} platforms={platforms} />
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
