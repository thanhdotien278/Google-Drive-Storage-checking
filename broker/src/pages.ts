const REPO_URL = "https://github.com/thanhdotien278/Google-Drive-Storage-checking";
const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;
const README_VI_URL = `${REPO_URL}/blob/main/README.vi.md`;
const ISSUES_URL = `${REPO_URL}/issues/new/choose`;
const BROKER_DOCS_URL = `${REPO_URL}/blob/main/broker/README.md`;
const SUPPORT_EMAIL = "tienthanhapp278@gmail.com";

const FAVICON_DATA_URI =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#141417"/><path d="M8 11l5 5-5 5" stroke="#4ade80" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M15 21h9" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/></svg>'
  );

const BRAND_MARK_SVG = `<svg class="brand-mark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
  <rect width="36" height="36" rx="9" fill="var(--term)"/>
  <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="8.25" stroke="var(--sep)"/>
  <path d="M10 13.5L15 18L10 22.5" stroke="#4ade80" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M17.5 22.5H26" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="25.5" cy="12" r="2.2" fill="#0a84ff"/>
</svg>`;

const GITHUB_MARK_SVG = `<svg class="gh-mark" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
  <path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
</svg>`;

const SHARED_CSS = `
  :root {
    color-scheme: light dark;
    --bg: #ffffff;
    --bg-2: #f5f5f7;
    --bg-3: #ececee;
    --panel: #ffffff;
    --fg: #1d1d1f;
    --fg-2: #52525b;
    --fg-3: #636369;
    --sep: rgba(0, 0, 0, 0.10);
    --sep-2: rgba(0, 0, 0, 0.06);
    --accent: #0071e3;
    --accent-hover: #005ec2;
    --accent-fg: #ffffff;
    --link: #0066cc;
    --code: #f5f5f7;
    --term: #141417;
    --term-bar: #222227;
    --term-fg: #e8e8ed;
    --term-dim: #94a3b8;
    --term-green: #4ade80;
    --term-amber: #fbbf24;
    --term-red: #f87171;
    --term-cyan: #38bdf8;
    --term-blue: #60a5fa;
    --shadow-win: 0 0 0 0.5px rgba(0, 0, 0, 0.22), 0 12px 32px rgba(0, 0, 0, 0.14), 0 30px 70px rgba(0, 0, 0, 0.12);
    --shadow-card: 0 0 0 0.5px rgba(0, 0, 0, 0.10), 0 1px 3px rgba(0, 0, 0, 0.04);
    --font: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
    --font-display: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", system-ui, sans-serif;
    --mono: "JetBrains Mono", ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
    --head-h: 54px;
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0c0d10;
      --bg-2: #15171c;
      --bg-3: #22252e;
      --panel: #12141a;
      --fg: #f4f5f7;
      --fg-2: #a3a9b5;
      --fg-3: #8b92a1;
      --sep: rgba(255, 255, 255, 0.14);
      --sep-2: rgba(255, 255, 255, 0.08);
      --accent: #1d6ce0;
      --accent-hover: #2c7bf0;
      --accent-fg: #ffffff;
      --link: #60a5fa;
      --code: #181a21;
      --term: #090a0d;
      --term-bar: #191b22;
      --shadow-win: 0 0 0 1px rgba(255, 255, 255, 0.12), 0 14px 36px rgba(0, 0, 0, 0.6), 0 32px 80px rgba(0, 0, 0, 0.55);
      --shadow-card: 0 0 0 1px rgba(255, 255, 255, 0.10);
    }
  }

  *, *::before, *::after { box-sizing: border-box; }

  html {
    background: var(--bg);
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
    scroll-padding-top: calc(var(--head-h) + 20px);
  }

  @media (prefers-reduced-motion: no-preference) {
    html { scroll-behavior: smooth; }
  }

  body {
    margin: 0;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    color: var(--fg);
    font: 16px/1.6 var(--font);
    letter-spacing: -0.01em;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  main { flex: 1; }

  :is(main :is(a, button, summary, [tabindex], section[id]), footer a) {
    scroll-margin-top: calc(var(--head-h) + 20px);
  }

  a { color: var(--link); text-decoration: none; }
  a:hover { text-decoration: underline; }
  .text-link { text-decoration: underline; text-underline-offset: 0.16em; }

  code, kbd, pre, samp { font-family: var(--mono); letter-spacing: 0; }

  :focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  :where(a):focus-visible { border-radius: 5px; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      transition: none !important;
      animation: none !important;
    }
  }

  .skip-link {
    position: absolute;
    left: -9999px;
    top: 8px;
    z-index: 100;
    background: var(--accent);
    color: var(--accent-fg);
    padding: 8px 14px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
  }
  .skip-link:focus { left: 16px; }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .gutter {
    padding-left: max(20px, env(safe-area-inset-left, 0px));
    padding-right: max(20px, env(safe-area-inset-right, 0px));
  }
  .wrap { max-width: 1080px; margin-inline: auto; }
  .col { max-width: 760px; margin-inline: auto; }

  /* Header */
  .site-head {
    position: sticky;
    top: 0;
    z-index: 30;
    border-bottom: 1px solid var(--sep);
    background: color-mix(in srgb, var(--bg) 84%, transparent);
    backdrop-filter: saturate(180%) blur(18px);
    -webkit-backdrop-filter: saturate(180%) blur(18px);
  }
  .site-head-in {
    height: var(--head-h);
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .site-brand {
    display: flex;
    align-items: center;
    gap: 9px;
    flex: none;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: var(--fg);
    font-weight: 600;
    font-size: 15px;
    letter-spacing: -0.02em;
  }
  .brand:hover { text-decoration: none; }
  .brand-mark { width: 26px; height: 26px; flex: none; display: block; }
  .pill {
    font: 500 11px/1 var(--mono);
    color: var(--fg-2);
    background: var(--bg-2);
    border: 1px solid var(--sep);
    padding: 4px 7px;
    border-radius: 999px;
  }
  .site-nav {
    display: flex;
    align-items: center;
    gap: 18px;
    margin-right: auto;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .site-nav::-webkit-scrollbar { display: none; }
  .site-nav a {
    color: var(--fg-2);
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
    padding: 6px 2px;
    transition: color 150ms ease;
  }
  .site-nav a:hover, .site-nav a[aria-current="page"] {
    color: var(--fg);
    text-decoration: none;
  }

  /* Buttons */
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 40px;
    padding: 0 20px;
    border-radius: 999px;
    border: 1px solid transparent;
    font: 500 15px/1 var(--font);
    letter-spacing: -0.01em;
    white-space: nowrap;
    cursor: pointer;
    text-decoration: none;
    transition: background-color 150ms ease, filter 150ms ease, border-color 150ms ease;
  }
  .btn:hover { text-decoration: none; }
  .btn-primary {
    background: var(--accent);
    color: var(--accent-fg);
  }
  .btn-primary:hover { background: var(--accent-hover); }
  .btn-quiet {
    background: var(--bg-3);
    color: var(--fg);
    border-color: var(--sep);
  }
  .btn-quiet:hover { filter: brightness(0.96); }
  .btn-sm {
    height: 32px;
    padding: 0 14px;
    font-size: 13px;
  }
  .gh-mark { width: 16px; height: 16px; flex: none; }

  /* Typography */
  .display {
    margin: 0;
    font: 700 clamp(36px, 5.5vw, 64px)/1.05 var(--font-display);
    letter-spacing: -0.035em;
    text-wrap: balance;
  }
  .h1 {
    margin: 0;
    font: 700 clamp(30px, 4vw, 44px)/1.08 var(--font-display);
    letter-spacing: -0.03em;
    text-wrap: balance;
  }
  .h2 {
    margin: 0;
    font: 700 clamp(28px, 3.6vw, 42px)/1.1 var(--font-display);
    letter-spacing: -0.028em;
    text-wrap: balance;
  }
  .h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.018em;
  }
  .lede {
    margin: 0;
    color: var(--fg-2);
    font-size: clamp(18px, 2vw, 21px);
    line-height: 1.48;
    letter-spacing: -0.015em;
    text-wrap: pretty;
  }
  .fine {
    margin: 0;
    color: var(--fg-3);
    font-size: 13.5px;
    line-height: 1.5;
  }

  /* Landing Sections */
  .hero { padding-top: 56px; }
  .intro {
    text-align: center;
    max-width: 740px;
    margin-inline: auto;
  }
  .hero-mark {
    width: 58px;
    height: 58px;
    margin: 0 auto 18px;
    display: block;
  }
  .intro-line {
    max-width: 38em;
    margin: 16px auto 0;
  }
  .intro-source {
    margin: 12px auto 0;
    font-size: 14.5px;
    color: var(--fg-2);
  }
  .intro-actions {
    margin: 26px auto 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
  }
  .intro-actions .btn { height: 44px; padding: 0 22px; font-size: 15.5px; }
  .intro-fine { margin-top: 14px; }

  .sec { padding-top: 88px; }
  .sec-line {
    margin: 12px 0 0;
    color: var(--fg-2);
    font-size: 17.5px;
    line-height: 1.55;
    text-wrap: pretty;
  }

  /* Panels & macOS Terminal Window */
  .panel {
    background: var(--bg-2);
    border: 1px solid var(--sep-2);
    border-radius: 20px;
    max-width: 1080px;
    margin: 32px auto 0;
    padding: 28px;
  }
  .term {
    margin: 0;
    background: var(--term);
    color: var(--term-fg);
    border-radius: 12px;
    box-shadow: var(--shadow-win);
    font: 13px/1.6 var(--mono);
    overflow: hidden;
  }
  .term-bar {
    height: 36px;
    background: var(--term-bar);
    color: #a1a1aa;
    font: 500 12px/1 var(--font);
    padding: 0 14px;
    display: flex;
    align-items: center;
    gap: 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
  .lights {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    flex: none;
  }
  .lights i {
    display: block;
    width: 11px;
    height: 11px;
    border-radius: 50%;
  }
  .lights i:nth-child(1) { background: #ff5f57; }
  .lights i:nth-child(2) { background: #febc2e; }
  .lights i:nth-child(3) { background: #28c840; }
  .term-title {
    flex: 1;
    text-align: center;
    margin-right: 48px;
    font-family: var(--mono);
    font-size: 11.5px;
    color: #a1a1aa;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .term-body {
    margin: 0;
    padding: 18px 20px 20px;
    overflow-x: auto;
    font: 12.5px/1.62 var(--mono);
    color: var(--term-fg);
    tab-size: 2;
  }
  .term-body.term-wide {
    font-size: 11.5px;
    line-height: 1.62;
  }
  .term-body:focus-visible {
    outline: 2px solid var(--term-blue);
    outline-offset: -2px;
  }
  .t-prompt { color: var(--term-dim); user-select: none; }
  .t-cmd { color: #ffffff; font-weight: 600; }
  .t-head { color: #ffffff; font-weight: 600; }
  .t-sep { color: #52525b; }
  .t-ok { color: var(--term-green); }
  .t-warn { color: var(--term-amber); }
  .t-crit { color: var(--term-red); }
  .t-cyan { color: var(--term-cyan); }
  .t-dim { color: var(--term-dim); }
  .t-tot { color: #ffffff; font-weight: 600; }
  .t-caption {
    margin: 14px 4px 0;
    font-size: 13.5px;
    color: var(--fg-2);
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }

  /* Command Gallery Tabs */
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0 0 18px;
  }
  .tab-btn {
    appearance: none;
    border: 1px solid var(--sep);
    background: var(--panel);
    color: var(--fg-2);
    font: 500 13px/1 var(--mono);
    padding: 9px 14px;
    border-radius: 999px;
    cursor: pointer;
    min-height: 36px;
    transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
  }
  .tab-btn:hover {
    color: var(--fg);
    border-color: var(--fg-3);
  }
  .tab-btn[aria-selected="true"] {
    background: var(--accent);
    color: var(--accent-fg);
    border-color: var(--accent);
  }
  .tab-panel[hidden] { display: none; }

  /* Command Reference Table */
  .cmd-wrap {
    max-width: 760px;
    margin: 28px auto 0;
    border: 1px solid var(--sep);
    border-radius: 14px;
    overflow: hidden;
    background: var(--panel);
    box-shadow: var(--shadow-card);
  }
  .cmd-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
  }
  .cmd-table th, .cmd-table td {
    text-align: left;
    padding: 12px 16px;
    border-bottom: 1px solid var(--sep-2);
    vertical-align: top;
  }
  .cmd-table th {
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--fg-3);
    background: var(--bg-2);
  }
  .cmd-table tr:last-child td { border-bottom: 0; }
  .cmd-table code {
    font-size: 12.5px;
    background: var(--code);
    border: 1px solid var(--sep-2);
    padding: 2px 6px;
    border-radius: 6px;
    white-space: nowrap;
  }

  /* Hairline Feature Grid (osmates.com style) */
  .more {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 32px;
    max-width: 760px;
    margin: 24px auto 0;
  }
  .more-3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0 26px;
  }
  .more > div {
    border-top: 1px solid var(--sep);
    padding: 20px 0;
  }
  .feat-head {
    display: flex;
    align-items: center;
    gap: 9px;
    margin-bottom: 6px;
  }
  .feat-ico {
    width: 18px;
    height: 18px;
    color: var(--accent);
    flex: none;
  }
  .more h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.012em;
  }
  .more p {
    margin: 5px 0 0;
    color: var(--fg-2);
    font-size: 15px;
    line-height: 1.55;
  }
  .more code, .flow-step code {
    font-size: 12.5px;
    background: var(--code);
    border: 1px solid var(--sep-2);
    padding: 1px 5px;
    border-radius: 5px;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  .more-foot {
    max-width: 760px;
    margin: 8px auto 0;
    color: var(--fg-2);
    font-size: 14.5px;
  }

  /* Architecture Flow */
  .flow {
    max-width: 760px;
    margin: 26px auto 0;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }
  .flow-step {
    background: var(--bg-2);
    border: 1px solid var(--sep-2);
    border-radius: 14px;
    padding: 16px;
  }
  .flow-num {
    display: inline-block;
    font: 600 11.5px/1 var(--mono);
    color: var(--accent);
    margin-bottom: 8px;
  }
  .flow-step h3 {
    margin: 0;
    font-size: 14.5px;
    font-weight: 600;
  }
  .flow-step p {
    margin: 5px 0 0;
    font-size: 13px;
    line-height: 1.48;
    color: var(--fg-2);
  }

  /* Code Blocks with Copy */
  .code-stack {
    max-width: 760px;
    margin: 24px auto 0;
    display: grid;
    gap: 16px;
  }
  .code-block {
    background: var(--code);
    border: 1px solid var(--sep);
    border-radius: 14px;
    overflow: hidden;
  }
  .code-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 42px;
    padding: 0 10px 0 16px;
    border-bottom: 1px solid var(--sep-2);
    font: 500 12px/1 var(--font);
    color: var(--fg-3);
  }
  .code-bar-right {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .copy-status {
    font-size: 12px;
    color: var(--fg-2);
  }
  .copy-btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 11px;
    border-radius: 8px;
    border: 1px solid var(--sep);
    background: var(--panel);
    color: var(--fg);
    font: 500 12px/1 var(--font);
    cursor: pointer;
    transition: background-color 150ms ease, border-color 150ms ease;
  }
  .copy-btn:hover { border-color: var(--fg-3); }
  .copy-btn svg { width: 13px; height: 13px; }
  .code-block pre {
    margin: 0;
    padding: 15px 18px;
    overflow-x: auto;
    font: 13px/1.65 var(--mono);
    color: var(--fg);
  }

  /* Subpages (Privacy / FAQ) */
  .doc-main { padding: 48px 0 72px; }
  .doc-head {
    max-width: 760px;
    margin: 0 auto 28px;
  }
  .doc-meta {
    margin: 10px 0 0;
    font-size: 14px;
    color: var(--fg-3);
  }
  .doc-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }
  .doc-pills a {
    display: inline-flex;
    align-items: center;
    height: 32px;
    padding: 0 13px;
    border-radius: 999px;
    border: 1px solid var(--sep);
    background: var(--bg-2);
    color: var(--fg);
    font-size: 13.5px;
    font-weight: 500;
  }
  .doc-pills a:hover { text-decoration: none; border-color: var(--fg-3); }
  .doc-card {
    max-width: 760px;
    margin: 20px auto 0;
    background: var(--bg-2);
    border: 1px solid var(--sep-2);
    border-radius: 18px;
    padding: 26px 28px;
  }
  .doc-card h2 {
    margin: 24px 0 10px;
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.018em;
  }
  .doc-card h2:first-child { margin-top: 0; }
  .doc-card h3 {
    margin: 18px 0 8px;
    font-size: 16.5px;
    font-weight: 600;
  }
  .doc-card p { margin: 10px 0; color: var(--fg-2); }
  .doc-card p strong { color: var(--fg); }
  .doc-card ul, .doc-card ol {
    margin: 10px 0;
    padding-left: 20px;
    color: var(--fg-2);
  }
  .doc-card li { margin: 6px 0; }
  .doc-card li strong { color: var(--fg); }
  .doc-card code {
    font-size: 12.5px;
    background: var(--panel);
    border: 1px solid var(--sep);
    padding: 2px 6px;
    border-radius: 6px;
    color: var(--fg);
  }

  /* Footer */
  .site-foot {
    margin-top: 84px;
    border-top: 1px solid var(--sep);
    padding: 40px 0 48px;
    font-size: 13.5px;
    color: var(--fg-2);
  }
  .foot-cols {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 2.2fr);
    gap: 36px;
  }
  .foot-line {
    margin: 10px 0 0;
    max-width: 34ch;
    color: var(--fg-2);
  }
  .foot-copy {
    margin: 10px 0 0;
    color: var(--fg-3);
    font-size: 12.5px;
  }
  .foot-nav {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 24px;
  }
  .foot-h {
    margin: 0 0 10px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--fg);
  }
  .foot-nav ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 7px;
  }
  .foot-nav a { color: var(--fg-2); }
  .foot-nav a:hover { color: var(--fg); }

  /* Responsive */
  @media (max-width: 820px) {
    .more-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .flow { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .foot-cols { grid-template-columns: minmax(0, 1fr); }
  }

  @media (max-width: 640px) {
    .hero { padding-top: 38px; }
    .sec { padding-top: 68px; }
    .panel { padding: 14px; border-radius: 16px; }
    .term-body, .term-body.term-wide { padding: 14px; font-size: 11.5px; }
    .more, .more-3, .flow { grid-template-columns: minmax(0, 1fr); }
    .foot-nav { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .site-head-in { gap: 12px; }
    .site-nav { gap: 14px; }
    .site-head .btn-sm, .site-brand .pill { display: none; }
    .doc-card { padding: 20px 18px; }
    .cmd-table { display: block; overflow-x: auto; }
  }
`;

interface PageOptions {
  title: string;
  description: string;
  canonicalPath: "/" | "/privacy" | "/faq";
  activeNav: "home" | "privacy" | "faq";
  body: string;
  extraScript?: string;
}

function renderPage(opts: PageOptions): string {
  const canonicalUrl = `https://gdc.3tsmart.com${opts.canonicalPath}`;
  const navCurrent = (key: "privacy" | "faq") =>
    opts.activeNav === key ? ' aria-current="page"' : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${opts.title}</title>
  <meta name="description" content="${opts.description}">
  <link rel="canonical" href="${canonicalUrl}">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0c0d10" media="(prefers-color-scheme: dark)">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:site_name" content="GDC Storage Check">
  <meta property="og:title" content="${opts.title}">
  <meta property="og:description" content="${opts.description}">
  <link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <style>${SHARED_CSS}</style>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  <header class="site-head gutter">
    <div class="site-head-in wrap">
      <div class="site-brand">
        <a class="brand" href="/">
          ${BRAND_MARK_SVG}
          <span>GDC Storage Check</span>
        </a>
        <span class="pill">v1.0.0</span>
      </div>
      <nav class="site-nav" aria-label="Primary">
        <a href="/#commands">Commands</a>
        <a href="/#features">Features</a>
        <a href="/#security">Security</a>
        <a href="/faq"${navCurrent("faq")}>FAQ</a>
        <a href="/privacy"${navCurrent("privacy")}>Privacy</a>
        <a href="${REPO_URL}">GitHub</a>
      </nav>
      <a class="btn btn-primary btn-sm" href="/#install">Get Started</a>
    </div>
  </header>

  <main id="main-content">${opts.body}</main>

  <footer class="site-foot gutter">
    <div class="wrap foot-cols">
      <div>
        <a class="brand" href="/">
          ${BRAND_MARK_SVG}
          <span>GDC Storage Check</span>
        </a>
        <p class="foot-line">Open-source CLI to check Google Drive storage quota, plan tiers, and downgrade alerts across multiple accounts from your terminal.</p>
        <p class="foot-copy">MIT License · Stateless OAuth Broker at gdc.3tsmart.com</p>
      </div>
      <nav class="foot-nav" aria-label="Footer">
        <div>
          <h2 class="foot-h">Project</h2>
          <ul>
            <li><a href="/#commands">Terminal Showcase</a></li>
            <li><a href="/#features">All Features</a></li>
            <li><a href="/#install">Quick Start</a></li>
            <li><a href="${REPO_URL}">Source on GitHub</a></li>
          </ul>
        </div>
        <div>
          <h2 class="foot-h">Trust &amp; Docs</h2>
          <ul>
            <li><a href="/#security">Security Architecture</a></li>
            <li><a href="/privacy">Privacy Policy</a></li>
            <li><a href="/faq">FAQ (EN / VI)</a></li>
            <li><a href="/health">Broker Health</a></li>
          </ul>
        </div>
        <div>
          <h2 class="foot-h">Open Source</h2>
          <ul>
            <li><a href="${LICENSE_URL}">MIT License</a></li>
            <li><a href="${README_VI_URL}">Tài liệu Tiếng Việt</a></li>
            <li><a href="${BROKER_DOCS_URL}">Self-Host Broker</a></li>
            <li><a href="mailto:${SUPPORT_EMAIL}">Support Email</a></li>
          </ul>
        </div>
      </nav>
    </div>
  </footer>
  ${opts.extraScript ? `<script>${opts.extraScript}</script>` : ""}
</body>
</html>`;
}

const COPY_ICON_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5"/></svg>`;

const LANDING_BODY = `
  <section class="hero gutter" aria-labelledby="hero-title">
    <div class="intro">
      <svg class="hero-mark" viewBox="0 0 58 58" fill="none" aria-hidden="true">
        <rect width="58" height="58" rx="14" fill="var(--term)"/>
        <rect x="0.75" y="0.75" width="56.5" height="56.5" rx="13.25" stroke="var(--sep)"/>
        <path d="M16 21.5L24 29L16 36.5" stroke="#4ade80" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M28.5 36.5H42" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="41.5" cy="19.5" r="3.5" fill="#0a84ff"/>
      </svg>
      <h1 class="display" id="hero-title">GDC Storage Check</h1>
      <p class="lede intro-line">Check Google Drive storage usage, free space, and plan tier status across all your Google accounts in parallel — right from your terminal, signing in once per account.</p>
      <p class="intro-source">Open source under the <a class="text-link" href="${LICENSE_URL}">MIT License</a> · Node.js &ge; 20 · Zero-Config Shared OAuth Broker.</p>
      <div class="intro-actions">
        <a class="btn btn-primary" href="#install">Install &amp; Quick Start</a>
        <a class="btn btn-quiet" href="${REPO_URL}">${GITHUB_MARK_SVG}<span>View on GitHub</span></a>
      </div>
      <p class="fine intro-fine">Official Google Drive API v3 · Non-sensitive <code>drive.file</code> scope · Local-only tokens (<code>0600</code>)</p>
    </div>

    <div class="panel">
      <figure class="term" aria-label="Terminal screenshot showing gdc checking four Google Drive accounts in parallel">
        <div class="term-bar" aria-hidden="true">
          <span class="lights"><i></i><i></i><i></i></span>
          <span class="term-title">zsh — gdc check</span>
        </div>
        <pre class="term-body" tabindex="0"><span class="t-prompt">~ %</span> <span class="t-cmd">gdc</span>
<span class="t-head">Alias     Email                   Purpose   Plan / Status                  Used     Free      Total      Usage</span>
<span class="t-sep">────────  ──────────────────────  ────────  ─────────────────────────────  ───────  ────────  ─────────  ────────────────────────</span>
personal  alex.dev@gmail.com      Personal  Google One / AI Pro (2 TB)     1.42 TB  594.8 GB   2.00 TB   <span class="t-ok">[███████░░░] 71.0%</span>
work      team.ops@gmail.com      Work      Google AI Plus (200 GB)        168.6 GB  31.4 GB   200 GB   <span class="t-warn">[████████░░] 84.3% ⚠</span>
archive   backup.vault@gmail.com  Backup    <span class="t-crit">Free (15 GB) ⬇ was AI Pro</span>      14.6 GB   410 MB    15 GB   <span class="t-crit">[██████████] 97.3% ❗</span>
studio    media@studio.org        Studio    Unlimited / Workspace          4.81 TB        -  Unlimited   <span class="t-cyan">Unlimited</span>

<span class="t-tot">Totals: 4/4 accounts | Used: 6.41 TB | Free: 626.6 GB+ | Capacity: 2.21 TB+Unlimited</span></pre>
      </figure>
      <div class="t-caption">
        <span>Parallel quota check via <code>Promise.allSettled</code> with automatic tier inference &amp; downgrade alerts.</span>
        <span>Command named <code>gdc</code> to avoid zsh <code>gds</code> alias conflict.</span>
      </div>
    </div>
  </section>

  <section class="sec gutter" id="commands" aria-labelledby="commands-title">
    <div class="col">
      <h2 class="h2" id="commands-title">See every command in action</h2>
      <p class="sec-line">Explore terminal snapshots from daily workflows: inspecting per-service breakdown, sorting by free capacity, exporting JSON/CSV for scripts, and managing account tokens.</p>
    </div>

    <div class="panel">
      <div class="tabs" role="tablist" aria-label="Terminal command screenshots">
        <button class="tab-btn" type="button" role="tab" id="tab-details" aria-selected="true" aria-controls="panel-details">gdc check --details</button>
        <button class="tab-btn" type="button" role="tab" id="tab-sort" aria-selected="false" aria-controls="panel-sort" tabindex="-1">gdc check --sort free</button>
        <button class="tab-btn" type="button" role="tab" id="tab-export" aria-selected="false" aria-controls="panel-export" tabindex="-1">--json &amp; --csv</button>
        <button class="tab-btn" type="button" role="tab" id="tab-manage" aria-selected="false" aria-controls="panel-manage" tabindex="-1">add · tag · list · remove</button>
      </div>

      <div class="tab-panel" id="panel-details" role="tabpanel" aria-labelledby="tab-details">
        <figure class="term" aria-label="Terminal screenshot of gdc check --details">
          <div class="term-bar" aria-hidden="true">
            <span class="lights"><i></i><i></i><i></i></span>
            <span class="term-title">zsh — gdc check --details</span>
          </div>
          <pre class="term-body term-wide" tabindex="0"><span class="t-prompt">~ %</span> <span class="t-cmd">gdc check --details</span>
<span class="t-head">Alias     Email             Plan / Status                Used      Free     Total   Usage                 Drive     Gmail+Photos  Trash</span>
<span class="t-sep">────────  ────────────────  ───────────────────────────  ────────  ───────  ──────  ────────────────────  ────────  ────────────  ───────</span>
personal  alex@gmail.com    Google One / AI Pro (2 TB)   1.42 TB   594.8 GB 2.00 TB <span class="t-ok">[███████░░░] 71.0%</span>   1.18 TB   229.4 GB      16.2 GB
work      ops@acme.io       Google AI Plus (200 GB)      168.6 GB  31.4 GB  200 GB  <span class="t-warn">[████████░░] 84.3% ⚠</span> 94.2 GB   68.9 GB       5.5 GB
archive   vault@gmail.com   <span class="t-crit">Free (15 GB) ⬇ was AI Pro</span>    14.6 GB   410 MB   15 GB   <span class="t-crit">[██████████] 97.3% ❗</span>11.9 GB   2.4 GB        310 MB

<span class="t-tot">Totals: 3/3 accounts | Used: 1.60 TB | Free: 626.6 GB | Capacity: 2.21 TB</span></pre>
        </figure>
        <p class="t-caption"><span><code>--details</code> (<code>-d</code>) splits total usage into <strong>Drive</strong>, <strong>Gmail+Photos</strong>, and recoverable <strong>Trash</strong> space.</span></p>
      </div>

      <div class="tab-panel" id="panel-sort" role="tabpanel" aria-labelledby="tab-sort" hidden>
        <figure class="term" aria-label="Terminal screenshot of sorting, filtering, and SI units">
          <div class="term-bar" aria-hidden="true">
            <span class="lights"><i></i><i></i><i></i></span>
            <span class="term-title">zsh — gdc check --sort free --si</span>
          </div>
          <pre class="term-body" tabindex="0"><span class="t-prompt">~ %</span> <span class="t-cmd">gdc check --sort free --si</span>
<span class="t-head">Alias     Email                   Purpose   Plan / Status                 Used      Free      Total    Usage</span>
<span class="t-sep">────────  ──────────────────────  ────────  ────────────────────────────  ────────  ────────  ───────  ──────────────────────</span>
personal  alex.dev@gmail.com      Personal  Google One / AI Pro (2 TB)    1.56 TB   638.7 GB  2.20 TB  <span class="t-ok">[███████░░░] 71.0%</span>
work      team.ops@gmail.com      Work      Google AI Plus (200 GB)       181.0 GB  33.7 GB   215 GB   <span class="t-warn">[████████░░] 84.3% ⚠</span>
archive   backup.vault@gmail.com  Backup    <span class="t-crit">Free (15 GB) ⬇ was AI Pro</span>     15.7 GB   430 MB    16 GB    <span class="t-crit">[██████████] 97.3% ❗</span>

<span class="t-prompt">~ %</span> <span class="t-cmd">gdc check --account work -d</span>
<span class="t-head">Alias  Email               Purpose  Plan / Status            Used      Free     Total   Usage                 Drive    Gmail+Photos  Trash</span>
<span class="t-sep">─────  ──────────────────  ───────  ───────────────────────  ────────  ───────  ──────  ────────────────────  ───────  ────────────  ──────</span>
work   team.ops@gmail.com  Work     Google AI Plus (200 GB)  168.6 GB  31.4 GB  200 GB  <span class="t-warn">[████████░░] 84.3% ⚠</span>  94.2 GB  68.9 GB       5.5 GB</pre>
        </figure>
        <p class="t-caption"><span>Sort by <code>free</code>, <code>used</code>, <code>percent</code>, or <code>alias</code>. Filter one account with <code>-a/--account</code> or switch to decimal SI units (1000) via <code>--si</code>.</span></p>
      </div>

      <div class="tab-panel" id="panel-export" role="tabpanel" aria-labelledby="tab-export" hidden>
        <figure class="term" aria-label="Terminal screenshot of JSON and CSV export outputs">
          <div class="term-bar" aria-hidden="true">
            <span class="lights"><i></i><i></i><i></i></span>
            <span class="term-title">zsh — gdc check --json | --csv</span>
          </div>
          <pre class="term-body" tabindex="0"><span class="t-prompt">~ %</span> <span class="t-cmd">gdc check --account personal --json</span>
{
  <span class="t-cyan">"checkedAt"</span>: "2026-12-05T13:45:00.000Z",
  <span class="t-cyan">"accounts"</span>: [
    {
      <span class="t-cyan">"ok"</span>: true,
      <span class="t-cyan">"alias"</span>: "personal",
      <span class="t-cyan">"email"</span>: "alex.dev@gmail.com",
      <span class="t-cyan">"purpose"</span>: "Personal",
      <span class="t-cyan">"quota"</span>: {
        <span class="t-cyan">"limitBytes"</span>: 2199023255552,
        <span class="t-cyan">"usageBytes"</span>: 1561306713292,
        <span class="t-cyan">"freeBytes"</span>: 637716542260,
        <span class="t-cyan">"usagePercent"</span>: 71.0,
        <span class="t-cyan">"status"</span>: <span class="t-ok">"ok"</span>
      },
      <span class="t-cyan">"plan"</span>: { <span class="t-cyan">"inferredPlan"</span>: "Google One / AI Pro (2 TB)", <span class="t-cyan">"change"</span>: "unchanged" }
    }
  ]
}

<span class="t-prompt">~ %</span> <span class="t-cmd">gdc check --csv</span>
alias,email,purpose,plan,status,used_bytes,free_bytes,limit_bytes,usage_percent,used_human,free_human,limit_human,drive_bytes,other_bytes,trash_bytes,error
personal,alex.dev@gmail.com,Personal,Google One / AI Pro (2 TB),ok,1561306713292,637716542260,2199023255552,71.00,1.42 TB,594.8 GB,2.00 TB,1297416683520,246316187648,17573842124,</pre>
        </figure>
        <p class="t-caption"><span>Pipe <code>--json</code> into <code>jq</code> or cron alerts, or export <code>--csv</code> directly into spreadsheets and monitoring dashboards.</span></p>
      </div>

      <div class="tab-panel" id="panel-manage" role="tabpanel" aria-labelledby="tab-manage" hidden>
        <figure class="term" aria-label="Terminal screenshot of add, tag, list, and remove commands">
          <div class="term-bar" aria-hidden="true">
            <span class="lights"><i></i><i></i><i></i></span>
            <span class="term-title">zsh — gdc add · tag · list · remove</span>
          </div>
          <pre class="term-body" tabindex="0"><span class="t-prompt">~ %</span> <span class="t-cmd">gdc add personal --purpose "Personal" --plan "AI Pro" --expires 2027-01-15</span>
Đang mở trình duyệt để xác thực Google (scope: drive.file)...
<span class="t-ok">Đã thêm tài khoản [personal] (alex.dev@gmail.com) — AI Pro (2.00 TB), đã dùng 1.42 TB / 2.00 TB.</span>

<span class="t-prompt">~ %</span> <span class="t-cmd">gdc tag work --plan "AI Pro" --purpose "Team Assets" --expires 2027-03-01</span>
Đã cập nhật thông tin cho [work] (team.ops@gmail.com).

<span class="t-prompt">~ %</span> <span class="t-cmd">gdc list</span>
<span class="t-head">Alias     Email                   Purpose      Plan Tag  Expires</span>
<span class="t-sep">────────  ──────────────────────  ───────────  ────────  ──────────</span>
personal  alex.dev@gmail.com      Personal     AI Pro    2027-01-15
work      team.ops@gmail.com      Team Assets  AI Pro    2027-03-01
archive   backup.vault@gmail.com  Backup       (auto)    -

<span class="t-prompt">~ %</span> <span class="t-cmd">gdc remove archive</span>
Đã xóa tài khoản [archive] (backup.vault@gmail.com).</pre>
        </figure>
        <p class="t-caption"><span>Authenticate once per account with <code>gdc add</code>, manage metadata offline via <code>gdc tag</code> &amp; <code>gdc list</code>, and revoke tokens cleanly with <code>gdc remove</code>.</span></p>
      </div>
    </div>

    <div class="cmd-wrap">
      <table class="cmd-table" aria-label="CLI command reference">
        <thead>
          <tr>
            <th>Command</th>
            <th>Key Flags</th>
            <th>What It Does</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>gdc</code> / <code>gdc check</code></td>
            <td><code>-a</code> <code>-d</code> <code>--sort</code> <code>--si</code> <code>--json</code> <code>--csv</code></td>
            <td>Checks all saved accounts in parallel, renders colored usage bars, warnings, and totals.</td>
          </tr>
          <tr>
            <td><code>gdc add [alias]</code></td>
            <td><code>--purpose</code> <code>--plan</code> <code>--expires</code></td>
            <td>Runs 1-time browser OAuth (<code>127.0.0.1</code> + PKCE) and saves the refresh token locally.</td>
          </tr>
          <tr>
            <td><code>gdc tag &lt;alias&gt;</code></td>
            <td><code>--plan</code> <code>--purpose</code> <code>--expires</code> <code>--clear-plan</code></td>
            <td>Updates plan label, purpose note, or renewal date, or restores automatic tier inference.</td>
          </tr>
          <tr>
            <td><code>gdc list</code></td>
            <td>—</td>
            <td>Lists saved aliases, emails, purposes, plan tags, and expiration dates completely offline.</td>
          </tr>
          <tr>
            <td><code>gdc remove &lt;alias&gt;</code></td>
            <td><code>--no-revoke</code></td>
            <td>Deletes an account from local storage and revokes its refresh token at Google by default.</td>
          </tr>
          <tr>
            <td><code>gdc init</code></td>
            <td><code>-b/--broker</code> <code>-f/--file</code> <code>--client-id</code> <code>--client-secret</code></td>
            <td>Optional: point to a self-hosted Cloudflare Worker broker or load BYO Google Cloud credentials.</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="more-foot">Environment variables: <code>GDC_CONFIG_DIR</code> (default <code>~/.config/gdc</code>), <code>GDC_BROKER_URL</code> (default <code>https://gdc.3tsmart.com</code>), and <code>NO_COLOR</code>.</p>
  </section>

  <section class="sec gutter" id="features" aria-labelledby="features-title">
    <div class="col">
      <h2 class="h2" id="features-title">Built for people managing multiple Google accounts</h2>
      <p class="sec-line">Every capability is focused on speed, clear quota visibility, and strict adherence to Google OAuth policies.</p>
    </div>

    <div class="more">
      <div>
        <div class="feat-head">
          <svg class="feat-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.5 2.5L4.5 11h5.5l-1.5 6.5 7-8.5H10l1.5-6.5z"/></svg>
          <h3>Parallel Multi-Account Checks</h3>
        </div>
        <p>Queries every configured Google account concurrently with <code>Promise.allSettled</code>. One revoked or offline account never blocks the rest of your report.</p>
      </div>

      <div>
        <div class="feat-head">
          <svg class="feat-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="10" r="3.5"/><path d="M11 10h7M15.5 10v2.5M18 10v2"/></svg>
          <h3>Zero-Config OAuth (Sign In Once)</h3>
        </div>
        <p>Connects out of the box to the shared stateless broker at <code>gdc.3tsmart.com</code> using OAuth 2.0 Loopback (<code>127.0.0.1</code>) + PKCE (<code>S256</code>). No Google Cloud Project needed.</p>
      </div>

      <div>
        <div class="feat-head">
          <svg class="feat-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14.5l4.5-4.5 3.5 3.5L17 7.5"/><path d="M13 7.5h4v4"/></svg>
          <h3>Plan Inference &amp; Downgrade Alerts</h3>
        </div>
        <p>Automatically recognizes tiers from <code>15 GB</code> to <code>30 TB</code> and <code>Unlimited</code>, pairs with custom <code>--plan</code> tags, and flags <code>⬇ was ...</code> or <code>⬆ was ...</code> if live capacity changes.</p>
      </div>

      <div>
        <div class="feat-head">
          <svg class="feat-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="2"/><path d="M3 8.5h14M8.5 8.5V16"/></svg>
          <h3>Per-Service Breakdown &amp; Thresholds</h3>
        </div>
        <p>Color-coded progress bars alert you at <code>80%</code> (warning) and <code>95%</code> (critical). Pass <code>--details</code> to inspect <strong>Drive</strong>, <strong>Gmail+Photos</strong>, and <strong>Trash</strong> usage separately.</p>
      </div>

      <div>
        <div class="feat-head">
          <svg class="feat-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h12M6 10h8M8 14h4"/></svg>
          <h3>Sorting, Filtering &amp; SI Units</h3>
        </div>
        <p>Sort accounts by <code>free</code>, <code>used</code>, <code>percent</code>, or <code>alias</code>, target one account via <code>-a/--account</code>, toggle decimal <code>1000</code> units with <code>--si</code>, or disable ANSI colors with <code>NO_COLOR</code>.</p>
      </div>

      <div>
        <div class="feat-head">
          <svg class="feat-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 6L3.5 10 7 14M13 6l3.5 4-3.5 4M11 4.5l-2 11"/></svg>
          <h3>Script-Ready JSON &amp; CSV Export</h3>
        </div>
        <p>Emit structured <code>--json</code> payloads (with raw bytes, percentages, and plan change flags) or RFC-compliant <code>--csv</code> rows for cron jobs, shell scripts, and spreadsheets.</p>
      </div>

      <div>
        <div class="feat-head">
          <svg class="feat-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4.5h6.5l5.5 5.5-6 6L4.5 10.5V4.5z"/><circle cx="7.5" cy="7.5" r="1"/></svg>
          <h3>Account Tagging &amp; Offline List</h3>
        </div>
        <p>Annotate each account with <code>--purpose</code>, <code>--plan</code>, and renewal date <code>--expires</code>. Review saved metadata offline with <code>gdc list</code>, or unlink cleanly via <code>gdc remove</code>.</p>
      </div>

      <div>
        <div class="feat-head">
          <svg class="feat-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="13" height="5" rx="1.5"/><rect x="3.5" y="11" width="13" height="5" rx="1.5"/><circle cx="6.5" cy="6.5" r="0.8"/><circle cx="6.5" cy="13.5" r="0.8"/></svg>
          <h3>Portable Config, Self-Host &amp; BYO</h3>
        </div>
        <p>Copy a single <code>~/.config/gdc/store.json</code> file when moving machines without re-authenticating, or switch to a self-hosted Worker (<code>gdc init --broker</code>) or BYO OAuth client (<code>--file</code>).</p>
      </div>
    </div>
  </section>

  <section class="sec gutter" id="security" aria-labelledby="security-title">
    <div class="col">
      <h2 class="h2" id="security-title">Minimal Permission &amp; Zero-Storage Architecture</h2>
      <p class="sec-line">Designed to be verifiable and compliant with the Google API Services User Data Policy. No web scraping, no browser cookie extraction, and no server-side token storage.</p>
    </div>

    <div class="flow" aria-label="OAuth 2.0 PKCE authentication flow">
      <div class="flow-step">
        <span class="flow-num">01 · CLI</span>
        <h3>Loopback + PKCE</h3>
        <p><code>gdc add</code> starts a temporary <code>127.0.0.1</code> listener and generates an <code>S256</code> code verifier.</p>
      </div>
      <div class="flow-step">
        <span class="flow-num">02 · GOOGLE</span>
        <h3>Official Consent</h3>
        <p>You sign in on Google and approve only the non-sensitive <code>drive.file</code> scope.</p>
      </div>
      <div class="flow-step">
        <span class="flow-num">03 · BROKER</span>
        <h3>Stateless Relay</h3>
        <p><code>gdc.3tsmart.com</code> exchanges or refreshes tokens in memory with zero database or token logs.</p>
      </div>
      <div class="flow-step">
        <span class="flow-num">04 · LOCAL</span>
        <h3>Quota Read-Only</h3>
        <p>Tokens stay in <code>~/.config/gdc/store.json</code> (<code>0600</code>) to call <code>drive.about.get</code> directly.</p>
      </div>
    </div>

    <div class="more more-3">
      <div>
        <h3>Least-privilege scope</h3>
        <p>Requests only <code>https://www.googleapis.com/auth/drive.file</code> solely to call <code>GET /drive/v3/about?fields=user,storageQuota</code>. Cannot list, read, download, or alter existing personal Drive files.</p>
      </div>
      <div>
        <h3>Zero-retention broker</h3>
        <p>Hosted on Cloudflare Workers at <code>gdc.3tsmart.com</code>. Relays PKCE (<code>S256</code>) exchanges to <code>oauth2.googleapis.com/token</code> without storing codes, tokens, or emails.</p>
      </div>
      <div>
        <h3>Owner-only local file</h3>
        <p>Credentials live strictly on your machine with <code>0700</code> directory and <code>0600</code> file permissions. Run <code>gdc remove &lt;alias&gt;</code> anytime to revoke access at Google.</p>
      </div>
    </div>
    <p class="more-foot">Read the <a class="text-link" href="/privacy">Privacy Policy</a>, inspect the <a class="text-link" href="/faq">bilingual Security FAQ (EN / VI)</a>, or check <a class="text-link" href="/health">Broker Health</a>.</p>
  </section>

  <section class="sec gutter" id="install" aria-labelledby="install-title">
    <div class="col">
      <h2 class="h2" id="install-title">Get started in 30 seconds</h2>
      <p class="sec-line">Requires <strong>Node.js &ge; 20</strong>. Clone the repository, link the <code>gdc</code> binary, and connect your first Google account.</p>
    </div>

    <div class="code-stack">
      <div class="code-block">
        <div class="code-bar">
          <span>1 · Build &amp; link from source</span>
          <span class="code-bar-right">
            <span class="copy-status" role="status" aria-live="polite"></span>
            <button class="copy-btn" type="button" data-copy="copy-install" aria-label="Copy installation commands">${COPY_ICON_SVG}<span>Copy</span></button>
          </span>
        </div>
        <pre id="copy-install"><code>git clone ${REPO_URL}.git
cd Google-Drive-Storage-checking
npm install &amp;&amp; npm run build &amp;&amp; npm link</code></pre>
      </div>

      <div class="code-block">
        <div class="code-bar">
          <span>2 · Add accounts &amp; check storage</span>
          <span class="code-bar-right">
            <span class="copy-status" role="status" aria-live="polite"></span>
            <button class="copy-btn" type="button" data-copy="copy-usage" aria-label="Copy usage commands">${COPY_ICON_SVG}<span>Copy</span></button>
          </span>
        </div>
        <pre id="copy-usage"><code>gdc add personal --purpose "Personal" --plan "AI Pro"
gdc check --details</code></pre>
      </div>
    </div>

    <div class="more">
      <div>
        <h3><a class="text-link" href="${REPO_URL}">Audit the source code</a></h3>
        <p>100% TypeScript CLI and Cloudflare Worker broker, MIT-licensed with Vitest coverage.</p>
      </div>
      <div>
        <h3><a class="text-link" href="${ISSUES_URL}">Report a bug or idea</a></h3>
        <p>Open a GitHub issue for new plan tiers, table options, or OAuth edge cases.</p>
      </div>
      <div>
        <h3><a class="text-link" href="${BROKER_DOCS_URL}">Self-host the OAuth broker</a></h3>
        <p>Deploy your own Cloudflare Worker in minutes and point CLI via <code>gdc init --broker</code>.</p>
      </div>
      <div>
        <h3><a class="text-link" href="/faq#vi">Hướng dẫn &amp; FAQ Tiếng Việt</a></h3>
        <p>Xem giải đáp bảo mật song ngữ và tài liệu đầy đủ tại <a class="text-link" href="${README_VI_URL}">README.vi.md</a>.</p>
      </div>
    </div>
  </section>
`;

const LANDING_SCRIPT = `
  (function () {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"]'));

    function activateTab(tab, focusTab) {
      var targetId = tab.getAttribute('aria-controls');
      tabs.forEach(function (item) {
        var selected = item === tab;
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
        item.setAttribute('tabindex', selected ? '0' : '-1');
      });
      panels.forEach(function (panel) {
        panel.hidden = panel.id !== targetId;
      });
      if (focusTab) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateTab(tab, false);
      });
      tab.addEventListener('keydown', function (event) {
        var nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== null) {
          event.preventDefault();
          activateTab(tabs[nextIndex], true);
        }
      });
    });

    var copyButtons = Array.prototype.slice.call(document.querySelectorAll('.copy-btn[data-copy]'));
    copyButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var source = document.getElementById(btn.getAttribute('data-copy'));
        if (!source) return;
        var text = source.textContent || '';
        var bar = btn.closest('.code-bar');
        var status = bar ? bar.querySelector('.copy-status') : null;
        var label = btn.querySelector('span');

        function markCopied() {
          if (status) status.textContent = 'Copied';
          if (label) label.textContent = 'Copied';
          setTimeout(function () {
            if (status) status.textContent = '';
            if (label) label.textContent = 'Copy';
          }, 1800);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(markCopied, function () {});
        } else {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'absolute';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); markCopied(); } catch (e) {}
          document.body.removeChild(ta);
        }
      });
    });
  })();
`;

const PRIVACY_BODY = `
  <div class="doc-main gutter">
    <div class="doc-head">
      <h1 class="h1">Privacy Policy — GDC Storage Check</h1>
      <p class="doc-meta">Effective date: December 5, 2026 · Application domain: <code>https://gdc.3tsmart.com</code></p>
      <div class="doc-pills">
        <a href="/">Home</a>
        <a href="/faq">FAQ (EN / VI)</a>
        <a href="${REPO_URL}">Source Code</a>
      </div>
    </div>

    <div class="doc-card">
      <p><strong>GDC Storage Check</strong> is an open-source CLI tool paired with a stateless Cloudflare Worker OAuth broker at <code>https://gdc.3tsmart.com</code>.</p>

      <h2>1. Google User Data Accessed</h2>
      <p>GDC Storage Check requests only the non-sensitive scope <code>https://www.googleapis.com/auth/drive.file</code> solely to call the official Google Drive API v3 <code>drive.about.get</code> endpoint and read:</p>
      <ul>
        <li><code>user.emailAddress</code> and <code>user.displayName</code> (to identify the connected account in your local CLI table).</li>
        <li><code>storageQuota</code> (<code>limit</code>, <code>usage</code>, <code>usageInDrive</code>, <code>usageInDriveTrash</code>).</li>
      </ul>
      <p>The application never reads, lists, downloads, shares, or modifies any files in your Google Drive.</p>

      <h2>2. Google API Services User Data Policy (Limited Use)</h2>
      <p>GDC Storage Check's use and transfer of information received from Google APIs adheres to the <a class="text-link" href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>

      <h2>3. Data Storage, Processing &amp; Zero-Retention Broker</h2>
      <ul>
        <li><strong>Local storage only:</strong> OAuth refresh tokens and account labels are stored locally on your machine in <code>~/.config/gdc/store.json</code> with strict owner-only permissions (<code>0700</code> directory, <code>0600</code> file).</li>
        <li><strong>Stateless broker:</strong> The OAuth broker at <code>gdc.3tsmart.com</code> only relays PKCE (<code>S256</code>) token exchange and refresh requests to <code>https://oauth2.googleapis.com/token</code>. It does not store, cache, or log authorization codes, PKCE verifiers, refresh tokens, access tokens, or user email addresses.</li>
      </ul>

      <h2>4. Data Sharing &amp; Revoking Access</h2>
      <p>No Google user data is sold, shared, or transferred to third parties or used for advertising. You can revoke access and delete local tokens at any time by running <code>gdc remove &lt;alias&gt;</code> or visiting <a class="text-link" href="https://myaccount.google.com/permissions">Google Account Permissions</a>.</p>

      <h2>5. Contact</h2>
      <p>Questions or privacy requests: <a class="text-link" href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>
    </div>
  </div>
`;

const FAQ_BODY = `
  <div class="doc-main gutter">
    <div class="doc-head">
      <h1 class="h1">FAQ — GDC Storage Check</h1>
      <p class="doc-meta">Bilingual security &amp; token recovery guide for <code>~/.config/gdc/store.json</code>.</p>
      <div class="doc-pills">
        <a href="#en">English</a>
        <a href="#vi">Tiếng Việt</a>
        <a href="/">Home</a>
        <a href="/privacy">Privacy Policy</a>
      </div>
    </div>

    <section id="en" class="doc-card">
      <h2>English — Security &amp; Token FAQ</h2>
      <h3>What happens if <code>~/.config/gdc/store.json</code> is leaked?</h3>
      <p>The impact is much lower than leaking your Google password or browser cookies, but you should still revoke the exposed tokens immediately.</p>
      <ul>
        <li><strong>What an attacker CANNOT do (enforced by <code>drive.file</code> scope):</strong> Cannot sign in to your Google account, change your password or 2FA, read/list/download/modify/delete existing personal Drive files, or access Gmail, Google Photos, Calendar, Contacts, or billing.</li>
        <li><strong>What an attacker CAN do:</strong> Read the <code>email</code>, <code>alias</code>, <code>purpose</code>, <code>manualPlan</code>, and <code>expiresAt</code> metadata in the file, view Drive storage quota, upload spam files consuming Drive space (via <code>drive.file</code>), or reuse your personal BYO <code>clientId</code>/<code>clientSecret</code> if configured.</li>
      </ul>
      <p><strong>Immediate recovery steps:</strong></p>
      <ol>
        <li>Run <code>gdc remove &lt;alias&gt;</code> for each affected account, or open <a class="text-link" href="https://myaccount.google.com/permissions">Google Account Permissions</a> and remove access for <strong>GDC Storage Check</strong>.</li>
        <li>If using BYO mode, delete the exposed OAuth Client in Google Cloud Console and create a new one.</li>
        <li>Run <code>gdc add &lt;alias&gt;</code> again to issue fresh, clean tokens.</li>
      </ol>
    </section>

    <section id="vi" lang="vi" class="doc-card">
      <h2>Tiếng Việt — Câu hỏi thường gặp</h2>
      <h3>Nếu bị lộ file <code>~/.config/gdc/store.json</code> thì sẽ bị sao?</h3>
      <p>Mức độ ảnh hưởng nhẹ hơn nhiều so với lộ mật khẩu hay cookie đăng nhập, nhưng bạn vẫn cần thu hồi token ngay lập tức.</p>
      <ul>
        <li><strong>Kẻ xấu KHÔNG làm được gì (nhờ scope tối thiểu <code>drive.file</code>):</strong> Không đăng nhập hay đổi được mật khẩu/2FA; không đọc, liệt kê, tải về, sửa hay xóa file cá nhân có sẵn trên Google Drive; không truy cập được Gmail, Google Photos, Calendar, Contacts hay thanh toán.</li>
        <li><strong>Kẻ xấu LÀM ĐƯỢC gì:</strong> Đọc danh sách <code>email</code>, <code>alias</code>, ghi chú <code>purpose</code>, <code>manualPlan</code>, <code>expiresAt</code> trong file; xem dung lượng Drive; upload file rác làm đầy bộ nhớ Drive (do scope <code>drive.file</code> cho phép tạo file mới); hoặc dùng ké quota API nếu bạn dùng chế độ BYO (<code>clientId</code>/<code>clientSecret</code>).</li>
      </ul>
      <p><strong>Cách xử lý ngay lập tức:</strong></p>
      <ol>
        <li>Chạy <code>gdc remove &lt;alias&gt;</code> cho từng tài khoản, hoặc vào <a class="text-link" href="https://myaccount.google.com/permissions">Google Account Permissions</a> và thu hồi quyền của <strong>GDC Storage Check</strong>.</li>
        <li>Nếu dùng chế độ BYO, xóa OAuth Client cũ trong Google Cloud Console và tạo cặp mới.</li>
        <li>Chạy lại <code>gdc add &lt;alias&gt;</code> để cấp bộ token mới hoàn toàn sạch.</li>
      </ol>
    </section>
  </div>
`;

export const LANDING_HTML = renderPage({
  title: "GDC Storage Check — Multi-Account Google Drive Quota CLI",
  description:
    "Open-source CLI to check Google Drive storage usage, free capacity, and plan tiers across multiple Google accounts in parallel from your terminal.",
  canonicalPath: "/",
  activeNav: "home",
  body: LANDING_BODY,
  extraScript: LANDING_SCRIPT,
});

export const PRIVACY_HTML = renderPage({
  title: "Privacy Policy — GDC Storage Check",
  description:
    "Privacy Policy and Google API Services User Data Policy compliance for GDC Storage Check and its stateless OAuth broker at gdc.3tsmart.com.",
  canonicalPath: "/privacy",
  activeNav: "privacy",
  body: PRIVACY_BODY,
});

export const FAQ_HTML = renderPage({
  title: "FAQ — GDC Storage Check",
  description:
    "Bilingual (English and Vietnamese) security FAQ and token recovery steps for GDC Storage Check.",
  canonicalPath: "/faq",
  activeNav: "faq",
  body: FAQ_BODY,
});
