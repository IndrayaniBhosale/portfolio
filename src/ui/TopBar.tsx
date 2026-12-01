import { useSyncExternalStore } from "react";
import { spotify } from "../spotify";
import type { SectionId } from "../data";
import { useNav } from "../nav";

const ITEMS: { id: SectionId; label: string }[] = [
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "education", label: "Education" },
  { id: "experience", label: "Experience" },
  { id: "leadership", label: "Leadership" },
  { id: "hobbies", label: "Pics" },
];

export default function TopBar({ musicOpen, onMusic }: { musicOpen: boolean; onMusic: () => void }) {
  const { section, go, night, toggleTheme } = useNav();
  const playing = useSyncExternalStore(
    (cb) => spotify.subscribe(cb),
    () => spotify.playing,
  );
  return (
    <header className="topbar">
      <button className="brand" onClick={() => go("home")} aria-label="Back to the top">
        IB
      </button>
      <nav className="pill" aria-label="Sections">
        {ITEMS.map((i) => (
          <button key={i.id} className={section === i.id ? "active" : ""} onClick={() => go(i.id)}>
            {i.label}
          </button>
        ))}
      </nav>
      <div className="right">
        <button className={"cta" + (section === "contact" ? " cta--hide" : "")} onClick={() => go("contact")}>
          Get in touch
        </button>
        <button
          className="round round--theme"
          onClick={toggleTheme}
          aria-label={night ? "Switch to day mode" : "Switch to night mode"}
          title={night ? "Day mode" : "Night mode"}
        >
          {night ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" />
            </svg>
          )}
        </button>
        <button
          className={"round" + (playing ? " on" : "") + (musicOpen ? " open" : "")}
          onClick={onMusic}
          aria-label="Music box"
          aria-expanded={musicOpen}
          title="Music box"
        >
          {playing ? "♫" : "♪"}
        </button>
      </div>
    </header>
  );
}
