// Feilsøking: viser hva et nettsted svarer når appen prøver å hente det.
// Bruk: /api/test?domain=rocknytt.net

import { UA } from "../../../lib/http";
import { parseFeed } from "../../../lib/rss";
import { scrapeLinks } from "../../../lib/scrape";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request) {
  const domain = (new URL(request.url).searchParams.get("domain") || "").replace(/[^a-z0-9.-]/gi, "");
  if (!domain) return Response.json({ hjelp: "Legg til ?domain=rocknytt.net på slutten av adressen" });

  const urls = [`https://www.${domain}/`, `https://www.${domain}/feed/`, `https://${domain}/feed/`];
  const result = [];
  for (const url of urls) {
    const started = Date.now();
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", cache: "no-store" });
      const text = await res.text();
      result.push({
        adresse: url,
        status: res.status,
        ok: res.ok,
        ms: Date.now() - started,
        storrelse: text.length,
        rss_saker: parseFeed(text).length,
        forside_saker: scrapeLinks(text, url).length,
        start_av_svaret: text.slice(0, 200),
      });
    } catch (e) {
      result.push({ adresse: url, feil: String(e && e.message), ms: Date.now() - started });
    }
  }
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
