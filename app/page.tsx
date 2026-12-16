import { detectTheme, themes } from "@/lib/theme";
import DrawForm from "@/components/DrawForm";
import GhostMascot from "@/components/GhostMascot";

const STEPS = [
  "Add participants (min 3, max 50)",
  "Hit START DRAW",
  "Each player gets a secret email",
  "No one sees the full list — not even you",
];

export default function Home() {
  const theme = themes[detectTheme()];

  return (
    // Desktop (lg+): two columns locked to the viewport height, so the whole
    // page is visible without scrolling; a long participant list scrolls
    // inside the card. Below lg the sections stack and the page scrolls.
    <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 lg:h-dvh lg:flex-none lg:px-8 lg:py-6">
      <div className="page-bg-grid" aria-hidden />

      <div className="relative w-full max-w-2xl flex flex-col gap-6 lg:max-w-6xl lg:max-h-full lg:min-h-0 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[minmax(0,1fr)] lg:items-center lg:gap-10 xl:gap-14">
        {/* Left column: title, how it works, privacy note */}
        <div className="flex flex-col gap-6">
          <header className="flex flex-col items-center gap-4 text-center">
            <div className="flex items-end gap-4">
              {/* Fixed arcade colours (same set as the background ghosts), not the theme colour */}
              <GhostMascot size={24} color="#00E5FF" animate />
              <GhostMascot size={56} color="#FF007F" animate variant="idle" />
              <GhostMascot size={24} color="#FFD700" animate />
            </div>

            <div>
              <h1
                className={`font-display text-2xl sm:text-3xl lg:text-2xl xl:text-3xl title-glitch cursor-blink ${theme.ghostText}`}
              >
                GhostyRaffle
              </h1>
              <p className="mt-3 font-display text-[10px] sm:text-xs text-ink-muted tracking-widest uppercase">
                Secret Gift Exchange
              </p>
            </div>
          </header>

          <div className="px-5 py-4 border-2 border-dashed border-line bg-panel">
            <div className="flex items-start gap-4">
              <span className="text-2xl flex-shrink-0" aria-hidden>
                👻
              </span>
              <div>
                <h2 className="font-display text-[11px] sm:text-xs text-ink leading-relaxed mb-2 uppercase">
                  How it works
                </h2>
                <ol className="list-none flex flex-col gap-1">
                  {STEPS.map((step, i) => (
                    <li key={i} className="text-2xl lg:text-xl text-ink-muted">
                      <span className={theme.ghostText}>{i + 1}.</span> {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          <footer className="hidden lg:block text-center">
            <PrivacyNote />
          </footer>
        </div>

        {/* Right column: the draw form */}
        <section className="pixel-border p-5 sm:p-7 bg-surface flex flex-col lg:max-h-full lg:min-h-0">
          <div className="flex flex-shrink-0 items-center gap-3 mb-5 pb-4 border-b-2 border-dashed border-line-soft">
            <GhostMascot size={22} color={theme.ghostColor} animate={false} />
            <h2 className="font-display text-xs sm:text-sm text-ink uppercase tracking-wider">
              Participants
            </h2>
          </div>

          <DrawForm ghostColor={theme.ghostColor} />
        </section>

        <footer className="lg:hidden text-center">
          <PrivacyNote />
        </footer>
      </div>
    </main>
  );
}

function PrivacyNote() {
  return (
    <>
      <p className="text-2xl lg:text-xl text-ink-muted">
        🔒 Your data is never saved — completely private
      </p>
      <p className="mt-1 text-xl lg:text-lg text-ink-dim">
        GHOSTYRAFFLE © {new Date().getFullYear()}
      </p>
    </>
  );
}
