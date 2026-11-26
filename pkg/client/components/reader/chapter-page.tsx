export function DemoMangaPage({
  page,
  title,
  chapter,
}: {
  page: number
  title: string
  chapter: string
}) {
  return (
    <svg
      role="img"
      aria-label={`${title}, chương ${chapter}, trang ${page} (minh họa mẫu)`}
      viewBox="0 0 600 840"
      className="h-auto w-full rounded-md border bg-white text-black"
    >
      <rect width="600" height="840" fill="#fafaf9" />
      <text x="30" y="36" fontSize="15" fontFamily="sans-serif">
        CHƯƠNG {chapter} / TRANG {page}
      </text>
      <rect
        x="25"
        y="55"
        width="550"
        height="280"
        fill={page % 2 ? "#d6d3d1" : "#e7e5e4"}
        stroke="#292524"
        strokeWidth="3"
      />
      <circle cx={page % 2 ? 450 : 150} cy="135" r="48" fill="#fafaf9" />
      <path d="m25 300 170-160 150 150 100-100 130 130v15H25Z" fill="#78716c" />
      <path d="M180 335 290 210 370 335Z" fill="#44403c" />
      <rect
        x="25"
        y="350"
        width="260"
        height="280"
        fill="#f5f5f4"
        stroke="#292524"
        strokeWidth="3"
      />
      <rect
        x="300"
        y="350"
        width="275"
        height="280"
        fill="#a8a29e"
        stroke="#292524"
        strokeWidth="3"
      />
      <ellipse
        cx="155"
        cy="410"
        rx="90"
        ry="35"
        fill="white"
        stroke="#292524"
      />
      <text x="155" y="415" fontSize="16" textAnchor="middle">
        Let&apos;s keep going.
      </text>
      <circle
        cx="150"
        cy="525"
        r="35"
        fill="#d6d3d1"
        stroke="#292524"
        strokeWidth="3"
      />
      <path d="m98 630 15-60h73l25 60Z" fill="#57534e" />
      <path d="m120 510 18-35 36 5 13 38-30-20Z" fill="#292524" />
      <path d="m325 580 80-130 95 60 65-35v155H325Z" fill="#57534e" />
      <ellipse cx="438" cy="415" rx="85" ry="30" fill="white" />
      <text x="438" y="420" fontSize="16" textAnchor="middle">
        A new chapter.
      </text>
      <rect
        x="25"
        y="645"
        width="550"
        height="155"
        fill="#44403c"
        stroke="#292524"
        strokeWidth="3"
      />
      <path
        d="M25 790 160 690 290 780 460 670 575 790"
        fill="none"
        stroke="#d6d3d1"
        strokeWidth="3"
      />
      <text x="300" y="828" fontSize="13" textAnchor="middle">
        GORTH READER · DEMO {page}
      </text>
    </svg>
  )
}
