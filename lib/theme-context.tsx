"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

interface ThemeContextValue {
  glowActive: boolean;
  setGlowActive: (active: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  glowActive: true,
  setGlowActive: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [glowActive, setGlowActiveState] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Read persisted preferences
    const storedGlow = localStorage.getItem("qre-glow");
    const glow = storedGlow !== "false";

    applyGlow(glow);

    // Defer state updates to avoid synchronous cascading renders inside useEffect
    setTimeout(() => {
      setGlowActiveState(glow);
      setMounted(true);
    }, 0);
  }, []);

  const setGlowActive = (active: boolean) => {
    setGlowActiveState(active);
    localStorage.setItem("qre-glow", String(active));
    applyGlow(active);
  };

  return (
    <ThemeContext.Provider value={{ glowActive, setGlowActive }}>
      {/* Prevent FOUC: hide until mounted */}
      <div style={{ visibility: mounted ? "visible" : "hidden" }}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

function applyGlow(active: boolean) {
  if (active) {
    document.documentElement.classList.add("glow-teal");
  } else {
    document.documentElement.classList.remove("glow-teal");
  }
}
