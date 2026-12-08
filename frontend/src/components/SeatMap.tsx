import React, { useId } from "react";
import { SuppliedSeat } from "../data/suppliedSeating";

export const SeatMap: React.FC<{ seat: SuppliedSeat }> = ({ seat }) => {
  const id = useId().replace(/:/g, "");
  if (!seat.layout || seat.row === null || seat.column === null) return null;
  const { rows, columns, positions } = seat.layout;
  const depth = (rows - 1) * 11;
  const width = 90 + columns * 48 + depth;
  const height = 165 + rows * 37;
  const point = (r: number, c: number) => ({ x: 49 + (c - 1) * 48 + (rows - r) * 11, y: 138 + (r - 1) * 37 });
  const columnLabel = (c: number) => seat.plan.universityBatch ? `${Math.ceil(c / 2)}${c % 2 ? "A" : "B"}` : String(c);
  const selected = point(seat.row, seat.column);
  return (
    <figure className="mt-4 overflow-hidden rounded-2xl bg-[#f5f3ef] text-stone-900" aria-label="Your seat location">
      <figcaption className="flex items-center justify-between gap-2 px-4 pt-4 text-sm font-bold">
        <span>Your seat</span><span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs text-rose-700">{seat.room}</span>
      </figcaption>
      <svg role="img" aria-label={`Seat map for ${seat.room}: row ${seat.row}, column ${columnLabel(seat.column)} highlighted`}
        viewBox={`0 0 ${width} ${height}`} className="block w-full" style={{ maxHeight: 490 }}>
        <defs>
          <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fafaf9"/><stop offset="1" stopColor="#e7e5e4"/></linearGradient>
          <linearGradient id={`${id}-chair`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#cbd5e1"/></linearGradient>
          <linearGradient id={`${id}-selected`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fb7185"/><stop offset="1" stopColor="#e11d48"/></linearGradient>
        </defs>
        <path d={`M${36 + depth} 106 H${width - 22} L${width - 22 - depth} ${height - 36} H25 Z`} fill="#d6d3d1" transform="translate(0 7)"/>
        <path d={`M${36 + depth} 106 H${width - 22} L${width - 22 - depth} ${height - 36} H25 Z`} fill={`url(#${id}-floor)`} stroke="#d6d3d1"/>
        <path d={`M${36 + depth} 106 V15 H${width - 22} V106 Z`} fill="#e8e3d9" stroke="#d6d3d1"/>
        <path d={`M${36 + depth} 106 H${width - 22}`} stroke="#b8b0a3" strokeWidth="3"/>
        <g role="img" aria-label="Smart board at the front of the classroom" transform={`translate(${36 + depth + (width - 58 - depth) / 2 - 58} 25)`}>
          <rect x="3" y="4" width="116" height="57" rx="3" fill="#292524" opacity=".12"/>
          <rect width="116" height="57" rx="3" fill="#292524"/>
          <rect x="4" y="4" width="108" height="48" rx="1" fill="#17333c"/>
          <path d="M4 4 H112 L4 52 Z" fill="#255463" opacity=".55"/>
          <text x="58" y="31" textAnchor="middle" fill="#e0f2f1" fontSize="9" fontWeight="700" letterSpacing="1">SMART BOARD</text>
          <circle cx="58" cy="54" r="1" fill="#a8a29e"/>
          <path d="M17 61 H99" stroke="#a8a29e" strokeWidth="2" strokeLinecap="round"/>
        </g>
        {Array.from({ length: columns }, (_, c) => <text key={c} x={point(1, c + 1).x + 14} y="103" textAnchor="middle" fill="#78716c" fontSize="11" fontWeight="600">{columnLabel(c + 1)}</text>)}
        {Array.from({ length: rows }, (_, r) => <text key={r} x={point(r + 1, 1).x - 24} y={point(r + 1, 1).y + 5} textAnchor="middle" fill="#78716c" fontSize="11" fontWeight="600">{r + 1}</text>)}
        {positions.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([r, c]) => {
          const { x, y } = point(r, c);
          const active = r === seat.row && c === seat.column;
          return <g key={`${r}-${c}`} data-seat="true" data-selected={active ? "true" : undefined} transform={`translate(${x} ${y})`}>
            <title>{`Row ${r}, Column ${columnLabel(c)}${active ? " — Your seat" : ""}`}</title>
            <ellipse cx="17" cy="23" rx={active ? 24 : 22} ry="7" fill={active ? "#fb7185" : "#292524"} opacity={active ? .28 : .1}/>
            <path d="M1 -14 V20 H31 V-12 M8 -8 V26 H38 V-4 M1 20 L8 26 M31 20 L38 26" fill="none" stroke={active ? "#e8c8cb" : "#d4cfbd"} strokeWidth="3" strokeLinejoin="round"/>
            <path d="M2 -13 H30 V-2 H2 Z" fill={active ? "#fda4af" : "#ece9dc"} stroke={active ? "#fb7185" : "#c9c4b3"}/>
            <path d="M30 -13 L38 -7 V4 L30 -2 Z" fill={active ? "#e8879b" : "#d6d0c0"}/>
            <path d="M-2 -21 H30 L40 -14 H8 Z" fill={active ? "#fb7185" : "#57534e"} stroke={active ? "#e11d48" : "#292524"} strokeWidth=".8"/>
            <path d="M8 -14 H40 V-11 H8 Z" fill={active ? "#be123c" : "#292524"}/>
            <path d="M7 6 H31 L40 12 H15 Z" fill={active ? "#e11d48" : "#44403c"} stroke={active ? "#9f1239" : "#292524"}/>
            <path d="M15 12 H40 V15 H15 Z" fill={active ? "#9f1239" : "#292524"}/>
            <path d="M8 5 V-1 M32 9 V3" stroke="#d4cfbd" strokeWidth="2"/>
            <path d="M7 -1 H31 V6 H7 Z" fill={active ? "#fb7185" : "#57534e"} stroke={active ? "#be123c" : "#292524"}/>
            {active && <text x="17" y="-15" textAnchor="middle" fill="white" fontSize="6.5" fontWeight="800">YOU</text>}

          </g>;
        })}
        <path d={`M${selected.x + 14} ${selected.y + 32} l-4 7 h8 Z`} fill="#e11d48"/>
      </svg>
    </figure>
  );
};
