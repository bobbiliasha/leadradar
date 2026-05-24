"use client";

import { ExternalLink, Save, Send, XCircle } from "lucide-react";
import { useState } from "react";
import { authHeaders, api, emitToast, Lead, supabaseClient } from "./api";
import DMOpener from "./DMOpener";
import IntentBadge from "./IntentBadge";

function timeAgo(value?: string) {
  if (!value) return "recently";
  const diff = Date.now() - new Date(value).getTime();
  const hours = Math.max(1, Math.round(diff / 36e5));
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

const platformStyle: Record<string, string> = {
  reddit: "bg-red-500/15 text-red-300 border-red-400/30",
  twitter: "bg-gray-100 text-gray-950 border-gray-100",
  hackernews: "bg-orange-500/15 text-orange-300 border-orange-400/30",
  indiehackers: "bg-blue-500/15 text-blue-300 border-blue-400/30"
};

export default function LeadCard({ lead }: { lead: Lead }) {
  const [expanded, setExpanded] = useState(false);
  const content = lead.post_content || lead.post_title || "";
  const short = content.length > 200 && !expanded ? `${content.slice(0, 200)}...` : content;

  async function save(status: string) {
    const { data } = await supabaseClient.auth.getSession();
    if (!data.session) {
      emitToast("Please login to save leads.");
      window.location.href = "/login";
      return;
    }
    await api.post("/api/saved", { lead_id: lead.id, status }, { headers: await authHeaders() });
    emitToast(status === "ignored" ? "Lead ignored." : "Lead saved.");
  }

  return (
    <article className="rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`rounded-md border px-2 py-1 text-xs font-semibold capitalize ${platformStyle[lead.platform] || platformStyle.reddit}`}>
            {lead.platform}
          </span>
          <span className="text-xs text-gray-500">{lead.subreddit || "source"} · {timeAgo(lead.posted_at)}</span>
        </div>
        {lead.post_url && (
          <a href={lead.post_url} target="_blank" className="inline-flex items-center gap-1 text-xs text-emerald-300 hover:text-emerald-200" rel="noreferrer">
            View Post <ExternalLink size={13} />
          </a>
        )}
      </div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="font-medium text-gray-100">@{lead.username || "unknown"}</p>
        <div className="text-right text-sm font-semibold text-emerald-300">{lead.overall_score}%</div>
      </div>
      {lead.post_title && <h3 className="mb-2 text-base font-semibold leading-6 text-gray-100">{lead.post_title}</h3>}
      <p className="mb-3 text-sm leading-6 text-gray-300" onClick={() => setExpanded(!expanded)}>
        {short}
      </p>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <IntentBadge intent_type={lead.intent_type} />
        <span className="rounded-md bg-gray-800 px-2 py-1 text-xs text-gray-300">Urgency {lead.urgency_score}</span>
        <span className="rounded-md bg-gray-800 px-2 py-1 text-xs text-gray-300">Budget {lead.budget_signal_score}</span>
      </div>
      <p className="mb-3 rounded-md bg-gray-950 px-3 py-2 text-sm text-gray-300">{lead.one_line_summary || "Likely fit for your offer."}</p>
      <DMOpener dm_opener={lead.dm_opener} platform={lead.platform} />
      <div className="mt-4 grid grid-cols-3 gap-2">
        <button className="focus-ring inline-flex items-center justify-center gap-1 rounded-md bg-emerald-400 px-3 py-2 text-sm font-medium text-gray-950" onClick={() => save("new")}>
          <Save size={15} /> Save
        </button>
        <button className="focus-ring inline-flex items-center justify-center gap-1 rounded-md border border-gray-700 px-3 py-2 text-sm text-gray-300" onClick={() => save("contacted")}>
          <Send size={15} /> Contacted
        </button>
        <button className="focus-ring inline-flex items-center justify-center gap-1 rounded-md border border-gray-700 px-3 py-2 text-sm text-gray-400" onClick={() => save("ignored")}>
          <XCircle size={15} /> Ignore
        </button>
      </div>
    </article>
  );
}
