import { PlaylistTracks, SpotifyPlaylistUrl } from "./data";

/**
 * Plays the playlist through Spotify's official embed. The controller lets the music box in the
 * room start and pause it. Visitors logged in to Spotify hear full songs; everyone else hears
 * 30-second previews (a Spotify rule). If the controller cannot load, a plain embed is shown.
 */

type PlaybackEvent = { data: { isPaused: boolean; isBuffering: boolean; duration: number; position: number } };
type Controller = {
  togglePlay: () => void;
  play: () => void;
  loadUri: (uri: string) => void;
  addListener: (name: string, cb: (e: PlaybackEvent) => void) => void;
};
type Api = { createController: (el: HTMLElement, opts: Record<string, unknown>, cb: (c: Controller) => void) => void };

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: Api) => void;
  }
}

const trackUri = (url: string) => {
  const id = url.match(/track\/([A-Za-z0-9]+)/)?.[1];
  return id ? `spotify:track:${id}` : "";
};
const TRACKS = PlaylistTracks.map(trackUri).filter(Boolean);

const playlistId = (url: string) => url.match(/playlist\/([A-Za-z0-9]+)/)?.[1] ?? "";

class SpotifyPlayer {
  playing = false;
  ready = false;
  private ctl: Controller | null = null;
  private mounted = false;
  private index = 0;
  private listeners = new Set<() => void>();

  get available() {
    return playlistId(SpotifyPlaylistUrl) !== "";
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  mount(slot: HTMLElement) {
    const id = playlistId(SpotifyPlaylistUrl);
    if (this.mounted || !id) return;
    this.mounted = true;
    const target = document.createElement("div");
    slot.appendChild(target);

    const fallback = () => {
      if (this.ctl) return;
      const f = document.createElement("iframe");
      f.title = "Spotify playlist";
      f.src = `https://open.spotify.com/embed/playlist/${id}?utm_source=generator&theme=0`;
      f.width = "100%";
      f.height = "352";
      f.style.border = "0";
      f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      slot.replaceChildren(f);
    };

    window.onSpotifyIframeApiReady = (api) => {
      const startUri = TRACKS.length > 0 ? TRACKS[0] : `spotify:playlist:${id}`;
      api.createController(target, { uri: startUri, width: "100%", height: 352 }, (c) => {
        this.ctl = c;
        this.ready = true;
        c.addListener("playback_update", (e) => {
          const next = !e.data.isPaused;
          const { duration, position } = e.data;
          // a song just finished on its own: go to the next one, and loop back to the start at the end
          if (this.playing && e.data.isPaused && duration > 0 && position >= duration - 1000) {
            if (TRACKS.length > 0) {
              this.index = (this.index + 1) % TRACKS.length;
              c.loadUri(TRACKS[this.index]);
            } else {
              c.loadUri(`spotify:playlist:${id}`);
            }
            window.setTimeout(() => c.play(), 600);
            return;
          }
          if (next !== this.playing) {
            this.playing = next;
            this.emit();
          }
        });
        this.emit();
      });
    };
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    script.onerror = fallback;
    document.body.appendChild(script);
    window.setTimeout(fallback, 10000);
  }

  /** Returns false when the controller is not available (the caller should open the player instead). */
  toggle(): boolean {
    if (!this.ctl) return false;
    this.ctl.togglePlay();
    return true;
  }
}

export const spotify = new SpotifyPlayer();
