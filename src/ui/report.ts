import type { AccountCheckResult } from "./table.js";

export interface HtmlReportOptions {
  title?: string;
  si?: boolean;
  groupFilter?: string;
  sort?: "free" | "used" | "percent" | "alias";
  checkedAt?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Render a self-contained, offline interactive HTML storage report with SVG charts.
 */
export function renderHtmlReport(
  results: AccountCheckResult[],
  options?: HtmlReportOptions
): string {
  const title = options?.title?.trim() || "GDC Storage Report";
  const si = Boolean(options?.si);
  const checkedAt = options?.checkedAt || new Date().toISOString();
  const groupFilter = options?.groupFilter?.trim() || "";
  const sort = options?.sort || "percent";

  const payload = safeJsonForScript({
    title,
    si,
    checkedAt,
    groupFilter,
    sort,
    results,
  });

  const safeTitle = escapeHtml(title);
  const safeGroupBadge = groupFilter
    ? `<span class="badge badge-accent">Group: ${escapeHtml(groupFilter)}</span>`
    : "";

  return `<!doctype html>
<html lang="vi" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:;">
<title>${safeTitle}</title>
<style>
  :root {
    color-scheme: dark;
    --bg: #0b0f17;
    --surface: #121826;
    --surface-2: #182032;
    --border: #253047;
    --text: #e6edf7;
    --muted: #93a1b8;
    --accent: #3b82f6;
    --accent-soft: rgba(59, 130, 246, 0.16);
    --green: #22c55e;
    --yellow: #f59e0b;
    --red: #ef4444;
    --cyan: #06b6d4;
    --drive: #3b82f6;
    --other: #a855f7;
    --trash: #f97316;
    --shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  }
  html[data-theme="light"] {
    color-scheme: light;
    --bg: #f4f7fb;
    --surface: #ffffff;
    --surface-2: #f8fafc;
    --border: #dbe3ee;
    --text: #0f172a;
    --muted: #64748b;
    --accent: #2563eb;
    --accent-soft: rgba(37, 99, 235, 0.1);
    --green: #16a34a;
    --yellow: #d97706;
    --red: #dc2626;
    --cyan: #0891b2;
    --drive: #2563eb;
    --other: #9333ea;
    --trash: #ea580c;
    --shadow: 0 8px 24px rgba(15, 23, 42, 0.08);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
  }
  .container {
    max-width: 1380px;
    margin: 0 auto;
    padding: 24px 20px 48px;
  }
  .header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 22px;
  }
  .title-wrap h1 {
    margin: 0 0 6px;
    font-size: 24px;
    letter-spacing: -0.02em;
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .meta {
    color: var(--muted);
    font-size: 13px;
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    align-items: center;
  }
  .actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .btn {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    padding: 8px 13px;
    border-radius: 9px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .btn:hover {
    border-color: var(--accent);
    background: var(--surface-2);
  }
  .badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    white-space: nowrap;
  }
  .badge-accent {
    background: var(--accent-soft);
    border-color: rgba(59, 130, 246, 0.35);
    color: var(--accent);
  }
  .badge-warn {
    background: rgba(245, 158, 11, 0.14);
    border-color: rgba(245, 158, 11, 0.35);
    color: var(--yellow);
  }
  .badge-crit {
    background: rgba(239, 68, 68, 0.14);
    border-color: rgba(239, 68, 68, 0.35);
    color: var(--red);
  }
  .badge-ok {
    background: rgba(34, 197, 94, 0.14);
    border-color: rgba(34, 197, 94, 0.35);
    color: var(--green);
  }
  .badge-info {
    background: rgba(6, 182, 212, 0.14);
    border-color: rgba(6, 182, 212, 0.35);
    color: var(--cyan);
  }
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
    margin-bottom: 18px;
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 16px 18px;
    box-shadow: var(--shadow);
    min-width: 0;
  }
  .kpi-label {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    margin-bottom: 6px;
    font-weight: 600;
  }
  .kpi-value {
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.02em;
    margin-bottom: 4px;
  }
  .kpi-sub {
    font-size: 12.5px;
    color: var(--muted);
  }
  .charts-grid {
    display: grid;
    grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
    gap: 14px;
    margin-bottom: 18px;
  }
  .card-title {
    margin: 0 0 12px;
    font-size: 15px;
    font-weight: 700;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .donut-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
  }
  .legend {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .legend-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
    padding: 6px 10px;
    background: var(--surface-2);
    border-radius: 8px;
    border: 1px solid var(--border);
  }
  .legend-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .bar-chart-box {
    width: 100%;
    overflow-x: auto;
  }
  #bars-svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
  }
  .filter-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .pill {
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--muted);
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .pill.active {
    background: var(--accent);
    border-color: var(--accent);
    color: #ffffff;
  }
  .controls {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .input, .select {
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    padding: 7px 11px;
    border-radius: 8px;
    font-size: 13px;
  }
  .input { min-width: 210px; }
  .table-wrap {
    width: 100%;
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12.5px;
  }
  th, td {
    text-align: left;
    padding: 9px 7px;
    border-bottom: 1px solid var(--border);
    vertical-align: middle;
  }
  th {
    color: var(--muted);
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-weight: 700;
    white-space: nowrap;
  }
  th.num, td.num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  tbody tr:hover {
    background: var(--surface-2);
  }
  .progress-cell {
    min-width: 116px;
  }
  .groups-cell {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .progress-track {
    width: 100%;
    height: 8px;
    border-radius: 999px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    overflow: hidden;
    margin-bottom: 4px;
  }
  .progress-fill {
    height: 100%;
    border-radius: 999px;
  }
  .muted { color: var(--muted); font-size: 12px; }
  .empty-state {
    text-align: center;
    padding: 28px 16px;
    color: var(--muted);
  }
  .tooltip {
    position: fixed;
    pointer-events: none;
    z-index: 50;
    background: #0f172a;
    color: #f8fafc;
    border: 1px solid #334155;
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 12px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    display: none;
    max-width: 280px;
  }
  @media (max-width: 1024px) {
    .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .charts-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 640px) {
    .container { padding: 16px 12px 32px; }
    .kpi-grid { grid-template-columns: 1fr; }
    .input { width: 100%; min-width: 0; }
    .controls { width: 100%; }
    .select { flex: 1; }
  }
  @media print {
    .actions, .toolbar { display: none !important; }
    body { background: #ffffff; color: #000000; }
    .card { box-shadow: none; break-inside: avoid; }
  }
</style>
</head>
<body>
<div class="container">
  <header class="header">
    <div class="title-wrap">
      <h1>${safeTitle} ${safeGroupBadge}</h1>
      <div class="meta">
        <span>Generated: <strong id="checked-at"></strong></span>
        <span>Units: <strong>${si ? "SI (1000)" : "Binary (1024)"}</strong></span>
      </div>
    </div>
    <div class="actions">
      <button type="button" class="btn" id="theme-toggle">Light Mode</button>
      <button type="button" class="btn" id="export-csv-btn">Export CSV</button>
      <button type="button" class="btn" id="print-btn">Print / PDF</button>
    </div>
  </header>

  <section class="kpi-grid" id="kpi-grid"></section>

  <section class="charts-grid">
    <div class="card">
      <div class="card-title">
        <span>Service Breakdown</span>
        <span class="muted" id="donut-subtitle"></span>
      </div>
      <div class="donut-wrap">
        <svg id="donut-svg" viewBox="0 0 220 220" width="210" height="210" aria-label="Service breakdown donut chart"></svg>
        <div class="legend" id="donut-legend"></div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Account Storage Usage</span>
        <span class="muted">Drive · Gmail+Photos · Trash</span>
      </div>
      <div class="bar-chart-box">
        <svg id="bars-svg" width="100%" aria-label="Per-account storage bar chart"></svg>
      </div>
    </div>
  </section>

  <section class="card">
    <div class="toolbar">
      <div class="filter-pills" id="group-pills"></div>
      <div class="controls">
        <input class="input" id="search-input" type="search" placeholder="Tìm alias, email, purpose, plan...">
        <select class="select" id="status-filter" aria-label="Filter by status">
          <option value="all">Tất cả trạng thái</option>
          <option value="alerts">Cảnh báo (≥80% / Lỗi)</option>
          <option value="downgraded">Tụt gói (Downgraded)</option>
          <option value="error">Lỗi token / API</option>
        </select>
        <select class="select" id="sort-select" aria-label="Sort accounts">
          <option value="percent">Sắp xếp: % Đã dùng</option>
          <option value="used">Sắp xếp: Đã dùng</option>
          <option value="free">Sắp xếp: Còn trống</option>
          <option value="alias">Sắp xếp: Alias A-Z</option>
        </select>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Alias</th>
            <th>Email</th>
            <th>Groups</th>
            <th>Purpose</th>
            <th>Plan / Status</th>
            <th class="num">Used</th>
            <th class="num">Free</th>
            <th class="num">Total</th>
            <th>Usage</th>
            <th class="num">Drive (Active)</th>
            <th class="num">Gmail+Photos</th>
            <th class="num">Trash</th>
            <th>Expires</th>
          </tr>
        </thead>
        <tbody id="accounts-tbody"></tbody>
      </table>
    </div>
  </section>
</div>
<div class="tooltip" id="tooltip"></div>

<script id="gdc-data" type="application/json">${payload}</script>
<script>
(() => {
  const DATA = JSON.parse(document.getElementById("gdc-data").textContent || "{}");
  const SI = Boolean(DATA.si);
  const UNITS = ["B", "KB", "MB", "GB", "TB", "PB"];
  const SVG_NS = "http://www.w3.org/2000/svg";

  function formatBytes(bytes) {
    if (bytes === null || bytes === undefined) return "Unlimited";
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const base = SI ? 1000 : 1024;
    let value = bytes;
    let idx = 0;
    while (value >= base && idx < UNITS.length - 1) {
      value /= base;
      idx += 1;
    }
    if (idx === 0) return Math.round(value) + " B";
    const decimals = value >= 100 ? 0 : value >= 10 ? 1 : 2;
    return Number(value.toFixed(decimals)).toString() + " " + UNITS[idx];
  }

  function esc(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    return node;
  }

  const state = {
    group: "ALL",
    search: "",
    status: "all",
    sort: DATA.sort || "percent",
  };
  document.getElementById("sort-select").value = state.sort;

  const checkedDate = new Date(DATA.checkedAt);
  document.getElementById("checked-at").textContent = Number.isNaN(checkedDate.getTime())
    ? DATA.checkedAt
    : checkedDate.toLocaleString("vi-VN");

  const allGroups = [];
  const seenGroup = new Set();
  for (const r of DATA.results || []) {
    for (const g of r.groups || []) {
      const low = String(g).toLowerCase();
      if (low && !seenGroup.has(low)) {
        seenGroup.add(low);
        allGroups.push(low);
      }
    }
  }

  const tooltip = document.getElementById("tooltip");
  function showTip(evt, html) {
    tooltip.innerHTML = html;
    tooltip.style.display = "block";
    const pad = 12;
    const left = Math.min(window.innerWidth - 290, evt.clientX + pad);
    const top = Math.min(window.innerHeight - 100, evt.clientY + pad);
    tooltip.style.left = Math.max(8, left) + "px";
    tooltip.style.top = Math.max(8, top) + "px";
  }
  function hideTip() {
    tooltip.style.display = "none";
  }

  function getFilteredResults() {
    const needle = state.search.trim().toLowerCase();
    const list = (DATA.results || []).filter((r) => {
      if (state.group !== "ALL") {
        const gs = (r.groups || []).map((g) => String(g).toLowerCase());
        if (!gs.includes(state.group)) return false;
      }
      if (state.status === "error" && r.ok) return false;
      if (state.status === "downgraded" && (!r.ok || r.plan?.change !== "downgraded")) return false;
      if (state.status === "alerts") {
        const isAlert = !r.ok || r.quota?.status === "warning" || r.quota?.status === "critical" || r.plan?.change === "downgraded";
        if (!isAlert) return false;
      }
      if (needle) {
        const hay = [
          r.alias,
          r.email,
          r.purpose || "",
          r.ok ? r.plan?.displayPlan || "" : r.error || "",
          (r.groups || []).join(" "),
        ].join(" ").toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (state.sort === "alias") return a.alias.localeCompare(b.alias);
      if (!a.ok && !b.ok) return a.alias.localeCompare(b.alias);
      if (!a.ok) return 1;
      if (!b.ok) return -1;
      if (state.sort === "used") return b.quota.usageBytes - a.quota.usageBytes;
      if (state.sort === "free") {
        const af = a.quota.freeBytes === null ? Infinity : a.quota.freeBytes;
        const bf = b.quota.freeBytes === null ? Infinity : b.quota.freeBytes;
        if (af === bf) return a.alias.localeCompare(b.alias);
        return bf - af;
      }
      return (b.quota.usagePercent ?? -1) - (a.quota.usagePercent ?? -1);
    });
    return list;
  }

  function renderPills() {
    const container = document.getElementById("group-pills");
    const pills = [{ key: "ALL", label: "All (" + (DATA.results || []).length + ")" }];
    for (const g of allGroups) {
      const count = (DATA.results || []).filter((r) =>
        (r.groups || []).map((x) => String(x).toLowerCase()).includes(g)
      ).length;
      pills.push({ key: g, label: g + " (" + count + ")" });
    }
    container.innerHTML = pills
      .map(
        (p) =>
          '<button type="button" class="pill ' +
          (state.group === p.key ? "active" : "") +
          '" data-group="' +
          esc(p.key) +
          '">' +
          esc(p.label) +
          "</button>"
      )
      .join("");
    container.querySelectorAll("button[data-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.group = btn.getAttribute("data-group") || "ALL";
        renderAll();
      });
    });
  }

  function renderKpis(items) {
    const ok = items.filter((r) => r.ok);
    const failed = items.length - ok.length;
    const totalUsed = ok.reduce((s, r) => s + r.quota.usageBytes, 0);
    const limitedUsed = ok
      .filter((r) => r.quota.limitBytes !== null)
      .reduce((s, r) => s + r.quota.usageBytes, 0);
    const totalFree = ok.reduce((s, r) => s + (r.quota.freeBytes || 0), 0);
    const totalCap = ok.reduce((s, r) => s + (r.quota.limitBytes || 0), 0);
    const hasUnlimited = ok.some((r) => r.quota.limitBytes === null);
    const totalTrash = ok.reduce((s, r) => s + r.quota.usageInDriveTrashBytes, 0);
    const quotaAlerts = ok.filter(
      (r) => r.quota.status === "warning" || r.quota.status === "critical" || r.plan?.change === "downgraded"
    ).length;
    const alerts = quotaAlerts + failed;
    const usedPct = totalCap > 0 ? ((limitedUsed / totalCap) * 100).toFixed(1) + "%" : "N/A";
    const capacityText =
      totalCap > 0
        ? formatBytes(totalCap) + (hasUnlimited ? "+Unlimited" : "") + " (" + usedPct + ")"
        : hasUnlimited
          ? "Unlimited"
          : "0 B";

    const cards = [
      {
        label: "Accounts",
        value: ok.length + " / " + items.length,
        sub: failed > 0 ? failed + " tài khoản lỗi API/token" : "Tất cả kết nối bình thường",
      },
      {
        label: "Total Used",
        value: formatBytes(totalUsed),
        sub: "Capacity: " + capacityText,
      },
      {
        label: "Total Free",
        value: formatBytes(totalFree) + (hasUnlimited ? "+" : ""),
        sub: hasUnlimited ? "Bao gồm tài khoản Unlimited" : "Dung lượng trống khả dụng",
      },
      {
        label: "Trash & Alerts",
        value: formatBytes(totalTrash),
        sub: alerts + " cảnh báo (≥80% / tụt gói / lỗi)",
      },
    ];

    document.getElementById("kpi-grid").innerHTML = cards
      .map(
        (c) =>
          '<div class="card"><div class="kpi-label">' +
          esc(c.label) +
          '</div><div class="kpi-value">' +
          esc(c.value) +
          '</div><div class="kpi-sub">' +
          esc(c.sub) +
          "</div></div>"
      )
      .join("");
  }

  function renderDonut(items) {
    const svg = document.getElementById("donut-svg");
    const legend = document.getElementById("donut-legend");
    const subtitle = document.getElementById("donut-subtitle");
    svg.innerHTML = "";

    const ok = items.filter((r) => r.ok);
    const driveActive = ok.reduce(
      (s, r) => s + Math.max(0, r.quota.usageInDriveBytes - r.quota.usageInDriveTrashBytes),
      0
    );
    const other = ok.reduce((s, r) => s + r.quota.otherUsageBytes, 0);
    const trash = ok.reduce((s, r) => s + r.quota.usageInDriveTrashBytes, 0);
    const total = driveActive + other + trash;
    subtitle.textContent = formatBytes(total);

    const slices = [
      { label: "Google Drive (Active)", value: driveActive, color: "var(--drive)" },
      { label: "Gmail + Photos", value: other, color: "var(--other)" },
      { label: "Drive Trash", value: trash, color: "var(--trash)" },
    ];

    const cx = 110;
    const cy = 110;
    const radius = 78;
    const strokeWidth = 28;
    const circumference = 2 * Math.PI * radius;

    svg.appendChild(
      svgEl("circle", {
        cx,
        cy,
        r: radius,
        fill: "none",
        stroke: "var(--surface-2)",
        "stroke-width": strokeWidth,
      })
    );

    if (total > 0) {
      let offset = 0;
      for (const s of slices) {
        if (s.value <= 0) continue;
        const fraction = s.value / total;
        const dash = fraction * circumference;
        const seg = svgEl("circle", {
          cx,
          cy,
          r: radius,
          fill: "none",
          stroke: s.color,
          "stroke-width": strokeWidth,
          "stroke-dasharray": dash + " " + (circumference - dash),
          "stroke-dashoffset": -offset,
          transform: "rotate(-90 " + cx + " " + cy + ")",
          style: "cursor:pointer",
        });
        seg.addEventListener("mousemove", (e) =>
          showTip(
            e,
            "<strong>" + esc(s.label) + "</strong><br>" + formatBytes(s.value) + " (" + (fraction * 100).toFixed(1) + "%)"
          )
        );
        seg.addEventListener("mouseleave", hideTip);
        svg.appendChild(seg);
        offset += dash;
      }
    }

    const t1 = svgEl("text", {
      x: cx,
      y: cy - 4,
      "text-anchor": "middle",
      fill: "var(--text)",
      "font-size": "18",
      "font-weight": "700",
    });
    t1.textContent = formatBytes(total);
    svg.appendChild(t1);

    const t2 = svgEl("text", {
      x: cx,
      y: cy + 16,
      "text-anchor": "middle",
      fill: "var(--muted)",
      "font-size": "11",
    });
    t2.textContent = "Total Used";
    svg.appendChild(t2);

    legend.innerHTML = slices
      .map((s) => {
        const pct = total > 0 ? ((s.value / total) * 100).toFixed(1) : "0.0";
        return (
          '<div class="legend-item"><span class="legend-left"><span class="dot" style="background:' +
          s.color +
          '"></span><span>' +
          esc(s.label) +
          '</span></span><strong>' +
          esc(formatBytes(s.value)) +
          " (" +
          pct +
          "%)</strong></div>"
        );
      })
      .join("");
  }

  function renderBars(items) {
    const svg = document.getElementById("bars-svg");
    svg.innerHTML = "";
    const width = 760;
    const rowH = 34;
    const topPad = 10;
    const labelW = 148;
    const rightW = 140;
    const barW = width - labelW - rightW;
    const height = Math.max(120, topPad + items.length * rowH + 10);

    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.removeAttribute("height");

    if (items.length === 0) {
      const txt = svgEl("text", {
        x: width / 2,
        y: height / 2,
        "text-anchor": "middle",
        fill: "var(--muted)",
        "font-size": "13",
      });
      txt.textContent = "Không có tài khoản nào khớp bộ lọc.";
      svg.appendChild(txt);
      return;
    }

    items.forEach((r, idx) => {
      const y = topPad + idx * rowH;
      const g = svgEl("g");

      const label = svgEl("text", {
        x: 4,
        y: y + 18,
        fill: "var(--text)",
        "font-size": "12.5",
        "font-weight": "600",
      });
      label.textContent = r.alias.length > 18 ? r.alias.slice(0, 17) + "…" : r.alias;
      g.appendChild(label);

      g.appendChild(
        svgEl("rect", {
          x: labelW,
          y: y + 6,
          width: barW,
          height: 16,
          rx: 5,
          fill: "var(--surface-2)",
          stroke: "var(--border)",
          "stroke-width": 1,
        })
      );

      if (!r.ok) {
        const errTxt = svgEl("text", {
          x: labelW + 8,
          y: y + 18,
          fill: "var(--red)",
          "font-size": "11.5",
          "font-weight": "600",
        });
        errTxt.textContent = "ERROR: " + r.error.slice(0, 48);
        g.appendChild(errTxt);
      } else if (r.quota.limitBytes === null) {
        g.appendChild(
          svgEl("rect", {
            x: labelW,
            y: y + 6,
            width: Math.min(barW, 120),
            height: 16,
            rx: 5,
            fill: "var(--cyan)",
          })
        );
      } else {
        const limit = Math.max(1, r.quota.limitBytes);
        const driveActive = Math.max(0, r.quota.usageInDriveBytes - r.quota.usageInDriveTrashBytes);
        const other = r.quota.otherUsageBytes;
        const trash = r.quota.usageInDriveTrashBytes;

        const wDrive = Math.min(barW, (driveActive / limit) * barW);
        const wOther = Math.min(barW - wDrive, (other / limit) * barW);
        const wTrash = Math.min(barW - wDrive - wOther, (trash / limit) * barW);

        let curX = labelW;
        const segs = [
          { w: wDrive, color: "var(--drive)" },
          { w: wOther, color: "var(--other)" },
          { w: wTrash, color: "var(--trash)" },
        ];
        for (const s of segs) {
          if (s.w <= 0.5) continue;
          g.appendChild(
            svgEl("rect", {
              x: curX,
              y: y + 6,
              width: s.w,
              height: 16,
              rx: 3,
              fill: s.color,
            })
          );
          curX += s.w;
        }
      }

      const rightLabel = svgEl("text", {
        x: labelW + barW + 10,
        y: y + 18,
        fill: !r.ok
          ? "var(--red)"
          : r.quota.status === "critical"
            ? "var(--red)"
            : r.quota.status === "warning"
              ? "var(--yellow)"
              : "var(--muted)",
        "font-size": "12",
        "font-weight": "600",
      });
      rightLabel.textContent = !r.ok
        ? "FAILED"
        : r.quota.usagePercent === null
          ? formatBytes(r.quota.usageBytes) + " / Unlim"
          : r.quota.usagePercent.toFixed(1) + "% · " + formatBytes(r.quota.usageBytes);
      g.appendChild(rightLabel);

      g.style.cursor = "pointer";
      g.addEventListener("mousemove", (e) => {
        if (!r.ok) {
          showTip(e, "<strong>" + esc(r.alias) + "</strong><br>" + esc(r.error));
          return;
        }
        const driveActive = Math.max(0, r.quota.usageInDriveBytes - r.quota.usageInDriveTrashBytes);
        showTip(
          e,
          "<strong>" +
            esc(r.alias) +
            "</strong> (" +
            esc(r.email) +
            ")<br>Drive: " +
            formatBytes(driveActive) +
            "<br>Gmail+Photos: " +
            formatBytes(r.quota.otherUsageBytes) +
            "<br>Trash: " +
            formatBytes(r.quota.usageInDriveTrashBytes) +
            "<br>Free: " +
            formatBytes(r.quota.freeBytes)
        );
      });
      g.addEventListener("mouseleave", hideTip);
      svg.appendChild(g);
    });
  }

  function renderTable(items) {
    const tbody = document.getElementById("accounts-tbody");
    if (items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="13" class="empty-state">Không có tài khoản nào khớp bộ lọc hiện tại.</td></tr>';
      return;
    }

    tbody.innerHTML = items
      .map((r) => {
        const groupsHtml = (r.groups || []).length
          ? '<div class="groups-cell">' +
            r.groups.map((g) => '<span class="badge badge-accent">' + esc(g) + "</span>").join("") +
            "</div>"
          : '<span class="muted">-</span>';

        if (!r.ok) {
          return (
            "<tr>" +
            "<td><strong>" + esc(r.alias) + "</strong></td>" +
            "<td>" + esc(r.email) + "</td>" +
            "<td>" + groupsHtml + "</td>" +
            "<td>" + esc(r.purpose || "-") + "</td>" +
            '<td><span class="badge badge-crit">ERROR: ' + esc(r.error) + "</span></td>" +
            '<td class="num">-</td><td class="num">-</td><td class="num">-</td>' +
            '<td><span class="badge badge-crit">FAILED</span></td>' +
            '<td class="num">-</td><td class="num">-</td><td class="num">-</td>' +
            "<td>" + esc(r.expiresAt || "-") + "</td>" +
            "</tr>"
          );
        }

        const pct = r.quota.usagePercent;
        const barColor =
          r.quota.status === "critical"
            ? "var(--red)"
            : r.quota.status === "warning"
              ? "var(--yellow)"
              : r.quota.status === "unlimited"
                ? "var(--cyan)"
                : "var(--green)";
        const planBadgeClass =
          r.plan.change === "downgraded"
            ? "badge-crit"
            : r.plan.change === "upgraded"
              ? "badge-info"
              : "badge-ok";

        const barWidth = pct === null ? 100 : Math.max(2, Math.min(100, pct));
        const pctLabel = pct === null ? "Unlimited" : pct.toFixed(1) + "%";

        const driveActive = Math.max(0, r.quota.usageInDriveBytes - r.quota.usageInDriveTrashBytes);
        return (
          "<tr>" +
          "<td><strong>" + esc(r.alias) + "</strong></td>" +
          "<td>" + esc(r.email) + "</td>" +
          "<td>" + groupsHtml + "</td>" +
          "<td>" + esc(r.purpose || "-") + "</td>" +
          '<td><span class="badge ' + planBadgeClass + '">' + esc(r.plan.displayPlan) + "</span></td>" +
          '<td class="num">' + esc(formatBytes(r.quota.usageBytes)) + "</td>" +
          '<td class="num">' + esc(formatBytes(r.quota.freeBytes)) + "</td>" +
          '<td class="num">' + esc(formatBytes(r.quota.limitBytes)) + "</td>" +
          '<td class="progress-cell"><div class="progress-track"><div class="progress-fill" style="width:' +
          barWidth +
          "%;background:" +
          barColor +
          '"></div></div><span class="muted">' +
          esc(pctLabel) +
          "</span></td>" +
          '<td class="num">' + esc(formatBytes(driveActive)) + "</td>" +
          '<td class="num">' + esc(formatBytes(r.quota.otherUsageBytes)) + "</td>" +
          '<td class="num">' + esc(formatBytes(r.quota.usageInDriveTrashBytes)) + "</td>" +
          "<td>" + esc(r.expiresAt || "-") + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderAll() {
    renderPills();
    const filtered = getFilteredResults();
    renderKpis(filtered);
    renderDonut(filtered);
    renderBars(filtered);
    renderTable(filtered);
  }

  document.getElementById("search-input").addEventListener("input", (e) => {
    state.search = e.target.value || "";
    renderAll();
  });
  document.getElementById("status-filter").addEventListener("change", (e) => {
    state.status = e.target.value || "all";
    renderAll();
  });
  document.getElementById("sort-select").addEventListener("change", (e) => {
    state.sort = e.target.value || "percent";
    renderAll();
  });

  const themeBtn = document.getElementById("theme-toggle");
  themeBtn.addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    themeBtn.textContent = next === "dark" ? "Light Mode" : "Dark Mode";
  });

  document.getElementById("print-btn").addEventListener("click", () => window.print());

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const filtered = getFilteredResults();
    const csvEsc = (v) => {
      const raw = String(v ?? "");
      const safe =
        /^[=+@\\t\\r-]/.test(raw) && !/^-?\\d+(\\.\\d+)?$/.test(raw)
          ? "'" + raw
          : raw;
      return /[",\\n\\r]/.test(safe) ? '"' + safe.replace(/"/g, '""') + '"' : safe;
    };
    const header = [
      "alias",
      "email",
      "groups",
      "purpose",
      "plan",
      "status",
      "used_bytes",
      "free_bytes",
      "limit_bytes",
      "drive_bytes",
      "other_bytes",
      "trash_bytes",
      "expires_at",
      "error",
    ];
    const rows = [header.join(",")];
    for (const r of filtered) {
      rows.push(
        [
          r.alias,
          r.email,
          (r.groups || []).join("|"),
          r.purpose || "",
          r.ok ? r.plan.displayPlan : "",
          r.ok ? r.quota.status : "error",
          r.ok ? r.quota.usageBytes : "",
          r.ok && r.quota.freeBytes !== null ? r.quota.freeBytes : "",
          r.ok && r.quota.limitBytes !== null ? r.quota.limitBytes : "",
          r.ok ? r.quota.usageInDriveBytes : "",
          r.ok ? r.quota.otherUsageBytes : "",
          r.ok ? r.quota.usageInDriveTrashBytes : "",
          r.expiresAt || "",
          r.ok ? "" : r.error,
        ]
          .map(csvEsc)
          .join(",")
      );
    }
    const blob = new Blob([rows.join("\\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gdc-report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  renderAll();
})();
</script>
</body>
</html>
`;
}
