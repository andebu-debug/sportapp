// ======= HER STYRER DU APPEN =======
// Vil du legge til eller fjerne en kilde? Endre listen under.
// domain = nettadressen. feed = nyhetsstrømmen. match = bare saker der lenken/tittelen passer (f.eks. "/sport/").
// paywall: true = avisen låser noen saker, så appen sjekker og viser bare åpne.

export const APP = {
  name: "Sport",
  tagline: "Siste sportsnytt – fotball først",
  tagline_sv: "Senaste sportnytt – fotboll först",
  tagline_en: "Latest sports news – football first",
  emoji: "⚽",
  accent: "#d7141c",
};

const NORDEN = [
    { id: "vgsport", name: "VG Sport", domain: "vg.no", color: "#d6001c", feed: ["https://www.vg.no/rss/feed/?categories=1072", "https://www.vg.no/rss/feed"], match: "/sport/", paywall: true, lang: "no" },
  { id: "nrksport", name: "NRK Sport", domain: "nrk.no", color: "#0b0b0b", feed: ["https://www.nrk.no/sport/fotball/toppsaker.rss", "https://www.nrk.no/sport/toppsaker.rss"], lang: "no" },
  { id: "tv2sport", name: "TV 2 Sport", domain: "tv2.no", color: "#2b2b90", feed: ["https://www.tv2.no/rss/sport/fotball", "https://www.tv2.no/rss/sport"], match: "sport|fotball", lang: "no" },
  { id: "dbsport", name: "Dagbladet Sport", domain: "dagbladet.no", color: "#e2001a", feed: ["https://www.dagbladet.no/sport?lab_viewport=rss", "https://www.dagbladet.no/?lab_viewport=rss"], match: "/sport/", paywall: true, lang: "no" },
  { id: "nasport", name: "Nettavisen Sport", domain: "nettavisen.no", color: "#e4002b", feed: ["https://www.nettavisen.no/service/rich-rss?tag=sport", "https://www.nettavisen.no/service/rich-rss"], match: "/sport/|/fotball/", paywall: true, lang: "no" },
  { id: "fotballno", name: "Fotball.no", domain: "fotball.no", color: "#00205b", feed: ["https://www.fotball.no/rss", "https://www.fotball.no/feed"], lang: "no" },
  // Sverige
  { id: "sportbladet", name: "Sportbladet", domain: "aftonbladet.se", color: "#e3000b", feed: ["https://rss.aftonbladet.se/rss2/small/pages/sections/sportbladet/fotboll/", "https://rss.aftonbladet.se/rss2/small/pages/sections/sportbladet/"], paywall: true, lang: "sv" },
  { id: "expressensport", name: "Expressen Sport", domain: "expressen.se", color: "#e2001a", feed: ["https://feeds.expressen.se/fotboll/", "https://feeds.expressen.se/sport/"], paywall: true, lang: "sv" },
  { id: "svtsport", name: "SVT Sport", domain: "svt.se", color: "#1b1b1b", feed: ["https://www.svt.se/sport/fotboll/rss.xml", "https://www.svt.se/sport/rss.xml"], lang: "sv" },
  { id: "fotbollskanalen", name: "Fotbollskanalen", domain: "fotbollskanalen.se", color: "#0a6e3c", feed: ["https://www.fotbollskanalen.se/rss/", "https://www.fotbollskanalen.se/rss/nyheter/"], lang: "sv" },
];

const UTLAND = [
  { id: "skyfootball", name: "Sky Sports Football", domain: "skysports.com", color: "#0b3d91", feed: "https://www.skysports.com/rss/12040", lang: "en" },
  { id: "skypl", name: "Sky Sports Premier League", domain: "skysports.com", color: "#3d195b", feed: "https://www.skysports.com/rss/11661", lang: "en" },
  { id: "bbcfootball", name: "BBC Sport Football", domain: "bbc.co.uk", color: "#ffd230", feed: "https://feeds.bbci.co.uk/sport/football/rss.xml", lang: "en" },
  { id: "bbcpl", name: "Premier League (BBC)", domain: "bbc.co.uk", color: "#3d195b", feed: "https://feeds.bbci.co.uk/sport/football/premier-league/rss.xml", lang: "en" },
  { id: "guardianfootball", name: "Guardian Football", domain: "theguardian.com", color: "#052962", feed: "https://www.theguardian.com/football/rss", lang: "en" },
  { id: "espnfc", name: "ESPN FC", domain: "espn.com", color: "#cc0000", feed: "https://www.espn.com/espn/rss/soccer/news", lang: "en" },
  { id: "goal", name: "Goal.com", domain: "goal.com", color: "#111", feed: ["https://www.goal.com/feeds/en/news", "https://www.goal.com/en/feeds/news"], lang: "en" },
  { id: "independentfootball", name: "The Independent Football", domain: "independent.co.uk", color: "#e2001a", feed: "https://www.independent.co.uk/sport/football/rss", lang: "en" },
  { id: "football365", name: "Football365", domain: "football365.com", color: "#e30613", feed: "https://www.football365.com/feed", lang: "en" },
  { id: "talksport", name: "talkSPORT", domain: "talksport.com", color: "#e4002b", feed: ["https://talksport.com/football/feed/", "https://talksport.com/feed/"], lang: "en" },
  { id: "mirrorfootball", name: "Mirror Football", domain: "mirror.co.uk", color: "#e2001a", feed: "https://www.mirror.co.uk/sport/football/?service=rss", lang: "en" },
  { id: "uefa", name: "UEFA", domain: "uefa.com", color: "#00205b", feed: ["https://www.uefa.com/rssfeed/news/rss.xml", "https://www.uefa.com/rssfeed/uefachampionsleague/rss.xml"], lang: "en" },
];

// Premier League: lag, spillere og ord som betyr at saken handler om engelsk toppfotball
const PL = "(?<![\\p{L}])(premier league|premier leagues|engelsk fotball|engelska ligan|arsenal|aston villa|bournemouth|brentford|brighton|burnley|chelsea|crystal palace|everton|fulham|leeds|liverpool|manchester city|man city|manchester united|man united|man utd|newcastle|nottingham|sunderland|tottenham|spurs|west ham|wolves|wolverhampton|leicester|southampton|ipswich|haaland|ødegaard|odegaard|strand larsen|bobb|gyökeres|gyokeres|isak|kulusevski|elanga|lindelöf|bergvall|guardiola|arteta|arne slot|amorim|maresca|postecoglou)(?![\\p{L}])";
const nordic = (src, extra = {}) => ({ ...src, id: src.id + "-pl", match: PL, boost: 6, group: "nordic", ...extra });

const PREMIER = [
  ...NORDEN.map((s) => nordic(s)),
  { id: "skypl2", name: "Sky Sports Premier League", domain: "skysports.com", color: "#3d195b", feed: "https://www.skysports.com/rss/11661", lang: "en", group: "intl" },
  { id: "bbcpl2", name: "Premier League (BBC)", domain: "bbc.co.uk", color: "#3d195b", feed: "https://feeds.bbci.co.uk/sport/football/premier-league/rss.xml", lang: "en", group: "intl" },
  { id: "guardianpl", name: "Guardian Premier League", domain: "theguardian.com", color: "#052962", feed: "https://www.theguardian.com/football/premierleague/rss", lang: "en", group: "intl" },
  { id: "football365pl", name: "Football365", domain: "football365.com", color: "#e30613", feed: "https://www.football365.com/feed", match: PL, lang: "en", group: "intl" },
  { id: "espnpl", name: "ESPN FC", domain: "espn.com", color: "#cc0000", feed: "https://www.espn.com/espn/rss/soccer/news", match: PL, lang: "en", group: "intl" },
  { id: "talksportpl", name: "talkSPORT", domain: "talksport.com", color: "#e4002b", feed: ["https://talksport.com/football/premier-league/feed/", "https://talksport.com/football/feed/"], match: PL, lang: "en", group: "intl" },
];

export const SECTIONS = [
  { key: "norden", label: "Norden", emoji: "🇳🇴", lang: "no", sources: NORDEN },
  { key: "utland", label: "Utland", emoji: "🌍", lang: "en", sources: UTLAND },
  { key: "alle", label: "Alt", emoji: "⚽", lang: "no", menuFrontOnly: true, sources: [...NORDEN, ...UTLAND] },
  { key: "pl", label: "Premier League", emoji: "🦁", lang: "no", splitGroups: true, sources: PREMIER },
];
