import { useEffect, useState } from "react";

export interface TeamColorPair {
  accent: string;
  secondary: string;
}

export function useTeamColors(overrideAccent?: string | null): TeamColorPair {
  const [colors, setColors] = useState<TeamColorPair>({
    accent: overrideAccent || "#D2FF00",
    secondary: "#8EFF00",
  });

  useEffect(() => {
    const readColors = () => {
      const style = getComputedStyle(document.documentElement);
      const accent =
        overrideAccent || style.getPropertyValue("--corsa-accent").trim() || "#D2FF00";
      const secondary =
        style.getPropertyValue("--corsa-secondary").trim() || accent;
      setColors({ accent, secondary });
    };
    readColors();
    window.addEventListener("corsa-theme-change", readColors);
    window.addEventListener("storage", readColors);
    return () => {
      window.removeEventListener("corsa-theme-change", readColors);
      window.removeEventListener("storage", readColors);
    };
  }, [overrideAccent]);

  return colors;
}
