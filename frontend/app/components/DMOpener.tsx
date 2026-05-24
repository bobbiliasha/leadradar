"use client";

import { Copy } from "lucide-react";
import { useState } from "react";

export default function DMOpener({ dm_opener, platform }: { dm_opener?: string; platform: string }) {
  const [copied, setCopied] = useState(false);
  const label = platform === "twitter" ? "Twitter DM" : platform === "reddit" ? "Reddit DM" : `${platform} message`;
  const text = dm_opener || "No opener generated for this lead yet.";

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-md border border-gray-800 bg-gray-950 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</span>
        <button className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-gray-300 hover:bg-gray-800" onClick={copy}>
          <Copy size={13} />
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <p className="text-sm leading-6 text-gray-300">{text}</p>
    </div>
  );
}
