import { getSection } from "../../../lib/fetchNews";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request) {
  const p = new URL(request.url).searchParams;
  const data = await getSection(p.get("section") || "", p.get("source") || "");
  return Response.json(data, {
    // Vercel lagrer svaret i 2 min, så appen er rask og alltid ferskt oppdatert
    headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=900" },
  });
}
