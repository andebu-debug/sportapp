import { getHtml, isLocked, extract } from "../../../lib/article";
import { SECTIONS } from "../../../lib/config";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Bare aviser fra listen vår kan hentes.
const allowed = SECTIONS.flatMap((s) => s.sources.map((x) => x.domain));

export async function GET(request) {
  const url = new URL(request.url).searchParams.get("url") || "";
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {}
  if (!host || !allowed.some((d) => host === d || host.endsWith("." + d))) {
    return Response.json({ error: "Ukjent avis" }, { status: 400 });
  }
  try {
    const html = await getHtml(url, 9000);
    if (isLocked(html)) return Response.json({ locked: true });
    const data = extract(html);
    return Response.json(data, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return Response.json({ error: "Fikk ikke hentet saken" }, { status: 502 });
  }
}
