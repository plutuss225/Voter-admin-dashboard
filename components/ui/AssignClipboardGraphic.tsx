export function AssignClipboardGraphic() {
  return (
    <svg
      viewBox="0 0 180 140"
      className="hidden h-28 w-36 shrink-0 select-none xl:block"
      fill="none"
      aria-hidden="true"
    >
      {/* Soft warm background blobs */}
      <circle cx="96" cy="70" r="54" fill="#FDF0E4" />
      <circle cx="52" cy="84" r="24" fill="#FCE5D2" />
      <circle cx="142" cy="48" r="18" fill="#FCE5D2" />

      {/* Clipboard body */}
      <rect
        x="52"
        y="22"
        width="74"
        height="94"
        rx="10"
        fill="#FFFFFF"
        stroke="#EC6608"
        strokeWidth="3.5"
      />
      {/* Clipboard clip */}
      <rect x="74" y="14" width="30" height="14" rx="5" fill="#EC6608" />
      <circle cx="89" cy="21" r="2.5" fill="#FFFFFF" />

      {/* Checkmarks & lines */}
      <path
        d="M66 47L70 51L77 43"
        stroke="#EC6608"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="84"
        y1="47"
        x2="112"
        y2="47"
        stroke="#F2B88C"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      <path
        d="M66 67L70 71L77 63"
        stroke="#EC6608"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="84"
        y1="67"
        x2="112"
        y2="67"
        stroke="#F2B88C"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      <path
        d="M66 87L70 91L77 83"
        stroke="#EC6608"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="84"
        y1="87"
        x2="106"
        y2="87"
        stroke="#F2B88C"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Location Pin */}
      <path
        d="M132 62C122.06 62 114 70.06 114 80C114 93.5 132 112 132 112C132 112 150 93.5 150 80C150 70.06 141.94 62 132 62Z"
        fill="#EC6608"
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <circle cx="132" cy="80" r="6.5" fill="#FFFFFF" />
    </svg>
  );
}
