"use client";

import { KeyboardEvent } from "react";
import { Search } from "lucide-react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  loading?: boolean;
};

export default function SearchBar({ value, onChange, onSearch, loading = false }: Props) {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") onSearch();
  }

  return (
    <div className="flex w-full flex-col gap-3 rounded-lg border border-gray-800 bg-gray-900/80 p-3 shadow-glow sm:flex-row">
      <input
        className="focus-ring min-h-14 flex-1 rounded-md border border-gray-800 bg-gray-950 px-4 text-base text-gray-100 placeholder:text-gray-500"
        placeholder="What are you selling or offering?"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <button
        className="focus-ring inline-flex min-h-14 items-center justify-center gap-2 rounded-md bg-emerald-400 px-6 font-semibold text-gray-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
        onClick={onSearch}
        disabled={loading || value.trim().length < 3}
      >
        <Search size={20} />
        {loading ? "Searching..." : "Search"}
      </button>
    </div>
  );
}
