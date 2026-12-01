# Indrayani Bhosale – room portfolio

An interactive 3D room (React, TypeScript, Vite, three.js via react-three-fiber). Click objects in the room or use the top bar.
The scene, character and layout are original and built from code; nothing is copied from another portfolio.

    npm install
    npm run dev        # http://localhost:5173
    npm run build      # production build in dist/

## How it works
The page scrolls through sections (hero, about, projects, experience, leadership, education, hobbies, connect).
The 3D room stays pinned behind and the camera moves to whatever you are reading. You can also click things in the room:
Character -> About · Monitors -> Projects · Notes on the board -> Experience / Leadership & volunteer ·
Shelf -> Education · Cork board -> Pics · Music box -> music player · Letter on the desk -> Connect.
Project cards open their GitHub repo.

## Things for you to fill in
- **Hobby photos:** put images in `public/gallery/` and set `src: "/gallery/yourfile.jpg"` on the entries in `Stills` (`src/data.ts`). Edit the captions too.
- **Spotify:** in `src/data.ts` set `SpotifyPlaylistUrl` to a PUBLIC playlist link (full songs for visitors logged in to Spotify,
  30-second previews for everyone else) and/or fill `PlaylistSongs` with song names (they link to Spotify search).
- **Project screenshots:** put images in `public/projects/` and set `image: "/projects/name.png"` on a project in `src/data.ts`.
- **Music:** the music box plays your Spotify playlist (`SpotifyPlaylistUrl` in `src/data.ts`).
- **Content:** everything is in `src/data.ts`. The Connect page has a "Request my resume" button that emails you (see `ResumeRequest` in the same file).
- Colors of the room are the `C` object at the top of `src/scene/Room.tsx`.

## Replacing the sample images

- Education portrait: put your photo in `public/gallery/` and set `portrait` in `Education` (src/data.ts), e.g. `"/gallery/portrait.jpg"`.
- Pics carousel: replace the `Stills` entries in src/data.ts with your photos and real captions.
- Project pictures: the `public/projects/*.svg` files are illustrations. Replace them with real screenshots and update `image` on each project.
