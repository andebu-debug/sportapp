// Felles henting av nettsider, med riktig tegnsett (æøå) uansett side.

export const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

function decodeBody(buf, contentType = "") {
  const bytes = new Uint8Array(buf);
  let charset = (contentType.match(/charset=([\w-]+)/i) || [])[1];
  if (!charset) {
    const head = new TextDecoder("latin1").decode(bytes.slice(0, 3000));
    charset =
      (head.match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1] ||
      (head.match(/<\?xml[^>]+encoding=["']([\w-]+)/i) || [])[1] ||
      "utf-8";
  }
  try {
    return new TextDecoder(charset.toLowerCase()).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

export async function fetchText(url, { ms = 8000, revalidate = 120, accept } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Accept: accept || "text/html,application/xhtml+xml,application/rss+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "nb-NO,nb;q=0.9,sv;q=0.8,en;q=0.7",
      },
      redirect: "follow",
      signal: ctrl.signal,
      next: { revalidate },
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return decodeBody(await res.arrayBuffer(), res.headers.get("content-type") || "");
  } finally {
    clearTimeout(timer);
  }
}
