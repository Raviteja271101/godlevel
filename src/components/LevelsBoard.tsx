"use client";

import { useState } from "react";
import CropMarks from "./CropMarks";
import type { Level } from "@/data/levels";

export type BoardMember = {
  name: string;
  city: string;
  points: number;
  levelId: number;
  /** Place on the whole board, by points. */
  rank: number;
};

/**
 * Who is at which level. The filter is the contact form's choice pattern —
 * bracketed tags, the chosen one framed in crop marks — and each member is a
 * card whose marks appear on hover, as the event cards' do.
 */
export default function LevelsBoard({ levels, members }: { levels: Level[]; members: BoardMember[] }) {
  const [filter, setFilter] = useState<number | "all">("all");

  const count = (id: number) => members.filter((m) => m.levelId === id).length;
  const shown = filter === "all" ? members : members.filter((m) => m.levelId === filter);
  const labelOf = (id: number) => levels.find((l) => l.id === id)?.label ?? "";

  const options: { key: number | "all"; label: string; n: number }[] = [
    { key: "all", label: "All", n: members.length },
    ...levels.map((l) => ({ key: l.id, label: l.label, n: count(l.id) })),
  ];

  return (
    <div>
      <div role="radiogroup" aria-label="Filter by level" className="flex flex-wrap gap-x-2 gap-y-3">
        {options.map((o) => {
          const on = filter === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setFilter(o.key)}
              className={`relative px-2 py-2 transition-opacity duration-300 ${
                on ? "opacity-100" : "opacity-50 hover:opacity-100"
              }`}
            >
              {on && <CropMarks className="m-px" />}[ {o.label} <span className="tabular-nums opacity-50">{o.n}</span> ]
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <p className="mt-10 opacity-50">No one is at this level yet.</p>
      ) : (
        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-[1.39vw] lg:gap-y-[1.39vw]">
          {shown.map((m) => (
            <li key={`${m.rank}-${m.name}`} className="group relative flex min-h-[220px] flex-col justify-between bg-[#f2f2f2] p-5">
              <CropMarks className="event-card-marks m-[3px]" />

              <div className="flex items-start justify-between">
                <span className="rounded-[2px] bg-[#333] p-[8px] text-white">
                  <span className="eyebrow">{labelOf(m.levelId)}</span>
                </span>
                <span className="tabular-nums opacity-50">#{m.rank}</span>
              </div>

              <div className="mt-10">
                <p className="display text-[28px]">{m.name}</p>
                <p className="mt-2 opacity-60">{m.city}</p>
              </div>

              <div className="hairline mt-6 flex justify-between pt-3">
                <span className="opacity-50">Points</span>
                <span className="tabular-nums">{m.points.toLocaleString("en-IN")}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
