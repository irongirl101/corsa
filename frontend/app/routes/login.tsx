import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useLocation } from "@remix-run/react";
import { fetchJson, getApiBaseUrl, type OAuthProviders } from "~/lib/api";

export const meta: MetaFunction = () => [{ title: "Sign In // CORSA.F1" }];

export async function loader({ request }: LoaderFunctionArgs) {
  const providers = await fetchJson<OAuthProviders>("/api/auth/providers/", undefined, request);
  return json({ providers });
}

export default function LoginPage() {
  const { providers } = useLoaderData<typeof loader>();
  const location = useLocation();

  const startOAuth = (provider: "google" | "discord") => {
    const requestedNext = new URLSearchParams(location.search).get("next") || "/";
    const destination = new URL(requestedNext, window.location.origin);
    const next =
      destination.origin === window.location.origin
        ? `${destination.pathname}${destination.search}${destination.hash}`
        : "/";
    const params = new URLSearchParams({
      process: "login",
      next: new URL(next, window.location.origin).toString(),
    });
    window.location.assign(
      `${getApiBaseUrl()}/accounts/${provider}/login/?${params.toString()}`
    );
  };

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-xl items-center px-6 py-16">
      <section className="w-full border border-team-border bg-graphite-900 p-8">
        <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
          CORSA // VERIFIED PADDOCK ACCESS
        </div>
        <h1 className="mt-3 font-display text-4xl font-extrabold uppercase">
          Sign in to race
        </h1>
        <p className="mt-3 font-mono text-sm leading-relaxed text-canvas-silver">
          Use a verified Google or Discord account to create your Corsa identity.
        </p>

        <div className="mt-8 grid gap-3">
          <button
            type="button"
            disabled={!providers.google}
            onClick={() => startOAuth("google")}
            className="w-full border border-white/20 bg-graphite-950 px-4 py-3 text-left font-mono text-sm font-bold uppercase transition-colors hover:border-lime-acid disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue with Google
          </button>
          <button
            type="button"
            disabled={!providers.discord}
            onClick={() => startOAuth("discord")}
            className="w-full border border-white/20 bg-graphite-950 px-4 py-3 text-left font-mono text-sm font-bold uppercase transition-colors hover:border-lime-acid disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue with Discord
          </button>
        </div>

        {!providers.google && !providers.discord && (
          <p className="mt-5 border-l-2 border-lime-acid pl-3 font-mono text-xs leading-relaxed text-canvas-silver">
            OAuth is not configured yet. Add the Google and Discord client IDs and secrets from
            their developer consoles to your local environment file.
          </p>
        )}
      </section>
    </main>
  );
}
