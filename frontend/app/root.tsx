import type { LinksFunction, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import {
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "@remix-run/react";
import { useEffect, useState } from "react";
import { fetchJson, type AuthStatus } from "~/lib/api";
import {
  applyTeamThemeToRoot,
  DEFAULT_TEAM_THEME,
  resolveTeamTheme,
  THEME_STORAGE_KEY,
  type TeamTheme,
} from "~/lib/teamThemes";
import "./tailwind.css";

export const links: LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&family=Syne:wght@700;800&display=swap",
  },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const auth = await fetchJson<AuthStatus>("/api/auth/me/", undefined, request);
  const requestedNext = url.searchParams.get("next");
  const destination = new URL(requestedNext || "/", url.origin);
  const safeNext =
    destination.origin === url.origin
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : "/";

  if (url.pathname === "/login") {
    if (auth.authenticated) throw redirect(safeNext);
    return json({ auth });
  }

  if (!auth.authenticated) {
    throw redirect(`/login?next=${encodeURIComponent(url.pathname + url.search)}`);
  }
  return json({ auth });
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [activeTheme, setActiveTheme] = useState<TeamTheme>(DEFAULT_TEAM_THEME);

  useEffect(() => {
    void fetchJson<{ csrfToken: string }>("/api/auth/csrf/").catch((error: unknown) => {
      console.error("Could not initialize the API CSRF token.", error);
    });
    const syncTheme = () => {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const theme = resolveTeamTheme(saved);
      setActiveTheme(theme);
      applyTeamThemeToRoot(theme);
    };
    syncTheme();
    window.addEventListener("corsa-theme-change", syncTheme);
    window.addEventListener("storage", syncTheme);
    return () => {
      window.removeEventListener("corsa-theme-change", syncTheme);
      window.removeEventListener("storage", syncTheme);
    };
  }, []);

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="min-h-screen bg-graphite-950 text-canvas-offwhite font-sans antialiased">
        <header
          className="sticky top-0 z-50 border-b border-team-border backdrop-blur-md transition-colors duration-300"
          style={{ backgroundColor: "var(--corsa-header-bg)" }}
        >
          <div className="livery-stripe" />
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <Link to="/" className="flex items-center gap-3 group">
              <span className="inline-flex h-8 w-8 items-center justify-center bg-lime-acid font-display text-lg font-extrabold text-on-accent transition-transform group-hover:-rotate-6">
                C
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight uppercase">
                CORSA<span className="text-lime-acid">.F1</span>
              </span>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-3">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${isActive
                    ? "bg-lime-acid text-on-accent font-bold"
                    : "text-canvas-silver hover:text-canvas-offwhite"
                  }`
                }
              >
                Paddock
              </NavLink>
              <NavLink
                to="/predictions"
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${isActive
                    ? "bg-lime-acid text-on-accent font-bold"
                    : "text-canvas-silver hover:text-canvas-offwhite"
                  }`
                }
              >
                Predictions
              </NavLink>
              <NavLink
                to="/leaderboard"
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${isActive
                    ? "bg-lime-acid text-on-accent font-bold"
                    : "text-canvas-silver hover:text-canvas-offwhite"
                  }`
                }
              >
                Leaderboard
              </NavLink>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${isActive
                    ? "bg-lime-acid text-on-accent font-bold"
                    : "text-canvas-silver hover:text-canvas-offwhite"
                  }`
                }
              >
                Profile
              </NavLink>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer className="border-t border-white/10 bg-graphite-950 py-10 text-xs font-mono text-canvas-silver">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
            <div>
              <span className="text-lime-acid font-bold">CORSA // 2026</span> — THEME:{" "}
              <span className="text-canvas-offwhite uppercase">{activeTheme.name}</span>
            </div>
            <div>DJANGO + POSTGRESQL + REMIX + OPENF1</div>
          </div>
        </footer>

        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
