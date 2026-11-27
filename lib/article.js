// Henter en artikkelside, sjekker om den er låst, og trekker ut teksten.

import { fetchText } from "./http";

function decode(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}
const clean = (s) => decode(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

export async function getHtml(url, timeoutMs = 6000) {
  return fetchText(url, { ms: timeoutMs, revalidate: 3600 });
}

// Bare tydelige tegn på at en sak er låst for abonnenter teller.
export function isLocked(html) {
  return (
    /"isAccessibleForFree"\s*:\s*("?false"?|"False")/i.test(html) ||
    /<meta[^>]+(article:content_tier|content-tier)[^>]+content=["'](locked|premium|subscriber)/i.test(html) ||
    /<meta[^>]+content=["'](locked|premium)["'][^>]+(article:content_tier)/i.test(html)
  );
}

// Tegn i selve nyhetsstrømmen (tittel/kategori/lenke) som betyr pluss-sak.
export function looksLockedInFeed(item, rawBlock = "") {
  const text = `${item.title} ${rawBlock}`;
  return (
    /(VG\+|DB\+|\bPluss\b|\bPremium\b|\bAbonnent|\bPlus-artikkel|\bFor abonnenter)/i.test(text) ||
    /<category[^>]*>\s*(<!\[CDATA\[)?\s*(pluss|plus|premium|\+)\s*(\]\]>)?\s*<\/category>/i.test(rawBlock) ||
    /\/(plus|premium|pluss)\//i.test(item.link)
  );
}

function jsonLdBodies(html) {
  const out = [];
  const blocks = html.match(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const b of blocks) {
    try {
      const json = JSON.parse(b.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, ""));
      const list = [].concat(json["@graph"] || json);
      for (const j of list) if (j && typeof j.articleBody === "string") out.push(j.articleBody);
    } catch {}
  }
  return out;
}

function meta(html, prop) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, "i");
  const m = html.match(re) || html.match(re2);
  return m ? decode(m[1]) : "";
}

export function extract(html) {
  const title = meta(html, "og:title") || clean((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const image = meta(html, "og:image");
  const lead = meta(html, "og:description") || meta(html, "description");

  // 1) Strukturert tekst fra avisen (best)
  const ld = jsonLdBodies(html).sort((a, b) => b.length - a.length)[0];
  let blocks = [];
  if (ld && ld.length > 400) {
    blocks = decode(ld).split(/\n+/).map((s) => s.trim()).filter(Boolean).map((t) => ({ type: "p", text: t }));
  }

  // 2) Ellers: avsnitt inne i <article>, eller hele siden
  if (!blocks.length) {
    let scope = (html.match(/<article\b[\s\S]*?<\/article>/gi) || []).sort((a, b) => b.length - a.length)[0] || html;
    scope = scope
      .replace(/<(script|style|noscript|figure|figcaption|aside|nav|footer|form|button)\b[\s\S]*?<\/\1>/gi, " ");
    const parts = scope.match(/<(p|h2|h3|li)\b[^>]*>[\s\S]*?<\/\1>/gi) || [];
    for (const p of parts) {
      const type = /^<h/i.test(p) ? "h" : "p";
      const text = clean(p);
      if (type === "h" ? text.length > 3 && text.length < 160 : text.length > 50) blocks.push({ type, text });
    }
  }

  // fjern duplikater og vanlige "les også"-linjer
  const seen = new Set();
  blocks = blocks.filter((b) => {
    if (seen.has(b.text) || /^(les også|les mer|annonse|abonner|del artikkelen|publisert)/i.test(b.text)) return false;
    seen.add(b.text);
    return true;
  });

  const words = blocks.reduce((n, b) => n + b.text.split(" ").length, 0);
  return { title, image, lead, blocks, words };
}

// Er saken åpen? Hvis vi ikke får sjekket, viser vi den likevel.
export async function checkOpen(url) {
  try {
    const html = await getHtml(url, 5000);
    return !isLocked(html);
  } catch {
    return true;
  }
}

// Tidspunkt fra en artikkelside (mange forskjellige måter avisene skriver det på).
function findTime(html) {
  const cands = [
    meta(html, "article:published_time"),
    meta(html, "og:article:published_time"),
    meta(html, "pubdate"),
    meta(html, "date"),
    (html.match(/"datePublished"\s*:\s*"([^"]+)"/) || [])[1],
    (html.match(/<time[^>]+datetime=["']([^"']+)["']/i) || [])[1],
  ];
  for (const c of cands) {
    const t = c && Date.parse(c);
    if (t) return { time: Math.min(t, Date.now()), day: null };
  }
  // Norsk/svensk dato: 27.11.2026 (ev. med klokkeslett 14:30)
  const m = html.replace(/<[^>]*>/g, " ").match(/\b(\d{1,2})\.(\d{1,2})\.(20\d\d)(?:[^\d]{1,8}(\d{1,2})[:.](\d{2}))?/);
  if (m) {
    if (m[4]) return { time: Math.min(new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime(), Date.now()), day: null };
    return { time: null, day: new Date(+m[3], +m[2] - 1, +m[1]).getTime() }; // bare dato, uten klokkeslett
  }
  return { time: null, day: null };
}

// Bilde, tittel, ingress og tid fra selve saken – brukes når nyhetsstrømmen mangler noe.
export async function pageInfo(url) {
  try {
    const html = await getHtml(url, 5000);
    let image = meta(html, "og:image") || meta(html, "twitter:image");
    if (image && image.startsWith("/")) image = new URL(image, url).href;
    return {
      image,
      title: meta(html, "og:title"),
      summary: meta(html, "og:description") || meta(html, "description"),
      ...findTime(html),
    };
  } catch {
    return null;
  }
}
