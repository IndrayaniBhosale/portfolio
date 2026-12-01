import { useEffect, useRef, useState } from "react";
import {
  AboutMe,
  Info,
  Jobs,
  Leadership as LeadershipData,
  Schools,
  Projects as ProjectsData,
  ResumeRequest,
  Skills,
  Stills,
} from "../data";
import { useNav } from "../nav";

function Chips({ items }: { items: string[] }) {
  return (
    <div className="chips">
      {items.map((t) => (
        <span key={t} className="chip">
          {t}
        </span>
      ))}
    </div>
  );
}

function PageHead({ tag, title }: { tag: string; title: string }) {
  return (
    <div className="projects__head">
      <span className="tag tag--small">{tag}</span>
      <h2>{title}</h2>
    </div>
  );
}

/** The hero tag swaps between two phrases with a quick letter scramble. */
function CycleTag({ words }: { words: string[] }) {
  const [text, setText] = useState(words[0]);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    let raf = 0;
    let timer = 0;
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const run = () => {
      i = (i + 1) % words.length;
      const target = words[i];
      const start = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - start) / 700);
        const keep = Math.floor(k * target.length);
        setText(
          target
            .split("")
            .map((ch, j) => (ch === " " || j < keep ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]))
            .join(""),
        );
        if (k < 1) raf = requestAnimationFrame(step);
        else {
          setText(target);
          timer = window.setTimeout(run, 4200);
        }
      };
      step();
    };
    timer = window.setTimeout(run, 4200);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [words]);
  return (
    <span className="tag" aria-label={words[0]}>
      {text}
    </span>
  );
}

const HERO_TAGS = ["Software Engineer", "MS Computer Science"];

/* ------------------------------------------------------------------ hero */
export function Hero() {
  const { go } = useNav();
  return (
    <section id="home" className="sec sec--hero">
      <div className="hero">
        <h1>
          Indrayani
          <br />
          Bhosale
        </h1>
        <CycleTag words={HERO_TAGS} />
        <p>{Info.location}. Scroll to explore.</p>
      </div>
      <button className="scrollhint" onClick={() => go("about")} aria-label="Scroll to About">
        <span className="mouse">
          <i />
        </span>
        <span className="chev">⌄</span>
      </button>
    </section>
  );
}

/* ------------------------------------------------------------------ about */
export function About() {
  return (
    <section id="about" className="sec sec--about">
      <div className="about">
        <div className="about__col">
          <div className="callout callout--text">
            <h3>About me</h3>
            {AboutMe.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div className="callout">
            <h3>Toolbox</h3>
            {Object.entries(Skills).map(([group, items]) => (
              <div key={group} className="skillrow">
                <span className="skillrow__label">{group}</span>
                <Chips items={items} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- projects */
const TINTS = ["#f2a490", "#9ad1c9", "#c4b5ef", "#f4d58d"];
const initials = (t: string) =>
  t
    .split(/\s|&/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export function Projects() {
  return (
    <section id="projects" className="sec sec--solid">
      <div className="projects">
        <PageHead tag="Selected" title="Projects" />
        <div className="projects__grid">
          {ProjectsData.map((p, i) => {
            const body = (
              <>
                <div className="pcard__media" style={{ background: p.image ? undefined : TINTS[i % TINTS.length] }}>
                  {p.image ? <img src={p.image} alt={`${p.title} screenshot`} loading="lazy" /> : <span>{initials(p.title)}</span>}
                  {p.url && (
                    <span className="pcard__go" aria-hidden>
                      ↗
                    </span>
                  )}
                </div>
                <h3>{p.title}</h3>
                <div className="pcard__sub">{p.subtitle}</div>
                <p>{p.description}</p>
                <Chips items={p.tags} />
                {p.url && <span className="pcard__link">View on GitHub →</span>}
              </>
            );
            return p.url ? (
              <a key={p.title} className="pcard" href={p.url} target="_blank" rel="noreferrer" aria-label={`${p.title} on GitHub`}>
                {body}
              </a>
            ) : (
              <div key={p.title} className="pcard pcard--static">
                {body}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- education */
export function Education() {
  return (
    <section id="education" className="sec sec--solid">
      <div className="projects">
        <PageHead tag="School" title="Education" />
        <div className="timeline">
          {Schools.map((sc) => (
            <article className="job job--school" key={sc.school}>
              <div className="job__when">
                {sc.logo && <img className="job__logo" src={sc.logo} alt={`${sc.school} logo`} />}
                {sc.dates}
                {sc.gpa && <div className="job__gpa">GPA {sc.gpa}</div>}
              </div>
              <div className="job__body">
                <h3>{sc.school}</h3>
                <div className="job__org">{sc.degree}</div>
                {sc.activities && (
                  <p className="job__text">
                    <b>Activities and societies:</b> {sc.activities}
                  </p>
                )}
                {sc.extra && <p className="job__text">{sc.extra}</p>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- experience */
export function Experience() {
  return (
    <section id="experience" className="sec sec--solid sec--alt">
      <div className="projects">
        <PageHead tag="Work" title="Experience" />
        <div className="timeline">
          {Jobs.map((j) => (
            <article className="job" key={j.role + j.dates}>
              <div className="job__when">{j.dates}</div>
              <div className="job__body">
                <h3>{j.role}</h3>
                <div className="job__org">{j.org}</div>
                <ul>
                  {j.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Leadership() {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const item = open !== null ? LeadershipData[open] : null;

  return (
    <section id="leadership" className="sec sec--solid">
      <div className="projects">
        <PageHead tag="Beyond code" title="Leadership & volunteering" />
        <div className="timeline">
          {LeadershipData.map((l, i) => {
            const inner = (
              <>
                <div className="job__when">
                  {l.kind}
                  {l.dates && <div className="job__gpa">{l.dates}</div>}
                </div>
                <div className="job__body">
                  <h3>{l.role}</h3>
                  <div className="job__org">{l.org}</div>
                  <ul>
                    {l.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  {l.photos && <span className="job__more">View photos →</span>}
                </div>
              </>
            );
            return l.photos ? (
              <button className="job job--click" key={l.role + l.org} onClick={() => setOpen(i)} aria-label={`${l.role}, ${l.org}: open details`}>
                {inner}
              </button>
            ) : (
              <div className="job" key={l.role + l.org}>
                {inner}
              </div>
            );
          })}
        </div>
      </div>
      {item && (
        <div className="lightbox" onClick={() => setOpen(null)} role="dialog" aria-label={item.role}>
          <div className="detail" onClick={(e) => e.stopPropagation()}>
            <button className="close detail__close" onClick={() => setOpen(null)} aria-label="Close">
              ×
            </button>
            <div className="detail__kind">
              {item.kind}
              {item.dates ? ` · ${item.dates}` : ""}
            </div>
            <h3>{item.role}</h3>
            <div className="job__org">{item.org}</div>
            <ul>
              {item.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            {item.photos && item.photos.length > 0 ? (
              <div className="detail__photos">
                {item.photos.map((src) => (
                  <img key={src} src={src} alt={`${item.role} photo`} loading="lazy" />
                ))}
              </div>
            ) : (
              <div className="detail__empty">Photos from this role will go here.</div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------- pics */
export function Hobbies() {
  const [open, setOpen] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });

  // Slides have different widths (each photo keeps its own shape), so measure the real positions.
  const slidePositions = () => {
    const el = track.current;
    if (!el) return [];
    const base = el.getBoundingClientRect().left - el.scrollLeft;
    return Array.from(el.querySelectorAll<HTMLElement>(".slide")).map((s) => s.getBoundingClientRect().left - base);
  };

  const nearest = () => {
    const el = track.current;
    if (!el) return 0;
    const pos = slidePositions();
    // scrolled all the way to the end: the last photo is the one you are on, even though it can't reach the left edge
    if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 3) return Math.max(0, pos.length - 1);
    let best = 0;
    pos.forEach((x, i) => {
      if (Math.abs(x - el.scrollLeft) < Math.abs(pos[best] - el.scrollLeft)) best = i;
    });
    return best;
  };

  // Move to the next or previous photo relative to where the track really is,
  // so the arrows keep working when the end of the track stops a photo from reaching the left edge.
  const slide = (dir: number) => {
    const el = track.current;
    if (!el) return;
    const pos = slidePositions();
    const cur = el.scrollLeft;
    const max = el.scrollWidth - el.clientWidth;
    let left = cur;
    if (dir > 0) {
      const next = pos.find((x) => x > cur + 4);
      if (next !== undefined) left = Math.min(next, max);
    } else {
      const prev = [...pos].reverse().find((x) => x < cur - 4);
      if (prev !== undefined) left = prev;
    }
    el.scrollTo({ left, behavior: "smooth" });
  };

  const onScroll = () => setIdx(nearest());

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((o) => (o === null ? o : (o + 1) % Stills.length));
      if (e.key === "ArrowLeft") setOpen((o) => (o === null ? o : (o - 1 + Stills.length) % Stills.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section id="hobbies" className="sec sec--solid sec--alt">
      <div className="projects">
        <PageHead tag="Off the clock" title="Pics" />
        <div className="carousel">
          <button className="carousel__btn carousel__btn--prev" onClick={() => slide(-1)} aria-label="Previous photo">
            ‹
          </button>
          <div
            className="carousel__track"
            ref={track}
            onScroll={onScroll}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse") return;
              drag.current = { down: true, x: e.clientX, left: track.current?.scrollLeft ?? 0, moved: false };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d.down || !track.current) return;
              const dx = e.clientX - d.x;
              if (Math.abs(dx) > 5) d.moved = true;
              track.current.scrollLeft = d.left - dx;
            }}
            onPointerUp={() => {
              drag.current.down = false;
            }}
            onPointerLeave={() => {
              drag.current.down = false;
            }}
          >
            {Stills.map((s, i) => (
              <button
                key={i}
                className="slide"
                style={{ background: s.src ? undefined : s.tint, aspectRatio: s.ratio ?? 4 / 3 }}
                onClick={() => {
                  if (!drag.current.moved) setOpen(i);
                  drag.current.moved = false;
                }}
              >
                {s.src ? <img src={s.src} alt={s.caption} loading="lazy" draggable={false} /> : <span>{s.caption}</span>}
              </button>
            ))}
          </div>
          <button className="carousel__btn carousel__btn--next" onClick={() => slide(1)} aria-label="Next photo">
            ›
          </button>
        </div>
        <div className="carousel__dots" aria-hidden>
          {Stills.map((_, i) => (
            <i key={i} className={i === idx ? "on" : ""} />
          ))}
        </div>
      </div>
      {open !== null && (
        <div className="lightbox" onClick={() => setOpen(null)} role="dialog" aria-label={Stills[open].caption}>
          <figure style={{ background: Stills[open].src ? undefined : Stills[open].tint }}>
            {Stills[open].src && <img src={Stills[open].src} alt={Stills[open].caption} />}
          </figure>
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- connect */
export function Connect() {
  const resumeMailto = `mailto:${Info.email}?subject=${encodeURIComponent(ResumeRequest.subject)}&body=${encodeURIComponent(ResumeRequest.body)}`;
  return (
    <section id="contact" className="sec sec--connect">
      <div className="connect">
        <h2>Let&apos;s connect!</h2>
        <p className="lead">
          I&apos;m open to full-time software engineering roles. Email is the fastest way to reach me.
        </p>
        <a className="btn btn--solid connect__mail" href={`mailto:${Info.email}`}>
          {Info.email}
        </a>
        <a className="btn connect__req" href={resumeMailto}>
          Request my resume
        </a>
        <div className="socials">
          <a className="social" href={Info.github} target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
            </svg>
          </a>
          <a className="social" href={Info.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" title="LinkedIn">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11.5H3V9.75Zm6.5 0h3.83v1.57h.06c.53-1 1.84-2.07 3.78-2.07 4.04 0 4.79 2.66 4.79 6.12v5.88h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75v5.29h-4V9.75Z" />
            </svg>
          </a>
        </div>
        <footer className="foot">
          © {new Date().getFullYear()} {Info.name} · {Info.location}
        </footer>
      </div>
    </section>
  );
}
