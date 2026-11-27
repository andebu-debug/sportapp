// Tekstene i appen på norsk, svensk og engelsk.

export const LANGS = [
  { key: "no", flag: "🇳🇴", name: "Norsk" },
  { key: "sv", flag: "🇸🇪", name: "Svenska" },
  { key: "en", flag: "🇬🇧", name: "English" },
];

export const T = {
  no: {
    updated: "Oppdatert", openOnly: "bare åpne saker", auto: "oppdateres automatisk", refreshed: "Oppdatert",
    important: "Viktigst nå", latest: "Siste nytt", latestSrc: "Siste saker", front: "Forsiden", frontOf: "forsiden",
    loading: "Henter siste nytt…", none: "Fant ingen saker akkurat nå. Trykk ↻ for å prøve igjen.",
    error: "Fikk ikke hentet nyheter. Sjekk nettet og prøv igjen.",
    alsoOne: "Også omtalt i 1 annen kilde", alsoMany: (n) => `Også omtalt i ${n} andre kilder`,
    back: "← Tilbake", loadingArticle: "Laster saken…", lockedMsg: "Denne saken er låst for abonnenter.",
    readAt: (s) => `Les hele saken hos ${s} ↗`, openAt: (s) => `Åpne hos ${s} ↗`,
    translate: "Oversett til norsk", translating: "Oversetter…", original: "Vis original",
    translateTitles: "Oversett overskrifter", language: "Språk", isNew: "NY",
    now: "nå", min: "min", h: "t", yesterday: "i går", d: "d",
    sections: { norge: "Norge", sverige: "Sverige", verden: "Verden", rock: "Rock & Metal", alt: "Alt musikk", norden: "Norden", musikk: "Musikk", utland: "Utland", alle: "Alt", pl: "Premier League" },
    groupNordic: "🇳🇴🇸🇪 Fra norske og svenske aviser", groupIntl: "🌍 Fra utlandet",
  },
  sv: {
    updated: "Uppdaterad", openOnly: "bara öppna artiklar", auto: "uppdateras automatiskt", refreshed: "Uppdaterad",
    important: "Viktigast nu", latest: "Senaste nytt", latestSrc: "Senaste artiklar", front: "Startsidan", frontOf: "startsidan",
    loading: "Hämtar senaste nytt…", none: "Hittade inga artiklar just nu. Tryck ↻ för att försöka igen.",
    error: "Kunde inte hämta nyheter. Kolla nätet och försök igen.",
    alsoOne: "Även omnämnd i 1 annan källa", alsoMany: (n) => `Även omnämnd i ${n} andra källor`,
    back: "← Tillbaka", loadingArticle: "Laddar artikeln…", lockedMsg: "Den här artikeln är låst för prenumeranter.",
    readAt: (s) => `Läs hela artikeln hos ${s} ↗`, openAt: (s) => `Öppna hos ${s} ↗`,
    translate: "Översätt till svenska", translating: "Översätter…", original: "Visa original",
    translateTitles: "Översätt rubriker", language: "Språk", isNew: "NY",
    now: "nu", min: "min", h: "tim", yesterday: "igår", d: "d",
    sections: { norge: "Norge", sverige: "Sverige", verden: "Världen", rock: "Rock & Metal", alt: "All musik", norden: "Norden", musikk: "Musik", utland: "Utlandet", alle: "Allt", pl: "Premier League" },
    groupNordic: "🇳🇴🇸🇪 Från norska och svenska tidningar", groupIntl: "🌍 Från utlandet",
  },
  en: {
    updated: "Updated", openOnly: "open articles only", auto: "updates automatically", refreshed: "Updated",
    important: "Top stories", latest: "Latest news", latestSrc: "Latest stories", front: "Front page", frontOf: "front page",
    loading: "Fetching the latest news…", none: "No stories right now. Tap ↻ to try again.",
    error: "Could not fetch news. Check your connection and try again.",
    alsoOne: "Also covered by 1 other source", alsoMany: (n) => `Also covered by ${n} other sources`,
    back: "← Back", loadingArticle: "Loading story…", lockedMsg: "This story is for subscribers only.",
    readAt: (s) => `Read the full story at ${s} ↗`, openAt: (s) => `Open at ${s} ↗`,
    translate: "Translate to English", translating: "Translating…", original: "Show original",
    translateTitles: "Translate headlines", language: "Language", isNew: "NEW",
    now: "now", min: "min", h: "h", yesterday: "yesterday", d: "d",
    sections: { norge: "Norway", sverige: "Sweden", verden: "World", rock: "Rock & Metal", alt: "All music", norden: "Nordic", musikk: "Music", utland: "International", alle: "All", pl: "Premier League" },
    groupNordic: "🇳🇴🇸🇪 From Norwegian and Swedish papers", groupIntl: "🌍 From abroad",
  },
};
