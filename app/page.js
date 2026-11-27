"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { APP, SECTIONS } from "../lib/config";
import { LANGS, T } from "../lib/i18n";

const REFRESH_MS = 2 * 60 * 1000; // oppdaterer seg selv hvert 2. minutt
const LOCALE = { no: "nb-NO", sv: "sv-SE", en: "en-GB" };

const allSources = SECTIONS.flatMap((s) => s.sources.map((x) => ({ ...x, sectionLang: s.lang })));
const srcById = Object.fromEntries(allSources.map((s) => [s.id, s]));
const srcLang = (id) => srcById[id]?.lang || srcById[id]?.sectionLang || "no";

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};

function timeAgo(t, tx) {
  if (!t) return "";
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return tx.now;
  if (m < 60) return `${m} ${tx.min}`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ${tx.h}`;
  const d = Math.round(h / 24);
  return d === 1 ? tx.yesterday : `${d} ${tx.d}`;
}
const isNew = (t) => t && Date.now() - t < 20 * 60 * 1000;

async function translate(texts, to) {
  const res = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ texts, to }),
  });
  return (await res.json()).texts;
}

function Logo({ id, size = 26 }) {
  const s = srcById[id];
  const [bad, setBad] = useState(false);
  if (!s) return null;
  if (bad)
    return (
      <span className="logo-fb" style={{ width: size, height: size, background: s.color }}>
        {s.name.replace(/^(The|Göteborgs) /, "").slice(0, 2)}
      </span>
    );
  return (
    <img className="logo-img" width={size} height={size} alt=""
      src={`https://www.google.com/s2/favicons?domain=${s.domain}&sz=64`} onError={() => setBad(true)} />
  );
}

function Pic({ src, className }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return null;
  return <img className={className} src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} />;
}

export default function Home() {
  const [tab, setTab] = useState(SECTIONS[0].key);
  const [source, setSource] = useState(""); // tom = forsiden
  const [cache, setCache] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState(false);
  const [reading, setReading] = useState(null);
  const [article, setArticle] = useState(null);
  const [articleTr, setArticleTr] = useState(null);
  const [trBusy, setTrBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  const [lang, setLang] = useState("no");
  const [trTitles, setTrTitles] = useState(false);
  const [tmap, setTmap] = useState({});
  const [, tick] = useState(0);

  const tx = T[lang];
  const key = `${tab}|${source}`;
  const data = cache[key];
  const section = SECTIONS.find((s) => s.key === tab);
  const secLabel = (s) => tx.sections[s.key] || s.label;

  // Husk språkvalget på denne enheten
  useEffect(() => {
    setLang(store.get("lang", "no"));
    setTrTitles(store.get("trTitles", false));
    // Vis sakene fra sist med en gang, mens nye hentes i bakgrunnen
    const saved = store.get("savedNews", null);
    if (saved) setCache((c) => ({ ...saved, ...c }));
  }, []);
  const chooseLang = (l) => {
    setLang(l);
    store.set("lang", l);
    setArticleTr(null);
  };
  const toggleTrTitles = () => {
    setTrTitles((v) => {
      store.set("trTitles", !v);
      return !v;
    });
  };

  const load = useCallback(async (t, src, quiet) => {
    if (!quiet) setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/news?section=${t}&source=${src}`, { cache: "no-store" });
      const json = await res.json();
      setCache((c) => {
        const next = { ...c, [`${t}|${src}`]: json };
        // Husk forsidene (ikke hver enkelt kilde) til neste gang appen åpnes
        const keep = {};
        for (const k of Object.keys(next)) if (k.endsWith("|")) keep[k] = next[k];
        store.set("savedNews", keep);
        return next;
      });
      if (quiet) {
        setFlash(true);
        setTimeout(() => setFlash(false), 2500);
      }
    } catch {
      if (!quiet) setError("error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(tab, source, !!cache[key]);
    const t = setInterval(() => load(tab, source, true), REFRESH_MS);
    const c = setInterval(() => tick((n) => n + 1), 30000);
    const onFocus = () => document.visibilityState === "visible" && load(tab, source, true);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(t);
      clearInterval(c);
      document.removeEventListener("visibilitychange", onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Oversett overskrifter som er på et annet språk enn det du har valgt
  useEffect(() => {
    if (!trTitles || !data) return;
    const all = [...(data.important || []), ...data.latest];
    const todo = all.filter((i) => srcLang(i.sourceId) !== lang && !tmap[`${lang}|${i.link}`]).slice(0, 80);
    if (!todo.length) return;
    let stop = false;
    translate(todo.flatMap((i) => [i.title, i.summary || ""]), lang)
      .then((out) => {
        if (stop || !out) return;
        setTmap((m) => {
          const n = { ...m };
          todo.forEach((i, k) => (n[`${lang}|${i.link}`] = { title: out[k * 2], summary: out[k * 2 + 1] }));
          return n;
        });
      })
      .catch(() => {});
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trTitles, data, lang]);

  const show = (i) => {
    const tr = trTitles && srcLang(i.sourceId) !== lang && tmap[`${lang}|${i.link}`];
    return tr ? { ...i, title: tr.title || i.title, summary: tr.summary || i.summary } : i;
  };

  // Tilbake-knappen på mobilen lukker saken / menyen
  useEffect(() => {
    const onPop = () => {
      setReading(null);
      setMenu(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const openItem = async (item) => {
    history.pushState({ r: 1 }, "");
    setReading(item);
    setArticle(null);
    setArticleTr(null);
    try {
      const res = await fetch(`/api/article?url=${encodeURIComponent(item.link)}`);
      setArticle(await res.json());
    } catch {
      setArticle({ error: true });
    }
  };
  const closeItem = () => history.back();

  const translateArticle = async () => {
    if (articleTr) return setArticleTr(null); // vis original igjen
    setTrBusy(true);
    try {
      const blocks = article?.blocks?.length > 2 ? article.blocks : [];
      const texts = [article?.title || reading.title, article?.lead || reading.summary || "", ...blocks.map((b) => b.text)];
      const out = await translate(texts, lang);
      setArticleTr({
        title: out[0],
        lead: out[1],
        blocks: blocks.map((b, n) => ({ ...b, text: out[n + 2] })),
      });
    } catch {}
    setTrBusy(false);
  };

  const pick = (secKey, srcId) => {
    setTab(secKey);
    setSource(srcId);
    setMenu(false);
    window.scrollTo({ top: 0 });
  };

  const latest = useMemo(() => {
    if (!data) return [];
    const top = new Set((data.important || []).map((i) => i.link));
    return data.latest.filter((i) => !top.has(i.link));
  }, [data]);

  const heading = source ? srcById[source]?.name : `${section.emoji} ${secLabel(section)}`;
  const curLang = LANGS.find((l) => l.key === lang);
  const nextLang = LANGS[(LANGS.indexOf(curLang) + 1) % LANGS.length];
  const tagline = APP[`tagline_${lang}`] || APP.tagline;

  // Lesevisning: original eller oversatt
  const full = article?.blocks?.length > 2;
  const rTitle = articleTr?.title || article?.title || reading?.title;
  const rLead = articleTr?.lead || (full ? article?.lead : reading?.summary);
  const rBlocks = articleTr?.blocks?.length ? articleTr.blocks : full ? article.blocks : [];

  return (
    <>
      <div className="credit">Wåle Production 2026</div>
      <header className="bar">
        <button className="burger" onClick={() => setMenu(true)} aria-label="Meny">
          <span /><span /><span />
        </button>
        <div className="title" onClick={() => pick(tab, "")}>
          <span className="appicon">{APP.emoji}</span> {APP.name}
        </div>
        <div className="barright">
          <button className="langbtn" onClick={() => chooseLang(nextLang.key)} title={tx.language}>
            {curLang.flag}
          </button>
          <button className={"refresh" + (loading ? " spin" : "")} onClick={() => load(tab, source)} aria-label="↻">
            ↻
          </button>
        </div>
      </header>

      {SECTIONS.length > 1 && (
        <nav className="tabs" style={{ gridTemplateColumns: `repeat(${SECTIONS.length}, 1fr)` }}>
          {SECTIONS.map((s) => (
            <button key={s.key} className={s.key === tab ? "on" : ""} onClick={() => pick(s.key, "")}>
              {s.emoji} {secLabel(s)}
            </button>
          ))}
        </nav>
      )}

      <main>
        <div className="headrow">
          {source && <Logo id={source} size={30} />}
          <h1>{heading}</h1>
          {source && (
            <button className="back" onClick={() => pick(tab, "")}>
              ← {tx.front}
            </button>
          )}
        </div>
        <p className="meta">
          {data ? (
            <>
              {tx.updated} {new Date(data.updated).toLocaleTimeString(LOCALE[lang], { hour: "2-digit", minute: "2-digit" })} · {tx.openOnly} · {tx.auto}
            </>
          ) : (
            tx.loading
          )}
          {flash && <span className="flash"> ✓ {tx.refreshed}</span>}
        </p>

        {error && <p className="msg">{tx.error}</p>}
        {!data && !error && <div className="skeleton">{Array.from({ length: 6 }).map((_, i) => <div key={i} />)}</div>}

        {data && !source && data.important?.length > 0 && (
          <>
            <h2 className="label">🔥 {tx.important}</h2>
            <section className="top">
              {data.important.map(show).map((i, n) => (
                <button key={i.link} className={"tcard" + (n === 0 ? " hero" : "")} onClick={() => openItem(i)}>
                  <Pic src={i.image} />
                  <div className="tbody">
                    <div className="src">
                      <Logo id={i.sourceId} size={16} /> {i.source}
                      {isNew(i.time) && <b className="new">{tx.isNew}</b>}
                      <span className="when">{timeAgo(i.time, tx)}</span>
                    </div>
                    <h3>{i.title}</h3>
                    {n === 0 && i.summary && <p>{i.summary}</p>}
                    {i.alsoIn > 0 && <span className="also">{i.alsoIn === 1 ? tx.alsoOne : tx.alsoMany(i.alsoIn)}</span>}
                  </div>
                </button>
              ))}
            </section>
          </>
        )}

        {data && (
          <>
            {(section.splitGroups && !source
              ? [
                  { title: tx.groupNordic, list: latest.filter((i) => i.group === "nordic") },
                  { title: tx.groupIntl, list: latest.filter((i) => i.group !== "nordic") },
                ]
              : [{ title: source ? tx.latestSrc : `🕒 ${tx.latest}`, list: latest }]
            ).map((grp) => (grp.list.length === 0 && section.splitGroups && !source ? null : (
            <div key={grp.title}>
            <h2 className="label">{grp.title}</h2>
            <section className="list">
              {grp.list.map(show).map((i) => (
                <button key={i.link} className="row" onClick={() => openItem(i)}>
                  <div className="rbody">
                    <div className="src">
                      <Logo id={i.sourceId} size={16} /> {i.source}
                      {isNew(i.time) && <b className="new">{tx.isNew}</b>}
                      <span className="when">{timeAgo(i.time, tx)}</span>
                    </div>
                    <h3>{i.title}</h3>
                  </div>
                  <Pic src={i.image} />
                </button>
              ))}
            </section>
            </div>
            )))}
            {latest.length === 0 && !data.important?.length && <p className="msg">{tx.none}</p>}
          </>
        )}
      </main>

      {/* SIDEMENY */}
      <div className={"shade" + (menu ? " show" : "")} onClick={() => setMenu(false)} />
      <aside className={"drawer" + (menu ? " open" : "")}>
        <div className="dhead">
          <span className="appicon">{APP.emoji}</span>
          <div>
            <b>{APP.name}</b>
            <small>{tagline}</small>
          </div>
        </div>
        <div className="langrow">
          {LANGS.map((l) => (
            <button key={l.key} className={l.key === lang ? "on" : ""} onClick={() => chooseLang(l.key)}>
              {l.flag} {l.name}
            </button>
          ))}
        </div>
        <label className="trrow">
          <input type="checkbox" checked={trTitles} onChange={toggleTrTitles} /> {tx.translateTitles}
        </label>
        {SECTIONS.map((s) => (
          <div key={s.key}>
            <button className={"ditem home" + (tab === s.key && !source ? " on" : "")} onClick={() => pick(s.key, "")}>
              <span className="emoji">{s.emoji}</span> {SECTIONS.length > 1 ? `${secLabel(s)} – ${tx.frontOf}` : tx.front}
            </button>
            {!s.menuFrontOnly && s.sources.map((x) => {
              const st = cache[`${s.key}|`]?.sources?.find((y) => y.id === x.id);
              if (x.linkOnly)
                return (
                  <a key={x.id} className="ditem" href={x.linkOnly} target="_blank" rel="noopener noreferrer">
                    <Logo id={x.id} size={26} />
                    <span>{x.name}</span>
                    <small>↗</small>
                  </a>
                );
              return (
                <button key={x.id} className={"ditem" + (source === x.id && tab === s.key ? " on" : "")} onClick={() => pick(s.key, x.id)}>
                  <Logo id={x.id} size={26} />
                  <span>{x.name}</span>
                  {st && <small className={st.count ? "" : "zero"}>{st.count}</small>}
                </button>
              );
            })}
          </div>
        ))}
      </aside>

      {/* LESEVISNING */}
      {reading && (
        <div className="reader">
          <div className="rbar">
            <button onClick={closeItem}>{tx.back}</button>
            <span><Logo id={reading.sourceId} size={18} /> {reading.source}</span>
          </div>
          <article className="rcontent">
            {srcLang(reading.sourceId) !== lang && article && !article.locked && (
              <button className="trbtn" onClick={translateArticle} disabled={trBusy}>
                🌐 {trBusy ? tx.translating : articleTr ? tx.original : tx.translate}
              </button>
            )}
            <h1>{rTitle}</h1>
            <div className="rmeta">
              {reading.time &&
                new Date(reading.time).toLocaleString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
            </div>
            <Pic className="rimg" src={article?.image || reading.image} />
            {!article && <p className="msg">{tx.loadingArticle}</p>}
            {article?.locked && <p className="msg">{tx.lockedMsg}</p>}
            {rLead && <p className="lead">{rLead}</p>}
            {rBlocks.map((b, n) => (b.type === "h" ? <h2 key={n}>{b.text}</h2> : <p key={n}>{b.text}</p>))}
            {article && !full && (
              <a className="bigbtn" href={reading.link} target="_blank" rel="noopener noreferrer">
                {tx.readAt(reading.source)}
              </a>
            )}
            <div className="rfoot">
              <a href={reading.link} target="_blank" rel="noopener noreferrer">{tx.openAt(reading.source)}</a>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
