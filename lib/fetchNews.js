import { parseFeed } from "./rss";
import { SECTIONS } from "./config";
import { checkOpen, looksLockedInFeed, pageInfo } from "./article";
import { scrapeLinks } from "./scrape";
import { fetchText } from "./http";

const getText = (url, ms = 8000) => fetchText(url, { ms, revalidate: 120 });

async function tryFeed(url) {
  try {
    const items = parseFeed(await getText(url));
    return items.length ? items : null;
  } catch {
    return null;
  }
}

// Finner nyhetsstrømmen automatisk hvis adressen i listen ikke virker.
async function discover(domain) {
  const found = [];
  for (const home of [`https://www.${domain}/`, `https://${domain}/`]) {
    try {
      const html = await getText(home, 7000);
      const links = html.match(/<link[^>]+type=["']application\/(rss|atom)\+xml["'][^>]*>/gi) || [];
      for (const l of links) {
        const m = l.match(/href=["']([^"']+)["']/i);
        if (m && !/comments/i.test(m[1])) found.push(new URL(m[1].replace(/&amp;/g, "&"), home).href);
      }
      break;
    } catch {}
  }
  const base = `https://www.${domain}`;
  return [...found, `${base}/feed/`, `${base}/rss`, `${base}/rss.xml`, `${base}/feed`, `https://${domain}/feed/`];
}

// Hent sakene rett fra forsiden når det ikke finnes noen nyhetsstrøm.
async function scrapeSource(src) {
  const homes = [].concat(src.home || [`https://www.${src.domain}/`, `https://${src.domain}/`]);
  for (const home of homes) {
    try {
      const items = scrapeLinks(await getText(home, 8000), home, src);
      if (items.length >= 2) return items;
    } catch {}
  }
  return null;
}

async function loadSource(src) {
  let items = null;
  if (!src.scrape) {
    for (const url of [].concat(src.feed || [])) {
      items = await tryFeed(url);
      if (items) break;
    }
    if (!items) {
      for (const url of await discover(src.domain)) {
        items = await tryFeed(url);
        if (items) break;
      }
    }
  }
  let scraped = false;
  if (!items) {
    items = await scrapeSource(src);
    scraped = !!items;
  }
  if (items && src.match) {
    const re = new RegExp(src.match, "iu");
    items = items.filter((i) => re.test(i.link) || re.test(i.title));
  }
  if (!items || !items.length) return { ok: false, items: [] };
  return {
    ok: true,
    items: items.slice(0, 25).map((i, pos) => ({ ...i, pos, scraped, source: src.name, sourceId: src.id, boost: src.boost || 0, group: src.group || "" })),
  };
}

// Hent bilde, tid og ingress fra selve saken når nyhetsstrømmen mangler det.
async function enrich(items) {
  const need = items.filter((i) => i.pos < 12 && (!i.image || !i.time)).slice(0, 140);
  const info = await pool(need, 24, (i) => pageInfo(i.link));
  const now = Date.now();
  need.forEach((it, n) => {
    const p = info[n];
    if (p) {
      if (!it.image && p.image) it.image = p.image;
      if (!it.summary && p.summary) it.summary = p.summary.slice(0, 260);
      if (it.scraped && p.title && p.title.length > 8) it.title = p.title;
      if (!it.time && p.time) it.time = p.time;
      if (!it.time && p.day) {
        const today = new Date(p.day).toDateString() === new Date().toDateString();
        it.time = today ? now - (it.pos + 1) * 15 * 60000 : p.day + 12 * 3600000 - it.pos * 60000;
      }
    }
  });
  // Saker uten tid i det hele tatt: bruk rekkefølgen på siden
  items.forEach((it) => {
    if (!it.time && it.scraped) it.time = now - (it.pos + 1) * 30 * 60000;
  });
}

// Kjør mange sjekker samtidig, men ikke alle på en gang.
async function pool(list, size, fn) {
  const out = new Array(list.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < list.length) {
        const i = next++;
        out[i] = await fn(list[i]);
      }
    })
  );
  return out;
}

const STOP = new Set(
  "etter under over denne dette disse hadde skulle kunne mellom ikke eller være blitt mener sier svarer efter inte detta också kommer about after their there which would could being where while from with this that have what when will been into more than says said over news nyheter album single video watch listen release releases announce announces share shares tour".split(" ")
);
const words = (t) =>
  new Set(
    t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w.length > 4 && !STOP.has(w))
  );

// «Viktigst nå»: saker som ligger høyt hos kildene og som flere skriver om.
function rankImportant(items) {
  const now = Date.now();
  const sets = items.map((i) => words(i.title));
  return items
    .map((it, a) => {
      const others = new Set();
      items.forEach((o, b) => {
        if (o.sourceId === it.sourceId) return;
        let shared = 0;
        for (const w of sets[a]) if (sets[b].has(w)) shared++;
        if (shared >= 2) others.add(o.sourceId);
      });
      const ageH = it.time ? (now - it.time) / 3600000 : 12;
      const score = others.size * 4 + Math.max(0, 6 - it.pos) * 1.2 - Math.min(ageH, 24) * 0.5 + (it.boost || 0);
      return { ...it, alsoIn: others.size, score };
    })
    .sort((a, b) => b.score - a.score);
}

// Én sak per historie, og maks 2 fra samme kilde, så forsiden blir variert.
function pickTop(ranked, n) {
  const out = [];
  const perSrc = {};
  for (const it of ranked) {
    if (out.length >= n) break;
    if ((perSrc[it.sourceId] || 0) >= 2) continue;
    const w = words(it.title);
    const dup = out.some((o) => {
      const ow = words(o.title);
      let shared = 0;
      for (const x of w) if (ow.has(x)) shared++;
      return shared >= 2 && shared >= Math.min(w.size, ow.size) * 0.4;
    });
    if (dup) continue;
    out.push(it);
    perSrc[it.sourceId] = (perSrc[it.sourceId] || 0) + 1;
  }
  return out;
}

export async function getSection(key, onlySource) {
  const section = SECTIONS.find((s) => s.key === key) || SECTIONS[0];
  const sources = (onlySource ? section.sources.filter((s) => s.id === onlySource) : section.sources).filter((s) => !s.linkOnly);
  const results = await Promise.all(sources.map(loadSource));
  const byId = Object.fromEntries(sources.map((s) => [s.id, s]));

  // Fjern saker som allerede i nyhetsstrømmen er merket som pluss/låst.
  let items = results.flatMap((r) => r.items).filter((i) => !looksLockedInFeed(i, i.raw));

  // Bare kilder med betalingsmur (paywall: true i listen) blir sjekket sak for sak.
  const perSource = onlySource ? 25 : 12;
  items = items.filter((i) => i.pos < perSource);
  const toCheck = items.filter((i) => byId[i.sourceId]?.paywall);
  const res = await pool(toCheck, 24, (i) => checkOpen(i.link));
  const locked = new Set(toCheck.filter((_, n) => !res[n]).map((i) => i.link));
  items = items.filter((i) => !locked.has(i.link)).map(({ raw, ...rest }) => rest);
  await enrich(items);
  items = items.map(({ scraped, ...rest }) => rest);

  const seen = new Set();
  items = items.filter((i) => (seen.has(i.link) ? false : (seen.add(i.link), true)));

  const latest = [...items].sort((a, b) => (b.time || 0) - (a.time || 0));
  const important = onlySource ? [] : pickTop(rankImportant(items), 8);

  return {
    section: section.key,
    updated: Date.now(),
    sources: sources.map((s, i) => ({
      id: s.id,
      name: s.name,
      ok: results[i].ok,
      count: items.filter((x) => x.sourceId === s.id).length,
    })),
    important,
    latest,
  };
}
