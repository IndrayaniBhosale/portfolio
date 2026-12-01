import { createContext, useContext } from "react";
import type { SectionId } from "./data";

export type Nav = {
  section: SectionId;
  go: (s: SectionId) => void;
  openMusic: () => void;
  musicPlaying: boolean;
  night: boolean;
  toggleTheme: () => void;
};

export const NavContext = createContext<Nav>({ section: "home", go: () => {}, openMusic: () => {}, musicPlaying: false, night: false, toggleTheme: () => {} });
export const useNav = () => useContext(NavContext);
