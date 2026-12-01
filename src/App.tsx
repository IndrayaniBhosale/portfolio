import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { spotify } from "./spotify";
import type { SectionId } from "./data";
import { NavContext } from "./nav";
import Scene from "./scene/Scene";
import MusicPopover from "./ui/MusicPopover";
import { About, Connect, Education, Experience, Hero, Hobbies, Leadership, Projects } from "./ui/Sections";
import TopBar from "./ui/TopBar";

const ORDER: SectionId[] = ["home", "about", "projects", "education", "experience", "leadership", "hobbies", "contact"];

function fromHash(): SectionId {
  const h = window.location.hash.replace("#", "") as SectionId;
  return ORDER.includes(h) ? h : "home";
}

export default function App() {
  const [ioSection, setSection] = useState<SectionId>("home");
  const [contactShown, setContactShown] = useState(false);
  // The Connect scene takes over as soon as any of that page is visible, so the camera is never
  // left parked on another wall while the room is swapped out behind the scrolling page.
  const section: SectionId = contactShown ? "contact" : ioSection;
  const [musicOpen, setMusicOpen] = useState(false);
  const [night, setNight] = useState(() => {
    try {
      return localStorage.getItem("theme") === "night";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = night ? "night" : "day";
    try {
      localStorage.setItem("theme", night ? "night" : "day");
    } catch {
      /* private mode: just don't remember it */
    }
  }, [night]);
  const toggleTheme = useCallback(() => setNight((v) => !v), []);
  const playing = useSyncExternalStore(
    (cb) => spotify.subscribe(cb),
    () => spotify.playing,
  );

  const go = useCallback((s: SectionId) => {
    if (s === "music") {
      setMusicOpen((o) => !o);
      return;
    }
    document.getElementById(s)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // Which section is in the middle of the screen decides where the camera goes.
  useEffect(() => {
    const els = ORDER.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            const id = en.target.id as SectionId;
            setSection(id);
            history.replaceState(null, "", id === "home" ? window.location.pathname : `#${id}`);
          }
        });
      },
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    const contactEl = document.getElementById("contact");
    const io2 = new IntersectionObserver(([en]) => setContactShown(en.isIntersecting), { threshold: 0 });
    if (contactEl) io2.observe(contactEl);
    return () => {
      io.disconnect();
      io2.disconnect();
    };
  }, []);

  // Open straight to a #section link, and follow manual hash edits.
  useEffect(() => {
    const jump = (behavior: ScrollBehavior) => {
      const id = fromHash();
      if (id !== "home") document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
    };
    jump("auto");
    const onHash = () => jump("smooth");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMusicOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openMusic = useCallback(() => setMusicOpen(true), []);
  const nav = useMemo(() => ({ section, go, openMusic, musicPlaying: playing, night, toggleTheme }), [section, go, openMusic, playing, night, toggleTheme]);

  return (
    <NavContext.Provider value={nav}>
      <div className="stage">
        <Scene section={section} night={night} />
      </div>
      <TopBar musicOpen={musicOpen} onMusic={() => setMusicOpen((o) => !o)} />
      <MusicPopover open={musicOpen} onClose={() => setMusicOpen(false)} />
      <main className="scroll">
        <Hero />
        <About />
        <Projects />
        <Education />
        <Experience />
        <Leadership />
        <Hobbies />
        <Connect />
      </main>
    </NavContext.Provider>
  );
}
