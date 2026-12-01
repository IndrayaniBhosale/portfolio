import { useEffect, useRef } from "react";
import { PlaylistSongs } from "../data";
import { spotify } from "../spotify";

/** Always mounted (hidden when closed) so the Spotify player keeps playing and the music box can control it. */
export default function MusicPopover({ open, onClose }: { open: boolean; onClose: () => void }) {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (slot.current) spotify.mount(slot.current);
  }, []);

  return (
    <div className={"music" + (open ? "" : " music--off")} role="dialog" aria-label="Music box" aria-hidden={!open}>
      <div className="music__head">
        <strong>Music box</strong>
        <button className="close" onClick={onClose} aria-label="Close music box" tabIndex={open ? 0 : -1}>
          ×
        </button>
      </div>
      <div className="music__body">
        <div ref={slot} className="music__slot" />
        <p className="music__note">Logged in to Spotify? You hear full songs. Otherwise you get 30-second previews.</p>
        {PlaylistSongs.length > 0 && (
          <>
            <h4>On repeat</h4>
            <ol className="tracks">
              {PlaylistSongs.map((s, i) => (
                <li key={s.title + s.artist}>
                  <a href={`https://open.spotify.com/search/${encodeURIComponent(`${s.title} ${s.artist}`)}`} target="_blank" rel="noreferrer">
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    <b>{s.title}</b>
                    <em>{s.artist}</em>
                  </a>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
