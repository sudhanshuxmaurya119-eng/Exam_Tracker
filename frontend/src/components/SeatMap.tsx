import React from "react";
import { SuppliedSeat } from "../data/suppliedSeating";

export const SeatMap: React.FC<{ seat: SuppliedSeat }> = ({ seat }) => {
  if (!seat.layout || seat.row === null || seat.column === null) return null;
  const { rows, columns, positions } = seat.layout;
  const occupied = new Set(positions.map(([r, c]) => `${r}:${c}`));
  const width = 44 + columns * 48;
  const height = 54 + rows * 39;
  const columnLabel = (c: number) => seat.plan.universityBatch ? `${Math.ceil(c / 2)}${c % 2 ? "A" : "B"}` : String(c);
  return (
    <figure className="mt-4 rounded-xl border border-stone-700 bg-stone-900 p-3 sm:p-4" aria-label="Your seat location">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        <span>Seat map · {seat.room}</span><span className="text-xs text-rose-200">Pink = your seat</span>
      </figcaption>
      <p className="mt-2 text-xs text-stone-400">Top of seating plan · columns left to right</p>
      <svg role="img" aria-label={`Seat map for ${seat.room}: row ${seat.row}, column ${columnLabel(seat.column)} highlighted`}
        viewBox={`0 0 ${width} ${height}`} className="mt-3 block w-full" style={{ maxHeight: 480 }}>
        <text x="8" y="22" fill="#a8a29e" fontSize="10">Row</text>
        {Array.from({ length: columns }, (_, c) => <text key={c} x={66 + c * 48} y="22" textAnchor="middle" fill="#d6d3d1" fontSize="12">{columnLabel(c + 1)}</text>)}
        {Array.from({ length: rows }, (_, r) => <g key={r}>
          <text x="18" y={60 + r * 39} textAnchor="middle" fill="#d6d3d1" fontSize="12">{r + 1}</text>
          {Array.from({ length: columns }, (_, c) => {
            const selected = seat.row === r + 1 && seat.column === c + 1;
            const listed = occupied.has(`${r + 1}:${c + 1}`);
            return <g key={c} data-selected={selected ? "true" : undefined}>
              <title>{`Row ${r + 1}, Column ${columnLabel(c + 1)}${selected ? " — Your seat" : listed ? " — Listed seat" : " — Not listed in plan"}`}</title>
              <rect x={46 + c * 48} y={40 + r * 39} width="39" height="29" rx="7"
                fill={selected ? "#e11d48" : listed ? "#44403c" : "transparent"}
                stroke={selected ? "#fda4af" : listed ? "#78716c" : "#44403c"} strokeDasharray={listed ? undefined : "3 3"} strokeWidth={selected ? 2 : 1} />
              {selected && <text x={65.5 + c * 48} y={59 + r * 39} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">YOU</text>}
            </g>;
          })}
        </g>)}
      </svg>
      <p className="mt-2 text-xs leading-relaxed text-stone-400">Grey seats are listed in the plan. Dashed spaces have no listed seat. This diagram follows the source grid, excluding aisle gaps.</p>
    </figure>
  );
};
