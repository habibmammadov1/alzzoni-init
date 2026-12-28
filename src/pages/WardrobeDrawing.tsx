// Front view of a three-door wardrobe, 1800 × 2400 mm, drawn at 0.2 units per mm.
export function WardrobeDrawing() {
  return (
    <svg className="wardrobe" viewBox="0 0 460 590" aria-hidden="true">
      <g className="wd-inside">
        <path d="M84 96H200M84 270H200M84 330H200M84 390H200M84 450H200" />
        <path d="M84 116H200" className="wd-rail" />
        <path d="M112 116v10l-14 14h28l-14-14M142 116v10l-14 14h28l-14-14M172 116v10l-14 14h28l-14-14" />
        <path d="M130 360h24M130 420h24M130 475h24" className="wd-handle" />
      </g>
      <g className="wd-doors">
        <g>
          <rect x="202" y="26" width="116" height="472" />
          <path d="M226 26v472M241 26c0 150 9 170 9 236s-9 90-9 236M268 26v472M296 26c0 120-7 170-7 250s7 120 7 222" className="wd-grain" />
          <path d="M308 236v56" className="wd-handle" />
        </g>
        <g>
          <rect x="322" y="26" width="116" height="472" />
          <path d="M345 26c0 140 8 180 8 250s-8 100-8 222M374 26v472M398 26c0 110-8 160-8 240s8 130 8 232M420 26v472" className="wd-grain" />
          <path d="M332 236v56" className="wd-handle" />
        </g>
      </g>
      <g className="wd-frame">
        <rect x="80" y="22" width="362" height="480" pathLength="1" />
        <path d="M200 22V502M320 22V502M88 502V522H434V502" pathLength="1" />
      </g>
      <g className="wd-dims">
        <path d="M44 22V522M36 22H72M36 522H80" />
        <path d="M80 546H442M80 530V554M200 530V554M320 530V554M442 530V554" />
        <text x="34" y="272" transform="rotate(-90 34 272)">2400</text>
        <text x="140" y="570">600</text>
        <text x="260" y="570">600</text>
        <text x="381" y="570">600</text>
      </g>
    </svg>
  )
}
