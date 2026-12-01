/**
 * Bot user agents and referrers, copied from Dub (AGPL-3.0):
 * https://github.com/dubinc/dub/blob/main/apps/web/lib/middleware/utils/bots-list.ts
 */
export const UA_BOTS = [
  // generic bot UA name patterns
  "bot", // most bots
  "crawler", // most crawlers
  "spider", // most spiders
  "http", // HTTP clients and libraries (e.g., Apache-HttpClient, Go-http-client, etc.)
  "scraper", // most scrapers
  "fetch", // most fetch libraries
  "curl", // most curl libraries
  "wget", // most wget libraries
  "python", // most python libraries
  "node", // most node libraries – e.g. node-fetch/1.0 (+https://github.com/bitinn/node-fetch)
  "ruby", // most ruby libraries

  "chatgpt", // ChatGPT
  "bluesky", // Bluesky crawler
  "facebookexternalhit", // Facebook crawler
  "meta-externalagent", // Meta external agent
  "meta-externalads", // Meta external ads
  "meta-externalfetcher", // Meta external fetcher
  "meta-webindexer", // Meta web indexer
  "thirdLandingPageFeInfra", // TikTok preloader (https://ads.tiktok.com/help/article/preloading-web-content)
  "WhatsApp", // WhatsApp crawler
  "google", // Google crawler
  "baidu", // Baidu crawler
  "bing", // Bing crawler
  "msn", // MSN crawler
  "duckduckbot", // DuckDuckGo crawler
  "teoma", // Teoma crawler
  "slurp", // Slurp crawler
  "yandex", // Yandex crawler
  "MetaInspector", // metatags.io
  "iframely", // https://iframely.com/docs/about (used by Notion, Linear)
  "HeadlessChrome", // headless chrome

  // new
  "ia_archiver",
  "Sogou",
  "SkypeUriPreview",
  "vkShare",
  "Slackbot",
  "Tumblr",
  "FeedBurner",
  "upptime",
  "Hyperping",
  "cron-job",
  "InternetMeasurement",
  "HostTracker",
  "Expanse", // Expanse (Palo Alto Networks)

  // AI bots
  "anthropic-ai", // Anthropic AI
  "Claude-Web", // Claude AI
  "Applebot-Extended", // Applebot Extended
  "perplexity", // Perplexity AI
  "Omigili", // Omigili
  "timpi", // Timpi.io

  // bots detected by Vercel
  "ShortLinkTranslate",

  // Additional legitimate crawlers from user-agents.net/bots
  "BingPreview", // Bing link preview
  "facebookcatalog", // Facebook catalog crawler
  "Embedly", // Embedly link preview
  "Scrapy", // Scrapy web scraping framework
  "axios", // axios HTTP client library
  "Guzzle", // PHP Guzzle HTTP client
  "Postman", // Postman API client
  "Insomnia", // Insomnia REST client
  "Newman", // Newman (Postman CLI runner)
  "Qwantify", // Qwant search engine
  "Wayback", // Wayback Machine
  "heritrix", // Heritrix web crawler
  "nutch", // Apache Nutch
  "seokicks", // SEOkicks robot
  "sistrix", // Sistrix crawler
  "searchmetrics", // Searchmetrics
  "linkdex", // Linkdex
  "opensiteexplorer", // Open Site Explorer
  "spyfu", // SpyFu
  "serpstat", // Serpstat
  "cognitiveseo", // CognitiveSEO
  "seobility", // Seobility
  "seositecheckup", // SeoSiteCheckup
  "woorank", // WooRank
  "gtmetrix", // GTmetrix
  "pingdom", // Pingdom
  "statuscake", // StatusCake
  "site24x7", // Site24x7
  "monitis", // Monitis
  "gomez", // Gomez
  "neustar", // Neustar
  "catchpoint", // Catchpoint
  "webpagetest", // WebPageTest
  "speedcurve", // SpeedCurve
  "dareboost", // Dareboost
  "yellowlab", // YellowLab Tools
  "linkchecker", // link checkers
  "deadlinkchecker", // dead link checker
  "brokenlinkcheck", // broken link checker
  "xenu", // Xenu link checker
  "scrutiny", // Scrutiny link checker
  "powermapper", // PowerMapper
  "siteimprove", // Siteimprove
  "monsido", // Monsido
];

export const REFERRER_BOTS = [
  "url.emailprotection.link",
  "urlsand.com", // whysecurity.urlsand.com, alpitour.urlsand.com
  "statics.teams.cdn.office.net",
  "security-za.m.mimecastprotect.com",
  "deref-mail.com",
  "deref-gmx.com",
];
