"use client";

import { Loader2, MessageCircle, Newspaper, Rocket, BadgeCheck } from "lucide-react";

const fallbackQueries = [
  "looking for help",
  "need someone to build",
  "recommend a reliable expert",
  "how much should this cost",
  "urgent help with project",
  "best way to fix this",
  "anyone know a good option"
];

export default function QueryExpansionPreview({ query, platforms }: { query: string; platforms: string[] }) {
  const chips = fallbackQueries.map((item) => `${item}: ${query}`).slice(0, 7);
  const icons = { reddit: MessageCircle, twitter: BadgeCheck, hackernews: Newspaper, indiehackers: Rocket } as const;

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900/70 p-4">
      <p className="mb-3 text-sm font-medium text-gray-300">AI is searching for variations of your query...</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {chips.map((chip, index) => (
          <span
            key={chip}
            className="animate-pulse rounded-md bg-gray-800 px-2.5 py-1 text-xs text-gray-300"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {chip}
          </span>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-4">
        {platforms.map((platform) => {
          const Icon = icons[platform as keyof typeof icons] || MessageCircle;
          return (
            <div key={platform} className="flex items-center justify-between rounded-md bg-gray-950 px-3 py-2 text-sm capitalize text-gray-300">
              <span className="inline-flex items-center gap-2">
                <Icon size={15} />
                {platform}
              </span>
              <Loader2 size={15} className="animate-spin text-emerald-400" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
