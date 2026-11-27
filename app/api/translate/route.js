// Oversetter tekst (overskrifter og artikler) til valgt språk.

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const LANG = { no: "no", sv: "sv", en: "en" };

async function translateOne(text, to) {
  if (!text || !text.trim()) return text;
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t&tl=" +
    to + "&q=" + encodeURIComponent(text.slice(0, 4500));
  try {
    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (!res.ok) return text;
    const data = await res.json();
    return (data[0] || []).map((p) => p[0]).join("") || text;
  } catch {
    return text;
  }
}

export async function POST(request) {
  const { texts = [], to = "no" } = await request.json().catch(() => ({}));
  const lang = LANG[to] || "no";
  const list = texts.slice(0, 200).map((t) => String(t || ""));
  const out = new Array(list.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      while (next < list.length) {
        const i = next++;
        out[i] = await translateOne(list[i], lang);
      }
    })
  );
  return Response.json({ texts: out });
}
