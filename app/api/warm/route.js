// «Vekkerklokke»: henter alle fanene på forhånd, så appen er klar når du åpner den.
// Kalles f.eks. hvert 5. minutt fra cron-job.org: https://DIN-ADRESSE.vercel.app/api/warm

import { SECTIONS } from "../../../lib/config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request) {
  const origin = new URL(request.url).origin;
  const started = Date.now();
  const result = await Promise.all(
    SECTIONS.map(async (s) => {
      try {
        const res = await fetch(`${origin}/api/news?section=${s.key}&source=`, { cache: "no-store" });
        const data = await res.json();
        return { fane: s.key, saker: data.latest?.length || 0 };
      } catch {
        return { fane: s.key, feil: true };
      }
    })
  );
  return Response.json({ ok: true, sekunder: Math.round((Date.now() - started) / 1000), result });
}
