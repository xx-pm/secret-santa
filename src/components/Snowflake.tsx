import type { JSX } from "react";

export function Snowflake({ className }: { className?: string }): JSX.Element {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <g>
        {[0, 60, 120].map((angle) => (
          <g key={angle} transform={`rotate(${angle} 24 24)`}>
            <path d="M24 4v40" />
            <path d="M24 11l-4-4M24 11l4-4M24 37l-4 4M24 37l4 4" />
          </g>
        ))}
      </g>
      <circle cx="24" cy="24" r="2.5" fill="currentColor" stroke="none" />
    </svg>
  );
}
