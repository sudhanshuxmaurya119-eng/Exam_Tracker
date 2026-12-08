import React from "react";
import { SuppliedSeat } from "../data/suppliedSeating";

export const SeatMap: React.FC<{ seat: SuppliedSeat }> = ({ seat }) => {
  if (!seat.layout || seat.row === null || seat.column === null) return null;
  const { rows, columns, positions } = seat.layout;
  const width = 76 + columns * 56;
  const height = 112 + rows * 62;
  const point = (r: number, c: number) => ({ x: 48 + (c - 1) * 56, y: 106 + (r - 1) * 62 });
  const columnLabel = (c: number) => seat.plan.universityBatch ? `${Math.ceil(c / 2)}${c % 2 ? "A" : "B"}` : String(c);
  return (
    <figure className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-[#f8fafc] text-slate-900" aria-label="Your seat location">
      <figcaption className="flex items-center justify-between gap-2 px-4 pt-4 text-sm font-bold">
        <span>Your seat</span><span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs text-rose-700">{seat.room}</span>
      </figcaption>
      <svg role="img" aria-label={`Seat map for ${seat.room}: row ${seat.row}, column ${columnLabel(seat.column)} highlighted`}
        viewBox={`0 0 ${width} ${height}`} className="block w-full" style={{ maxHeight: 720 }}>
        <rect x="32" y="72" width={width - 48} height={height - 88} rx="14" fill="#ffffff" stroke="#e2e8f0"/>
        <g role="img" aria-label="Smart board at the front of the classroom" transform={`translate(${width / 2 - 65} 21)`}>
          <rect width="130" height="31" rx="7" fill="#164e63"/>
          <text x="65" y="20" textAnchor="middle" fill="#ecfeff" fontSize="10" fontWeight="700" letterSpacing=".6">SMART BOARD</text>
          <path d="M19 37 H111" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round"/>
        </g>
        {Array.from({ length: columns }, (_, c) => <text key={c} x={point(1, c + 1).x + 19} y="87" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="600">{columnLabel(c + 1)}</text>)}
        {Array.from({ length: rows }, (_, r) => <text key={r} x="18" y={point(r + 1, 1).y + 22} textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="600">{r + 1}</text>)}
        {positions.map(([r, c]) => {
          const { x, y } = point(r, c);
          const active = r === seat.row && c === seat.column;
          return <g key={`${r}-${c}`} data-seat="true" data-selected={active ? "true" : undefined} transform={`translate(${x} ${y})`}>
            <title>{`Row ${r}, Column ${columnLabel(c)}${active ? " — Your seat" : ""}`}</title>
            <g data-furniture="true">
              <rect width="38" height="23" rx="5" fill={active ? "#e11d48" : "#ccfbf1"} stroke={active ? "#be123c" : "#0f766e"} strokeWidth="1.5"/>
              <rect x="8" y="29" width="22" height="10" rx="4" fill={active ? "#fb7185" : "#14b8a6"} stroke={active ? "#e11d48" : "#0f766e"}/>
              <path d="M5 7 H33" stroke={active ? "#fda4af" : "#99e5d8"} strokeWidth="1.5" strokeLinecap="round"/>
              {active && <path d="M14 14 l4 4 8 -8" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>}
            </g>
            {active && <g aria-hidden="true">
              <rect x="3" y="-19" width="32" height="14" rx="7" fill="#be123c"/>
              <text x="19" y="-9" textAnchor="middle" fill="white" fontSize="8" fontWeight="800">YOU</text>
            </g>}
          </g>;
        })}
      </svg>
    </figure>
  );
};
