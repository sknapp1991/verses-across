import type { Metadata, Viewport } from "next";
import { Inter, Literata, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Hebrew, Source_Serif_4 } from "next/font/google";
import { STORAGE_KEY, THEME_INIT_SCRIPT } from "@/lib/theme-script";
import { SCRIPTURE_WORK_IDS } from "@/lib/catalog";
import { SITE_NAME, SITE_ORIGIN, SITE_SIDE, SITE_TAGLINE } from "@/lib/site";
import { resumeRuleJs } from "@/lib/simple-home";
import { MAX_TABS } from "@/lib/tab-kinds";
import { DomainMove } from "@/components/domain-move";
import { LinkHydration } from "@/components/link-hydration";
import { OfflineSupport } from "@/components/offline";
import { FeedbackHost } from "@/components/feedback-dialog";
import { CustomColoursHost } from "@/components/custom-colours";
import { NavSteps } from "@/components/nav-steps";
import { VisitCount } from "@/components/visit-count";
import { UiLangSync } from "@/i18n/use-t";
import "./globals.css";

// The two fonts of the first paint. `subsets` only chooses which files are PRELOADED (sent as `Link: rel=preload`
// headers before the page): every subset's @font-face is still in the CSS, so Cyrillic (the Synodal Bible) or latin-ext
// letters still get their file, fetched when it's on screen (next/font: find-font-files-in-css.js). Until Dec 3 six files were
// preloaded on every page (latin-ext and both Cyrillic sets too), competing with the page itself; now the two Latin ones.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const reading = Source_Serif_4({ variable: "--font-reading", subsets: ["latin"] });
// Literata (Dec 2), a serif drawn for long reading on screens, offered in the Font setting (settings.ts READER_FONTS):
// not preloaded, so only its small @font-face rules ship to everyone and the browser fetches the font file only when
// text is set in it (the reader chose it, or the Font buttons' "Aa" sample is on screen).
const literata = Literata({ variable: "--font-literata", subsets: ["latin", "latin-ext"], display: "swap", preload: false });
// Script-specific reading fonts: not preloaded, the browser fetches them only when that language is on screen.
const greek = Noto_Serif({ variable: "--font-greek", subsets: ["greek", "greek-ext"], preload: false });
const hebrew = Noto_Serif_Hebrew({ variable: "--font-hebrew", subsets: ["hebrew"], preload: false });
const arabic = Noto_Naskh_Arabic({ variable: "--font-arabic", subsets: ["arabic"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_TAGLINE,
  applicationName: SITE_NAME,
  // No main address (canonical) or og:url here: each indexed page sets its own (src/lib/page-meta.ts; "/" in
  // src/app/page.tsx). Until Dec 2 every page without one inherited "/", so noindex tools pointed at the home page.
  // Link previews (texts, chats, social): the image comes from app/opengraph-image.png.
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_TAGLINE,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_TAGLINE,
  },
  appleWebApp: { title: SITE_NAME, capable: true, statusBarStyle: "default" },
  // Google Search Console and Bing Webmaster Tools ownership (keep: removing them un-verifies the site).
  // (versesacross.com's; Library Across gets its own when it's added to Search Console.)
  ...(SITE_SIDE === "scriptures"
    ? { verification: { google: "3nW8X3kaJ6HidJ_6O0hgpA9djiA7-qqybFpv6DzR4Ik", other: { "msvalidate.01": "3A234127FCC4DA14DFBE86FE4E25CE77" } } }
    : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // The fallback only (no script): Classic's page colours by the device's light/dark. The pre-paint script adds a live
  // tag first in <head> with the chosen look's page colour, light or dark, and the theme sync keeps it in step
  // (src/lib/theme-color.ts).
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#15130f" },
  ],
};

// The tab-bar script below tests a saved tab with the same list as tabs.tsx (catalog.ts SCRIPTURE_WORK_IDS, tabOnThisSite).

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${reading.variable} ${literata.variable} ${greek.variable} ${hebrew.variable} ${arabic.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* The open-books tab bar (tabs.tsx) shows only once the saved settings are read, after the first paint, and
            pushed the whole page down as it appeared (layout shift). Same test as tabs.tsx, before the first paint:
            two or more of this site's books open (of the first MAX_TABS, tab-kinds.ts; a page tab saved by the Dec 9 build,
            "a:/…", "p:/…", "f:/…", is never a book) → <html data-tabs>, and its space is kept (globals.css).
            Also "/" (src/app/page.tsx, root-home.tsx): a reader who will be sent on to a chapter (Open on: where I left
            off, unset in Advanced, with a book open; or a #sync= / #group= link) → <html data-resume>, which hides the
            plain Home so it never flashes (simple-home.ts resumeRuleJs, tested against rootChoice; data-mode is set just
            before). And <html data-root-js>: the app will take over "/", so the plain Home's list of links is hidden
            (its space kept), so a phone doesn't see one set of links swap for another. If the app never starts (its
            script failed to load: an old browser, offline), both come off after 5 s, so the plain Home shows instead of a
            blank page (root-home.tsx marks <html data-root-up> once it runs). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})||"{}");var t=Array.isArray(s.tabs)?s.tabs.filter(function(x){return typeof x==="string"}).slice(0,${JSON.stringify(MAX_TABS)}):[];var S=${JSON.stringify(SCRIPTURE_WORK_IDS)},lib=${JSON.stringify(SITE_SIDE === "library")},n=0;for(var i=0;i<t.length;i++)if(!/^[apf]:/.test(t[i])&&(S.indexOf(t[i].split("/")[0])<0)===lib)n++;var D=document.documentElement;if(n>1)D.setAttribute("data-tabs","");if(location.pathname==="/"){D.setAttribute("data-root-js","");setTimeout(function(){if(!D.hasAttribute("data-root-up")){D.removeAttribute("data-root-js");D.removeAttribute("data-resume")}},5000);if(${resumeRuleJs("s", "n", 'D.getAttribute("data-mode")==="simple"')})D.setAttribute("data-resume","")}}catch(e){}})();`,
          }}
        />
        {/* Desktop Safari (older versions) keeps 100dvh at the size the window had when the page loaded, so after
            leaving full screen or resizing, the top bar and the bottom (Read aloud button) end up off screen. There
            the page height follows the real window height instead (--app-h, used by .h-app). Ticket 637f3496. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var u=navigator.userAgent;if(!/Safari\\//.test(u)||/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/.test(u)||navigator.maxTouchPoints>1)return;var d=document.documentElement;function f(){d.style.setProperty("--app-h",innerHeight+"px");if(d.scrollTop)d.scrollTop=0;if(document.body&&document.body.scrollTop)document.body.scrollTop=0}f();addEventListener("resize",f);addEventListener("pageshow",f)})();`,
          }}
        />
        {/* Android / Chrome: keep the "install this app" offer for the Add to Home Screen card (install-app.tsx). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__vaInstall=e;dispatchEvent(new Event("va-bip"))});`,
          }}
        />
      </head>
      <body className="overflow-hidden">
        {/* the interface language (i18n/use-t.tsx; English unless this device opted in with ?ui=es) */}
        <UiLangSync />
        <LinkHydration />
        <DomainMove />
        <OfflineSupport />
        <NavSteps />
        <VisitCount />
        {children}
        <FeedbackHost />
        <CustomColoursHost />
      </body>
    </html>
  );
}
