import React from 'react';

const LINE = '#3A2A2A';

const Face: React.FC<{y: number; blink: boolean; gap?: number}> = ({y, blink, gap = 13}) => (
 <g>
  {[-gap, gap].map((x) =>
   blink ? (
    <path key={x} d={`M${60 + x - 5} ${y}h10`} stroke={LINE} strokeWidth={3.5} strokeLinecap="round" />
   ) : (
    <g key={x}>
     <circle cx={60 + x} cy={y} r={5} fill={LINE} />
     <circle cx={61.8 + x} cy={y - 1.8} r={1.7} fill="#fff" />
    </g>
   ),
  )}
  <path d={`M54 ${y + 7}q6 7 12 0`} fill="none" stroke={LINE} strokeWidth={3.2} strokeLinecap="round" />
  <ellipse cx={60 - gap - 9} cy={y + 8} rx={5} ry={3.2} fill="#FF7D8E" opacity={0.75} />
  <ellipse cx={60 + gap + 9} cy={y + 8} rx={5} ry={3.2} fill="#FF7D8E" opacity={0.75} />
 </g>
);

const petals = (count: number, distance: number, rx: number, ry: number, fill: string, cy: number, turn = 0) =>
 Array.from({length: count}, (_, i) => (
  <ellipse key={i} cx={60} cy={cy - distance} rx={rx} ry={ry} fill={fill} stroke={LINE} strokeWidth={2.5} transform={`rotate(${turn + (360 / count) * i} 60 ${cy})`} />
 ));

// 1월 눈사람 · 2월 하트 초콜릿 · 3월 새싹 · 4월 벚꽃 · 5월 카네이션. 발끝이 그림 아래쪽(y=120)에 닿습니다.
export const MonthCharacter: React.FC<{month: number; size: number; blink: boolean; wave: number}> = ({month, size, blink, wave}) => {
 const line = {stroke: LINE, strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round'} as const;
 return (
  <svg width={size} height={size} viewBox="0 0 120 120" style={{display: 'block', overflow: 'visible'}}>
   {month === 1 ? (
    <>
     <path d="M32 82L12 70" {...line} transform={`rotate(${wave * 14} 32 82)`} />
     <path d="M88 82l20-12" {...line} transform={`rotate(${wave * -14} 88 82)`} />
     <circle cx={60} cy={89} r={30} fill="#fff" {...line} />
     <circle cx={60} cy={45} r={25} fill="#fff" {...line} />
     <path d="M37 62q23 13 46 0v9q-23 12-46 0Z" fill="#F0453A" {...line} />
     <path d="M72 70l7 20 9-4-6-19Z" fill="#F0453A" {...line} />
     <path d="M38 23h44M44 22V3h32v19Z" fill="#2B4C9B" {...line} />
     <Face y={41} blink={blink} gap={11} />
     <circle cx={60} cy={88} r={3} fill={LINE} />
     <circle cx={60} cy={101} r={3} fill={LINE} />
    </>
   ) : null}
   {month === 2 ? (
    <>
     <path d="M48 104v14M72 104v14" {...line} strokeWidth={6} />
     <path d="M18 62L4 50" {...line} strokeWidth={5} transform={`rotate(${wave * 16} 18 62)`} />
     <path d="M102 62l14-12" {...line} strokeWidth={5} transform={`rotate(${wave * -16} 102 62)`} />
     <path d="M60 110C30 90 13 70 13 47a24 24 0 0 1 47-9 24 24 0 0 1 47 9c0 23-17 43-47 63Z" fill="#8A4B2F" {...line} />
     <path d="M16 40a23 23 0 0 1 44-2 23 23 0 0 1 44 2c1 9-7 13-12 7-5 9-14 8-17 1-5 9-15 9-19 1-5 8-14 7-17-1-6 8-22 5-23-8Z" fill="#FF9DBB" {...line} />
     <Face y={68} blink={blink} />
    </>
   ) : null}
   {month === 3 ? (
    <>
     <g transform={`rotate(${wave * 7} 60 58)`}>
      <path d="M60 60V32" {...line} stroke="#2E8B47" strokeWidth={6} />
      <path d="M60 34C42 38 26 28 22 8c20-3 36 6 38 26Z" fill="#7BD66A" {...line} />
      <path d="M60 34c18 4 34-6 38-26-20-3-36 6-38 26Z" fill="#5CC456" {...line} />
     </g>
     <path d="M26 78h68l-8 40H34Z" fill="#E58A4E" {...line} />
     <rect x={20} y={60} width={80} height={19} rx={6} fill="#F2A066" {...line} />
     <Face y={92} blink={blink} />
    </>
   ) : null}
   {month === 4 ? (
    <>
     <path d="M50 98v20M70 98v20" {...line} strokeWidth={6} />
     <g transform={`rotate(${wave * 6} 60 58)`}>
      {petals(5, 29, 21, 25, '#EF6A9C', 58)}
      <circle cx={60} cy={58} r={27} fill="#FFE3EC" {...line} />
     </g>
     <Face y={55} blink={blink} gap={11} />
    </>
   ) : null}
   {month === 5 ? (
    <>
     <path d="M60 70v48" {...line} stroke="#2E8B47" strokeWidth={7} />
     <path d="M60 108C44 108 34 100 30 86c16-1 27 6 30 22Z" fill="#5CC456" {...line} transform={`rotate(${wave * 8} 60 108)`} />
     <path d="M60 108c16 0 26-8 30-22-16-1-27 6-30 22Z" fill="#5CC456" {...line} transform={`rotate(${wave * -8} 60 108)`} />
     {petals(10, 30, 12, 13, '#E93B4E', 46)}
     {petals(8, 20, 12, 13, '#F55A6A', 46, 20)}
     <circle cx={60} cy={46} r={24} fill="#FFD9DC" {...line} />
     <Face y={43} blink={blink} gap={10} />
    </>
   ) : null}
  </svg>
 );
};
