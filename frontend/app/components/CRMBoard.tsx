"use client";

import { DndContext, DragEndEvent, PointerSensor, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useDraggable } from "@dnd-kit/core";
import { MessageSquare, Save, X } from "lucide-react";
import { useState } from "react";
import { api, authHeaders, emitToast } from "./api";

type SavedLead = {
  id: string;
  status: string;
  notes?: string;
  lead?: {
    username?: string;
    platform?: string;
    one_line_summary?: string;
    overall_score?: number;
    post_content?: string;
    dm_opener?: string;
    post_url?: string;
  };
};

type Grouped = Record<string, SavedLead[]>;

const columns = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["interested", "Interested"],
  ["negotiating", "Negotiating"],
  ["closed", "Closed"],
  ["ignored", "Ignored"]
];

function DroppableColumn({ id, title, leads, onOpen }: { id: string; title: string; leads: SavedLead[]; onOpen: (lead: SavedLead) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section ref={setNodeRef} className={`min-h-96 rounded-lg border p-3 ${isOver ? "border-emerald-400 bg-emerald-400/10" : "border-gray-800 bg-gray-900"}`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        <span className="rounded-md bg-gray-800 px-2 py-1 text-xs text-gray-300">{leads.length}</span>
      </div>
      <div className="space-y-3">
        {leads.map((lead) => <DraggableLead key={lead.id} saved={lead} onOpen={onOpen} />)}
      </div>
    </section>
  );
}

function DraggableLead({ saved, onOpen }: { saved: SavedLead; onOpen: (lead: SavedLead) => void }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: saved.id, data: saved });
  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className="cursor-grab rounded-md border border-gray-800 bg-gray-950 p-3 active:cursor-grabbing"
      {...listeners}
      {...attributes}
      onDoubleClick={() => onOpen(saved)}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm font-medium">@{saved.lead?.username || "unknown"}</span>
        <span className="rounded bg-gray-800 px-1.5 py-0.5 text-[11px] capitalize text-gray-300">{saved.lead?.platform}</span>
      </div>
      <p className="line-clamp-3 text-sm leading-5 text-gray-400">{saved.lead?.one_line_summary || "Saved lead"}</p>
      <div className="mt-2 text-xs text-emerald-300">{saved.lead?.overall_score || 0}% score</div>
    </article>
  );
}

export default function CRMBoard({ grouped }: { grouped: Grouped }) {
  const [board, setBoard] = useState<Grouped>(grouped);
  const [active, setActive] = useState<SavedLead | null>(null);
  const [notes, setNotes] = useState("");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  async function onDragEnd(event: DragEndEvent) {
    const saved = event.active.data.current as SavedLead | undefined;
    const status = String(event.over?.id || "");
    if (!saved || !status || saved.status === status) return;
    setBoard((current) => {
      const next = { ...current };
      for (const key of Object.keys(next)) next[key] = next[key].filter((item) => item.id !== saved.id);
      next[status] = [{ ...saved, status }, ...(next[status] || [])];
      return next;
    });
    await api.put(`/api/saved/${saved.id}`, { status, notes: saved.notes || "" }, { headers: await authHeaders() });
    emitToast("Lead status updated.");
  }

  function openLead(saved: SavedLead) {
    setActive(saved);
    setNotes(saved.notes || "");
  }

  async function saveNotes() {
    if (!active) return;
    await api.put(`/api/saved/${active.id}`, { status: active.status, notes }, { headers: await authHeaders() });
    setBoard((current) => {
      const next = { ...current };
      next[active.status] = next[active.status].map((item) => item.id === active.id ? { ...item, notes } : item);
      return next;
    });
    emitToast("Notes saved.");
    setActive(null);
  }

  return (
    <>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="grid gap-4 xl:grid-cols-6 md:grid-cols-3 sm:grid-cols-2">
          {columns.map(([id, title]) => <DroppableColumn key={id} id={id} title={title} leads={board[id] || []} onOpen={openLead} />)}
        </div>
      </DndContext>
      {active && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-gray-800 bg-gray-900 p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-semibold">@{active.lead?.username}</h3>
                <p className="text-sm capitalize text-gray-400">{active.lead?.platform} · {active.status}</p>
              </div>
              <button className="rounded-md p-2 hover:bg-gray-800" onClick={() => setActive(null)}><X size={18} /></button>
            </div>
            <p className="mb-4 rounded-md bg-gray-950 p-3 text-sm leading-6 text-gray-300">{active.lead?.post_content}</p>
            <div className="mb-4 rounded-md border border-gray-800 bg-gray-950 p-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300"><MessageSquare size={16} /> DM opener</div>
              <p className="text-sm leading-6 text-gray-400">{active.lead?.dm_opener}</p>
            </div>
            <label className="block text-sm text-gray-300">
              Notes
              <textarea className="focus-ring mt-2 min-h-28 w-full rounded-md border border-gray-800 bg-gray-950 p-3" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>
            <button className="focus-ring mt-4 inline-flex items-center gap-2 rounded-md bg-emerald-400 px-4 py-2 font-medium text-gray-950" onClick={saveNotes}>
              <Save size={16} /> Save notes
            </button>
          </div>
        </div>
      )}
    </>
  );
}
