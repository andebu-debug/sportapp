// Henter saker rett fra forsiden til et nettsted, for sider uten nyhetsstrøm (RSS).

function decode(str = "") {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}
const clean = (s = "") => decode(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

const SKIP = /\/(tag|tags|category|kategori|author|forfatter|page|side|search|sok|søk|kontakt|contact|om-oss|about|privacy|personvern|login|logg-inn|abonner|subscribe|annonse|advertise|feed|rss|wp-login|cart|shop)(\/|$)/i;

function imgFrom(html, base) {
  const tag = (html.match(/<img\b[^>]*>/i) || [])[0] || (html.match(/<source\b[^>]*>/i) || [])[0];
  let src = "";
  if (tag) {
    src =
      (tag.match(/\b(?:data-src|data-lazy-src|data-original|src)=["']([^"']+)["']/i) || [])[1] ||
      ((tag.match(/\bsrcset=["']([^"']+)["']/i) || [])[1] || "").split(/[\s,]+/)[0];
  }
  if (!src) src = (html.match(/background-image:\s*url\(['"]?([^'")]+)/i) || [])[1] || "";
  if (!src || src.startsWith("data:")) return "";
  try {
    return new URL(decode(src), base).href;
  } catch {
    return "";
  }
}

function looksLikeArticle(u, home) {
  if (u.hostname.replace(/^www\./, "") !== home.hostname.replace(/^www\./, "")) return false;
  const path = decodeURIComponent(u.pathname);
  if (path.length < 6 || SKIP.test(path)) return false;
  return /\d{4,}/.test(path) || /\.html?$/.test(path) || /[^/]*-[^/]*-[^/]*-/.test(path);
}

function titleFromSlug(u) {
  const last = decodeURIComponent(u.pathname).split("/").filter(Boolean).pop() || "";
  return last.replace(/\.html?$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
}

export function scrapeLinks(html, homeUrl, src = {}) {
  const home = new URL(homeUrl);
  const byUrl = new Map();
  const anchors = html.match(/<a\b[^>]*href=["'][^"'#]+["'][^>]*>[\s\S]*?<\/a>/gi) || [];

  for (const a of anchors) {
    const href = decode((a.match(/href=["']([^"'#]+)["']/i) || [])[1] || "");
    let u;
    try {
      u = new URL(href, home);
    } catch {
      continue;
    }
    if (src.pattern ? !new RegExp(src.pattern).test(u.href) : !looksLikeArticle(u, home)) continue;
    u.hash = "";
    const key = u.href;
    const text = clean(a) || clean((a.match(/title=["']([^"']+)["']/i) || [])[1] || "");
    const img = imgFrom(a, home);
    const cur = byUrl.get(key) || { link: key, title: "", image: "", order: byUrl.size };
    if (text.length > cur.title.length && text.length < 220) cur.title = text;
    if (!cur.image && img) cur.image = img;
    byUrl.set(key, cur);
  }

  return [...byUrl.values()]
    .map((i) => {
      const u = new URL(i.link);
      let title = i.title.length >= 15 ? i.title : titleFromSlug(u);
      let image = i.image;
      // Egen bilderegel for sider der bildet følger saksnummeret (f.eks. musikknyheter.no)
      if (!image && src.imageFromId) {
        const id = (u.pathname.match(/\/(\d{4,})\//) || [])[1];
        if (id) image = src.imageFromId.replace("{id}", id);
      }
      return { title, link: i.link, image, summary: "", time: null, order: i.order };
    })
    .filter((i) => i.title.length >= (src.pattern ? 3 : 12))
    .sort((a, b) => a.order - b.order)
    .slice(0, 30)
    .map(({ order, ...rest }) => rest);
}
