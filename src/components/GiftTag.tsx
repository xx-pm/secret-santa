import type { JSX, ReactNode } from "react";
import { Snowflake } from "./Snowflake";

// Positions (in % of the tag) for the short sparkle burst after the reveal.
const SPARKLES = [
  { top: "8%", left: "-6%", delay: "700ms" },
  { top: "30%", left: "104%", delay: "820ms" },
  { top: "62%", left: "-9%", delay: "940ms" },
  { top: "88%", left: "98%", delay: "760ms" },
  { top: "-4%", left: "86%", delay: "880ms" },
  { top: "102%", left: "14%", delay: "1000ms" },
];

interface GiftTagProps {
  /** Partner name once revealed; undefined while still sealed. */
  partner?: string;
}

export function GiftTag({ partner }: GiftTagProps): JSX.Element {
  const isRevealed = partner !== undefined;

  return (
    <div className="tag-scene relative mx-auto w-full max-w-[min(15.5rem,40dvh)] pt-10">
      {/* String the tag hangs from */}
      <span
        aria-hidden="true"
        className="absolute top-0 left-1/2 h-14 w-px -translate-x-1/2 bg-gold/60"
      />

      <div className={`tag relative aspect-[4/5] ${isRevealed ? "is-flipped" : ""}`}>
        <TagFace hidden={isRevealed}>
          <Snowflake className="h-14 w-14 text-berry" />
          <p className="mt-6 text-[0.7rem] font-medium tracking-[0.28em] text-pine-800/70 uppercase">
            Streng geheim
          </p>
        </TagFace>

        <TagFace back hidden={!isRevealed} live>
          {isRevealed && (
            <div className="reveal-content flex flex-col items-center">
              <p className="text-[0.7rem] font-medium tracking-[0.28em] text-pine-800/70 uppercase">
                Du beschenkst
              </p>
              <p className="mt-4 font-display text-4xl leading-tight font-normal text-pine-950 italic [overflow-wrap:anywhere]">
                {partner}
              </p>
              <Snowflake className="mt-6 h-6 w-6 text-berry" />
            </div>
          )}
        </TagFace>
      </div>

      {isRevealed && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-10 bottom-0">
          {SPARKLES.map((s, i) => (
            <span
              key={i}
              className="sparkle"
              style={{ top: s.top, left: s.left, animationDelay: s.delay }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface TagFaceProps {
  back?: boolean;
  /** Hidden from assistive tech while turned away. */
  hidden: boolean;
  /** Announce content changes (used for the revealed name). */
  live?: boolean;
  children: ReactNode;
}

function TagFace({ back = false, hidden, live = false, children }: TagFaceProps): JSX.Element {
  return (
    <div
      aria-hidden={hidden}
      aria-live={live ? "polite" : undefined}
      className={`tag-face ${back ? "tag-back" : ""} absolute inset-0 flex flex-col items-center justify-center px-6 pt-10 pb-6 text-center`}
    >
      {/* Punched hole */}
      <span
        aria-hidden="true"
        className="absolute top-5 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-pine-950 ring-2 ring-gold/70"
      />
      {children}
    </div>
  );
}
