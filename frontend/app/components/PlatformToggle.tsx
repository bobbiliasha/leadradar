"use client";

import { BadgeCheck, MessageCircle, Newspaper, Rocket } from "lucide-react";

const PLATFORMS = [
  { id: "reddit", label: "Reddit", color: "text-red-400", Icon: MessageCircle },
  { id: "twitter", label: "Twitter/X", color: "text-gray-50", Icon: BadgeCheck },
  { id: "hackernews", label: "HackerNews", color: "text-orange-400", Icon: Newspaper },
  { id: "indiehackers", label: "IndieHackers", color: "text-blue-400", Icon: Rocket }
];

type Props = {
  selected: string[];
  onChange: (platforms: string[]) => void;
};

export default function PlatformToggle({ selected, onChange }: Props) {
  function toggle(id: string) {
    const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
    onChange(next.length ? next : selected);
  }

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {PLATFORMS.map(({ id, label, color, Icon }) => {
        const active = selected.includes(id);
        return (
          <button
            key={id}
            className={`focus-ring inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition ${
              active ? "border-emerald-400/60 bg-emerald-400/10 text-gray-100" : "border-gray-800 bg-gray-900 text-gray-500"
            }`}
            onClick={() => toggle(id)}
          >
            <Icon size={16} className={active ? color : "text-gray-600"} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
