import React, { useId } from "react";
import { SuppliedSeat } from "../data/suppliedSeating";

export const SeatMap: React.FC<{ seat: SuppliedSeat }> = ({ seat }) => {
  const id = useId().replace(/:/g, "");
  if (!seat.layout || seat.row === null || seat.column === null) return null;
  const { rows, columns, positions } = seat.layout;
  const depth = (rows - 1) * 14;
  const width = 110 + columns * 74 + depth;
  const height = 160 + rows * 78;
  const point = (r: number, c: number) => ({ x: 58 + (c - 1) * 74 + (rows - r) * 14, y: 160 + (r - 1) * 78 });
  const columnLabel = (c: number) => seat.plan.universityBatch ? `${Math.ceil(c / 2)}${c % 2 ? "A" : "B"}` : String(c);
  const selected = point(seat.row, seat.column);
  return (
    <figure className="mt-4 overflow-hidden rounded-2xl bg-[#f5f3ef] text-stone-900" aria-label="Your seat location">
      <figcaption className="flex items-center justify-between gap-2 px-4 pt-4 text-sm font-bold">
        <span>Your seat</span><span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs text-rose-700">{seat.room}</span>
      </figcaption>
      <svg role="img" aria-label={`Seat map for ${seat.room}: row ${seat.row}, column ${columnLabel(seat.column)} highlighted`}
        viewBox={`0 0 ${width} ${height}`} className="block w-full" style={{ maxHeight: 760 }}>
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
        {Array.from({ length: columns }, (_, c) => <text key={c} x={point(1, c + 1).x + 22} y="103" textAnchor="middle" fill="#78716c" fontSize="11" fontWeight="600">{columnLabel(c + 1)}</text>)}
        {Array.from({ length: rows }, (_, r) => <text key={r} x={point(r + 1, 1).x - 24} y={point(r + 1, 1).y + 5} textAnchor="middle" fill="#78716c" fontSize="11" fontWeight="600">{r + 1}</text>)}
        {positions.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([r, c]) => {
          const { x, y } = point(r, c);
          const active = r === seat.row && c === seat.column;
          return <g key={`${r}-${c}`} data-seat="true" data-selected={active ? "true" : undefined} transform={`translate(${x} ${y})`}>
            <title>{`Row ${r}, Column ${columnLabel(c)}${active ? " — Your seat" : ""}`}</title>
            <g data-furniture="true">
              <ellipse cx="22" cy="7" rx="26" ry="7" fill="#292524" opacity=".09"/>
              <ellipse cx="29" cy="14" rx="20" ry="6" fill={active ? "#e11d48" : "#292524"} opacity={active ? .16 : .09}/>
              <ClassroomFurniture selected={active} />
            </g>
            {active && <g aria-hidden="true">
              <path d="M23 -35 V-29" stroke="#e11d48" strokeWidth="1.5"/>
              <rect x="6" y="-51" width="34" height="16" rx="8" fill="#e11d48"/>
              <text x="23" y="-40" textAnchor="middle" fill="white" fontSize="8" fontWeight="800">YOU</text>
            </g>}

          </g>;
        })}
        <path d={`M${selected.x + 23} ${selected.y + 28} l-4 7 h8 Z`} fill="#e11d48"/>
      </svg>
    </figure>
  );
};

// One oblique projection is shared by every face and every piece of furniture.
// z is depth along the floor; elevation rises vertically in the drawing.
type Faces = { top: string; front: string; side: string };
const project = (x: number, z: number, elevation: number) => `${x + z * .42},${z * .26 - elevation}`;
const Cuboid: React.FC<{ x: number; z: number; width: number; depth: number; base: number; height: number; faces: Faces }> = ({ x, z, width, depth, base, height, faces }) => {
  const top = base + height;
  const a = project(x, z, top), b = project(x + width, z, top);
  const c = project(x + width, z + depth, top), d = project(x, z + depth, top);
  const lowerC = project(x + width, z + depth, base), lowerD = project(x, z + depth, base);
  return <g strokeLinejoin="round" strokeWidth=".55" stroke="#1c19171c">
    <polygon points={`${b} ${c} ${lowerC} ${project(x + width, z, base)}`} fill={faces.side}/>
    <polygon points={`${d} ${c} ${lowerC} ${lowerD}`} fill={faces.front}/>
    <polygon points={`${a} ${b} ${c} ${d}`} fill={faces.top}/>
  </g>;
};

const ClassroomFurniture: React.FC<{ selected: boolean }> = ({ selected }) => {
  const frame = { top: "#eceef0", front: "#b4bac1", side: "#969da6" };
  const surface = selected ? { top: "#fb7185", front: "#e11d48", side: "#be123c" }
    : { top: "#3f444b", front: "#6b7280", side: "#9299a3" };
  return <>
    {/* Four desk legs, a thick rectangular tabletop and a front modesty panel. */}
    {[{ x: 2, z: 2 }, { x: 29, z: 2 }, { x: 2, z: 13 }, { x: 29, z: 13 }].map(p =>
      <Cuboid key={`desk-${p.x}-${p.z}`} {...p} width={3} depth={3} base={0} height={24} faces={frame}/>)}
    <Cuboid x={2} z={13} width={30} depth={2} base={12} height={10} faces={frame}/>
    <Cuboid x={0} z={0} width={35} depth={19} base={24} height={3.5} faces={surface}/>
    {/* A separate chair with four legs, a seat base and an upright backrest. */}
    {[{ x: 5, z: 32 }, { x: 24, z: 32 }, { x: 5, z: 44 }, { x: 24, z: 44 }].map(p =>
      <Cuboid key={`chair-${p.x}-${p.z}`} {...p} width={2.5} depth={2.5} base={0} height={11} faces={frame}/>)}
    <Cuboid x={4} z={31} width={24} depth={16} base={11} height={3} faces={surface}/>
    <Cuboid x={5} z={44} width={2.5} depth={2.5} base={13} height={14} faces={frame}/>
    <Cuboid x={24} z={44} width={2.5} depth={2.5} base={13} height={14} faces={frame}/>
    <Cuboid x={4} z={44} width={24} depth={3} base={17} height={12} faces={surface}/>
  </>;
};
