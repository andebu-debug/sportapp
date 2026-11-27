// Enkel RSS/Atom-leser uten ekstra pakker.

function decode(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function stripHtml(str = "") {
  return decode(decode(str))
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block, names) {
  for (const name of names) {
    const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i");
    const m = block.match(re);
    if (m && m[1].trim()) return m[1].trim();
  }
  return "";
}

function attr(block, tagName, attrName, extra) {
  const re = new RegExp(`<${tagName}\\b[^>]*>`, "gi");
  const tags = block.match(re) || [];
  for (const t of tags) {
    if (extra && !extra.test(t)) continue;
    const m = t.match(new RegExp(`${attrName}\\s*=\\s*["']([^"']+)["']`, "i"));
    if (m) return decode(m[1]);
  }
  return "";
}

function findImage(block, html) {
  return (
    attr(block, "media:content", "url", /image|\.(jpe?g|png|webp)/i) ||
    attr(block, "media:content", "url") ||
    attr(block, "media:thumbnail", "url") ||
    attr(block, "enclosure", "url", /image/i) ||
    attr(block, "image", "href") ||
    (decode(decode(html)).match(/<img[^>]+src=["']([^"']+)["']/i) || [])[1] ||
    ""
  );
}

export function parseFeed(xml) {
  const blocks =
    xml.match(/<item\b[\s\S]*?<\/item>/gi) ||
    xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ||
    [];

  return blocks
    .map((b) => {
      const rawDesc = tag(b, ["description", "summary", "content:encoded", "content"]);
      let link = stripHtml(tag(b, ["link"]));
      if (!link || !/^https?:/.test(link)) {
        link = attr(b, "link", "href", /alternate|text\/html/i) || attr(b, "link", "href");
      }
      if (!link) link = stripHtml(tag(b, ["guid", "id"]));
      const date = stripHtml(tag(b, ["pubDate", "published", "updated", "dc:date"]));
      const time = Date.parse(date);
      let image = findImage(b, rawDesc);
      if (image.startsWith("//")) image = "https:" + image;
      return {
        title: stripHtml(tag(b, ["title"])),
        link,
        summary: stripHtml(rawDesc).slice(0, 260),
        image,
        time: Number.isNaN(time) ? null : time,
        raw: b.slice(0, 3000),
      };
    })
    .filter((i) => i.title && /^https?:/.test(i.link));
}
