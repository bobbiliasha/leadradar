"use client";

import { CheckCircle2, Loader2 } from "lucide-react";

export default function ProgressBar({ progress, status, platform_statuses }: { progress: number; status: string; platform_statuses?: Record<string, boolean> }) {
  const text = progress < 10 ? "Expanding query..." : progress < 60 ? "Searching platforms..." : progress < 90 ? "Scoring leads..." : status === "done" ? "Complete" : "Preparing results...";
  const platforms = ["reddit", "twitter", "hackernews", "indiehackers"];

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900 p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-medium text-gray-200">{text}</span>
        <span className="text-sm text-emerald-300">{progress}%</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-gray-800">
        <div className="h-full rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-4">
        {platforms.map((platform) => {
          const done = platform_statuses?.[platform] || progress >= 60;
          return (
            <div key={platform} className="flex items-center justify-between rounded-md bg-gray-950 px-3 py-2 text-sm capitalize text-gray-300">
              {platform}
              {done ? <CheckCircle2 size={16} className="text-emerald-400" /> : <Loader2 size={16} className="animate-spin text-gray-500" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
