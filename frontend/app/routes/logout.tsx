import type { ActionFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { fetchJson } from "~/lib/api";

export async function action({ request }: ActionFunctionArgs) {
  await fetchJson("/api/auth/logout/", { method: "POST" }, request);
  return redirect("/login");
}

export default function LogoutPage() {
  return null;
}
