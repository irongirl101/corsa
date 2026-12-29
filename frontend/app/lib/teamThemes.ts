export interface TeamTheme {
  key: string;
  name: string;
  shortName: string;
  label: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  accentGlow: string;
  secondary: string;
  bg: string;
  bgElevated: string;
  bgPanel: string;
  borderSubtle: string;
  borderTint: string;
  surfaceTint: string;
  headerBg: string;
  heroGradient: string;
  gridLine: string;
  canvasBg: string;
  canvasText: string;
}

export const DEFAULT_TEAM_THEME: TeamTheme = {
  key: "corsa",
  name: "Corsa Default",
  shortName: "CORSA",
  label: "Electric Lime",
  accent: "#D2FF00",
  accentText: "#111112",
  accentSoft: "rgba(210, 255, 0, 0.14)",
  accentGlow: "rgba(210, 255, 0, 0.4)",
  secondary: "#8EFF00",
  bg: "#10110E",
  bgElevated: "#181A15",
  bgPanel: "#22261C",
  borderSubtle: "rgba(210, 255, 0, 0.14)",
  borderTint: "rgba(210, 255, 0, 0.42)",
  surfaceTint: "#1A1E13",
  headerBg: "rgba(16, 17, 14, 0.88)",
  heroGradient:
    "radial-gradient(circle at 82% 18%, rgba(210,255,0,0.22), transparent 46%), radial-gradient(circle at 12% 85%, rgba(142,255,0,0.10), transparent 50%)",
  gridLine: "rgba(210, 255, 0, 0.08)",
  canvasBg: "#F4F4ED",
  canvasText: "#111112",
};

export const TEAM_THEMES: TeamTheme[] = [
  {
    key: "mclaren",
    name: "McLaren",
    shortName: "MCL",
    label: "Papaya Spark",
    accent: "#FF8000",
    accentText: "#110B04",
    accentSoft: "rgba(255, 128, 0, 0.18)",
    accentGlow: "rgba(255, 128, 0, 0.5)",
    secondary: "#47C7FC",
    bg: "#160B02",
    bgElevated: "#211105",
    bgPanel: "#2D1807",
    borderSubtle: "rgba(255, 128, 0, 0.22)",
    borderTint: "rgba(255, 128, 0, 0.55)",
    surfaceTint: "#281406",
    headerBg: "rgba(22, 11, 2, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(255,128,0,0.34), transparent 46%), radial-gradient(circle at 12% 82%, rgba(71,199,252,0.18), transparent 48%)",
    gridLine: "rgba(255, 128, 0, 0.10)",
    canvasBg: "#FFF1E2",
    canvasText: "#1A0D03",
  },
  {
    key: "ferrari",
    name: "Ferrari",
    shortName: "FER",
    label: "Rosso Corsa",
    accent: "#FF2800",
    accentText: "#FFFFFF",
    accentSoft: "rgba(255, 40, 0, 0.20)",
    accentGlow: "rgba(255, 40, 0, 0.52)",
    secondary: "#FFD600",
    bg: "#1A0404",
    bgElevated: "#270808",
    bgPanel: "#360C0C",
    borderSubtle: "rgba(255, 40, 0, 0.24)",
    borderTint: "rgba(255, 40, 0, 0.58)",
    surfaceTint: "#2F0908",
    headerBg: "rgba(26, 4, 4, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(255,40,0,0.36), transparent 46%), radial-gradient(circle at 14% 84%, rgba(255,214,0,0.14), transparent 45%)",
    gridLine: "rgba(255, 40, 0, 0.11)",
    canvasBg: "#FDECE8",
    canvasText: "#1D0505",
  },
  {
    key: "red-bull-racing",
    name: "Red Bull Racing",
    shortName: "RBR",
    label: "Cobalt Velocity",
    accent: "#4A8BFF",
    accentText: "#FFFFFF",
    accentSoft: "rgba(74, 139, 255, 0.20)",
    accentGlow: "rgba(74, 139, 255, 0.50)",
    secondary: "#FCD700",
    bg: "#050A1B",
    bgElevated: "#0B132B",
    bgPanel: "#111D3F",
    borderSubtle: "rgba(74, 139, 255, 0.22)",
    borderTint: "rgba(74, 139, 255, 0.55)",
    surfaceTint: "#0E1835",
    headerBg: "rgba(5, 10, 27, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(74,139,255,0.32), transparent 46%), radial-gradient(circle at 12% 84%, rgba(252,215,0,0.16), transparent 44%), radial-gradient(circle at 50% 0%, rgba(235,24,64,0.14), transparent 40%)",
    gridLine: "rgba(74, 139, 255, 0.11)",
    canvasBg: "#EBF2FF",
    canvasText: "#060D21",
  },
  {
    key: "mercedes",
    name: "Mercedes",
    shortName: "MER",
    label: "Petronas Teal",
    accent: "#27F4D2",
    accentText: "#041210",
    accentSoft: "rgba(39, 244, 210, 0.18)",
    accentGlow: "rgba(39, 244, 210, 0.48)",
    secondary: "#C0C6CC",
    bg: "#041212",
    bgElevated: "#091D1D",
    bgPanel: "#102A2A",
    borderSubtle: "rgba(39, 244, 210, 0.20)",
    borderTint: "rgba(39, 244, 210, 0.55)",
    surfaceTint: "#0B2424",
    headerBg: "rgba(4, 18, 18, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(39,244,210,0.30), transparent 46%), radial-gradient(circle at 14% 84%, rgba(192,198,204,0.14), transparent 46%)",
    gridLine: "rgba(39, 244, 210, 0.10)",
    canvasBg: "#E6FAF6",
    canvasText: "#051616",
  },
  {
    key: "aston-martin",
    name: "Aston Martin",
    shortName: "AMR",
    label: "British Racing Green",
    accent: "#22C591",
    accentText: "#03120D",
    accentSoft: "rgba(34, 197, 145, 0.18)",
    accentGlow: "rgba(34, 197, 145, 0.48)",
    secondary: "#CEDC00",
    bg: "#031510",
    bgElevated: "#07221B",
    bgPanel: "#0C3127",
    borderSubtle: "rgba(34, 197, 145, 0.22)",
    borderTint: "rgba(34, 197, 145, 0.55)",
    surfaceTint: "#082920",
    headerBg: "rgba(3, 21, 16, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(34,197,145,0.32), transparent 46%), radial-gradient(circle at 14% 84%, rgba(206,220,0,0.16), transparent 46%)",
    gridLine: "rgba(34, 197, 145, 0.10)",
    canvasBg: "#E6F6F0",
    canvasText: "#041913",
  },
  {
    key: "alpine",
    name: "Alpine",
    shortName: "ALP",
    label: "Azure & Pink",
    accent: "#00A1E8",
    accentText: "#FFFFFF",
    accentSoft: "rgba(0, 161, 232, 0.20)",
    accentGlow: "rgba(0, 161, 232, 0.48)",
    secondary: "#FF67B3",
    bg: "#04111F",
    bgElevated: "#0A1C30",
    bgPanel: "#122944",
    borderSubtle: "rgba(0, 161, 232, 0.22)",
    borderTint: "rgba(255, 103, 179, 0.50)",
    surfaceTint: "#0C2138",
    headerBg: "rgba(4, 17, 31, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(0,161,232,0.32), transparent 46%), radial-gradient(circle at 14% 84%, rgba(255,103,179,0.24), transparent 46%)",
    gridLine: "rgba(0, 161, 232, 0.11)",
    canvasBg: "#EAF4FC",
    canvasText: "#051424",
  },
  {
    key: "williams",
    name: "Williams",
    shortName: "WIL",
    label: "Grove Electric",
    accent: "#64C4FF",
    accentText: "#041120",
    accentSoft: "rgba(100, 196, 255, 0.20)",
    accentGlow: "rgba(100, 196, 255, 0.48)",
    secondary: "#246BFF",
    bg: "#040E21",
    bgElevated: "#091834",
    bgPanel: "#10254D",
    borderSubtle: "rgba(100, 196, 255, 0.22)",
    borderTint: "rgba(100, 196, 255, 0.55)",
    surfaceTint: "#0C1E40",
    headerBg: "rgba(4, 14, 33, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(100,196,255,0.30), transparent 46%), radial-gradient(circle at 14% 84%, rgba(36,107,255,0.22), transparent 48%)",
    gridLine: "rgba(100, 196, 255, 0.11)",
    canvasBg: "#EBF5FF",
    canvasText: "#051229",
  },
  {
    key: "racing-bulls",
    name: "Racing Bulls",
    shortName: "VCARB",
    label: "Faenza Cobalt",
    accent: "#6692FF",
    accentText: "#FFFFFF",
    accentSoft: "rgba(102, 146, 255, 0.20)",
    accentGlow: "rgba(102, 146, 255, 0.50)",
    secondary: "#FFFFFF",
    bg: "#070B1E",
    bgElevated: "#0F1634",
    bgPanel: "#17224C",
    borderSubtle: "rgba(102, 146, 255, 0.24)",
    borderTint: "rgba(102, 146, 255, 0.55)",
    surfaceTint: "#121B3E",
    headerBg: "rgba(7, 11, 30, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(102,146,255,0.34), transparent 46%), radial-gradient(circle at 14% 84%, rgba(255,255,255,0.12), transparent 46%)",
    gridLine: "rgba(102, 146, 255, 0.11)",
    canvasBg: "#EEF2FF",
    canvasText: "#090E26",
  },
  {
    key: "haas",
    name: "Haas",
    shortName: "HAA",
    label: "Carbon & Red",
    accent: "#E6002B",
    accentText: "#FFFFFF",
    accentSoft: "rgba(230, 0, 43, 0.20)",
    accentGlow: "rgba(230, 0, 43, 0.48)",
    secondary: "#D0D4D8",
    bg: "#12090B",
    bgElevated: "#1C1013",
    bgPanel: "#29181C",
    borderSubtle: "rgba(230, 0, 43, 0.22)",
    borderTint: "rgba(230, 0, 43, 0.55)",
    surfaceTint: "#231317",
    headerBg: "rgba(18, 9, 11, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(230,0,43,0.30), transparent 46%), radial-gradient(circle at 14% 84%, rgba(208,212,216,0.14), transparent 46%)",
    gridLine: "rgba(230, 0, 43, 0.10)",
    canvasBg: "#F7F3F4",
    canvasText: "#160B0D",
  },
  {
    key: "audi",
    name: "Audi",
    shortName: "AUD",
    label: "Titanium Signal",
    accent: "#F50537",
    accentText: "#FFFFFF",
    accentSoft: "rgba(245, 5, 55, 0.22)",
    accentGlow: "rgba(245, 5, 55, 0.52)",
    secondary: "#E0E2E6",
    bg: "#121316",
    bgElevated: "#1D1E22",
    bgPanel: "#2A2B31",
    borderSubtle: "rgba(245, 5, 55, 0.24)",
    borderTint: "rgba(245, 5, 55, 0.60)",
    surfaceTint: "#24161A",
    headerBg: "rgba(18, 19, 22, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(245,5,55,0.34), transparent 46%), radial-gradient(circle at 14% 84%, rgba(224,226,230,0.16), transparent 46%)",
    gridLine: "rgba(245, 5, 55, 0.10)",
    canvasBg: "#F1F2F4",
    canvasText: "#121316",
  },
  {
    key: "cadillac",
    name: "Cadillac",
    shortName: "CAD",
    label: "Championship Gold",
    accent: "#E0B84C",
    accentText: "#141005",
    accentSoft: "rgba(224, 184, 76, 0.20)",
    accentGlow: "rgba(224, 184, 76, 0.48)",
    secondary: "#F4F4ED",
    bg: "#141006",
    bgElevated: "#201A0B",
    bgPanel: "#2E2511",
    borderSubtle: "rgba(224, 184, 76, 0.24)",
    borderTint: "rgba(224, 184, 76, 0.58)",
    surfaceTint: "#28200E",
    headerBg: "rgba(20, 16, 6, 0.90)",
    heroGradient:
      "radial-gradient(circle at 80% 18%, rgba(224,184,76,0.32), transparent 46%), radial-gradient(circle at 14% 84%, rgba(244,244,237,0.12), transparent 46%)",
    gridLine: "rgba(224, 184, 76, 0.10)",
    canvasBg: "#FAF4E4",
    canvasText: "#191407",
  },
];

export const THEME_STORAGE_KEY = "corsa_team_theme";

export function resolveTeamTheme(teamNameOrKey?: string | null): TeamTheme {
  if (!teamNameOrKey) return DEFAULT_TEAM_THEME;
  const normalized = teamNameOrKey.trim().toLowerCase();
  const match = TEAM_THEMES.find(
    (t) =>
      t.key === normalized ||
      t.name.toLowerCase() === normalized ||
      t.shortName.toLowerCase() === normalized
  );
  return match || DEFAULT_TEAM_THEME;
}

export function applyTeamThemeToRoot(theme: TeamTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--corsa-accent", theme.accent);
  root.style.setProperty("--corsa-accent-text", theme.accentText);
  root.style.setProperty("--corsa-accent-soft", theme.accentSoft);
  root.style.setProperty("--corsa-accent-glow", theme.accentGlow);
  root.style.setProperty("--corsa-secondary", theme.secondary);
  root.style.setProperty("--corsa-bg", theme.bg);
  root.style.setProperty("--corsa-bg-elevated", theme.bgElevated);
  root.style.setProperty("--corsa-bg-panel", theme.bgPanel);
  root.style.setProperty("--corsa-border-subtle", theme.borderSubtle);
  root.style.setProperty("--corsa-border-tint", theme.borderTint);
  root.style.setProperty("--corsa-surface-tint", theme.surfaceTint);
  root.style.setProperty("--corsa-header-bg", theme.headerBg);
  root.style.setProperty("--corsa-hero-gradient", theme.heroGradient);
  root.style.setProperty("--corsa-grid-line", theme.gridLine);
  root.style.setProperty("--corsa-canvas-bg", theme.canvasBg);
  root.style.setProperty("--corsa-canvas-text", theme.canvasText);
}
