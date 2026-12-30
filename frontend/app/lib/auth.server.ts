import { redirect } from "@remix-run/node";
import { fetchJson, type AuthStatus } from "./api";

export async function requireIdentity(request: Request) {
  const auth = await fetchJson<AuthStatus>("/api/auth/me/", undefined, request);
  if (!auth.authenticated || !auth.user) {
    const url = new URL(request.url);
    throw redirect(`/login?next=${encodeURIComponent(url.pathname + url.search)}`);
  }
  return auth.user;
}
