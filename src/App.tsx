import { useCallback, useEffect, useState, type JSX, type ReactNode } from "react";
import { GiftTag } from "./components/GiftTag";
import { Snowflake } from "./components/Snowflake";
import { fetchPartnerName, fetchParticipantName } from "./lib/api";
import { readTokenFromUrl } from "./lib/token";

type PageState =
  | { kind: "loading" }
  | { kind: "invalid" }
  | { kind: "error" }
  | { kind: "ready"; token: string; name: string };

type RevealState =
  | { kind: "sealed" }
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "revealed"; partner: string };

export function App(): JSX.Element {
  const [page, setPage] = useState<PageState>({ kind: "loading" });

  const load = useCallback(async (): Promise<void> => {
    const token = readTokenFromUrl();
    if (!token) {
      setPage({ kind: "invalid" });
      return;
    }
    setPage({ kind: "loading" });
    try {
      const name = await fetchParticipantName(token);
      setPage(name ? { kind: "ready", token, name } : { kind: "invalid" });
    } catch {
      setPage({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    void load();
    // Opening a different link in the same tab only changes the fragment, not the page.
    const onHashChange = (): void => void load();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [load]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-center gap-2 text-gold">
        <Snowflake className="h-4 w-4" />
        <span className="text-xs font-medium tracking-[0.3em] uppercase">Wichteln</span>
      </header>

      <div className="flex flex-1 flex-col justify-center py-10">
        {page.kind === "loading" && <Notice title="Einen Moment …" pulse />}

        {page.kind === "invalid" && (
          <Notice title="Dieser Link funktioniert leider nicht.">
            Bitte prüfe, ob du ihn vollständig geöffnet hast, oder frag bei der Organisation nach
            deinem persönlichen Link.
          </Notice>
        )}

        {page.kind === "error" && (
          <Notice title="Gerade klappt die Verbindung nicht.">
            <button type="button" onClick={() => void load()} className="btn-secondary mt-6">
              Erneut versuchen
            </button>
          </Notice>
        )}

        {page.kind === "ready" && (
          <RevealView key={page.token} token={page.token} name={page.name} />
        )}
      </div>
    </main>
  );
}

function RevealView({ token, name }: { token: string; name: string }): JSX.Element {
  const [reveal, setReveal] = useState<RevealState>({ kind: "sealed" });

  async function handleReveal(): Promise<void> {
    setReveal({ kind: "loading" });
    try {
      const partner = await fetchPartnerName(token);
      setReveal(partner ? { kind: "revealed", partner } : { kind: "error" });
    } catch {
      setReveal({ kind: "error" });
    }
  }

  const isRevealed = reveal.kind === "revealed";

  return (
    <section className="fade-in flex flex-col items-center text-center">
      <h1 className="font-display text-[2.6rem] leading-[1.1] font-light text-cream">
        Hallo, <span className="italic">{name}</span>!
      </h1>
      <p className="mt-4 max-w-[19rem] text-[0.95rem] leading-relaxed text-cream-muted">
        Die Lose sind gezogen. Auf deinem Anhänger steht, wen du dieses Jahr beschenkst – und nur du
        kannst es sehen.
      </p>

      <div className="mt-8 w-full">
        <GiftTag partner={isRevealed ? reveal.partner : undefined} />
      </div>

      <div className="mt-10 flex min-h-20 w-full flex-col items-center">
        {isRevealed ? (
          <p className="fade-in max-w-[19rem] text-sm leading-relaxed text-cream-muted [animation-delay:1100ms]">
            Psst – das bleibt unter uns. Über deinen Link kannst du jederzeit wieder nachsehen.
          </p>
        ) : (
          <>
            <button
              type="button"
              onClick={() => void handleReveal()}
              disabled={reveal.kind === "loading"}
              className="btn-primary"
            >
              {reveal.kind === "loading" ? "Wird enthüllt …" : "Wichtelpartner enthüllen"}
            </button>
            <p role="status" className="mt-3 min-h-5 text-sm text-berry-light">
              {reveal.kind === "error" && "Das hat nicht geklappt. Bitte versuch es noch einmal."}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function Notice({
  title,
  pulse = false,
  children,
}: {
  title: string;
  pulse?: boolean;
  children?: ReactNode;
}): JSX.Element {
  return (
    <section className="fade-in flex flex-col items-center text-center" aria-live="polite">
      <h1
        className={`font-display text-3xl leading-tight font-light text-cream ${pulse ? "animate-pulse" : ""}`}
      >
        {title}
      </h1>
      {children && (
        <div className="mt-4 flex max-w-[19rem] flex-col items-center text-[0.95rem] leading-relaxed text-cream-muted">
          {children}
        </div>
      )}
    </section>
  );
}
