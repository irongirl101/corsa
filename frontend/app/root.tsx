import type { LinksFunction } from "@remix-run/node";
import {
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "@remix-run/react";
import "./tailwind.css";

export const links: LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&family=Syne:wght@700;800&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="min-h-screen bg-graphite-950 text-canvas-offwhite font-sans antialiased">
        <header className="sticky top-0 z-50 border-b border-white/10 bg-graphite-950/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <Link to="/" className="flex items-center gap-3 group">
              <span className="inline-flex h-8 w-8 items-center justify-center bg-lime-acid font-display text-lg font-extrabold text-graphite-950 transition-transform group-hover:-rotate-6">
                C
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight uppercase">
                CORSA<span className="text-lime-acid">.F1</span>
              </span>
            </Link>

            <nav className="flex items-center gap-2 sm:gap-4">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${
                    isActive
                      ? "bg-lime-acid text-graphite-950 font-bold"
                      : "text-canvas-silver hover:text-canvas-offwhite"
                  }`
                }
              >
                Paddock
              </NavLink>
              <NavLink
                to="/predictions"
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${
                    isActive
                      ? "bg-lime-acid text-graphite-950 font-bold"
                      : "text-canvas-silver hover:text-canvas-offwhite"
                  }`
                }
              >
                Predictions
              </NavLink>
              <NavLink
                to="/leaderboard"
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${
                    isActive
                      ? "bg-lime-acid text-graphite-950 font-bold"
                      : "text-canvas-silver hover:text-canvas-offwhite"
                  }`
                }
              >
                Leaderboard
              </NavLink>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer className="border-t border-white/10 bg-graphite-950 py-10 text-xs font-mono text-canvas-silver">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
            <div>
              <span className="text-lime-acid font-bold">CORSA // 2026</span> — COMMUNITY F1 PREDICTION SPACE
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

