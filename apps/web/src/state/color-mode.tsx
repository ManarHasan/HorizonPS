import { createContext, ReactNode, useContext, useMemo, useState } from "react";

export type ColorMode = "light" | "dark";

// index.html reads the same key before the first paint, so the page never flashes the wrong mode.
const storageKey = "horizonps-color-mode";

interface ColorModeState { mode: ColorMode; toggle: () => void; }

const ColorModeContext = createContext<ColorModeState | null>(null);

export function ColorModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ColorMode>(() => document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  const value = useMemo<ColorModeState>(() => ({
    mode,
    toggle() {
      const next = mode === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // Storage can be blocked; the choice then lasts until the next refresh.
      }
      setMode(next);
    }
  }), [mode]);
  return <ColorModeContext.Provider value={value}>{children}</ColorModeContext.Provider>;
}

export function useColorMode() {
  const value = useContext(ColorModeContext);
  if (!value) throw new Error("useColorMode must be used inside ColorModeProvider");
  return value;
}
