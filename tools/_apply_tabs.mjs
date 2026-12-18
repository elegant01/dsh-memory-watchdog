import { readFileSync, writeFileSync } from "node:fs";

const file = "lib/client/index.js";
let src = readFileSync(file, "utf8");
const orig = src;

const fail = (msg) => {
  console.error("ABORT:", msg);
  process.exit(1);
};

const replaceOnce = (oldStr, newStr, label) => {
  const count = src.split(oldStr).length - 1;
  if (count !== 1) fail(`${label}: expected 1 occurrence, found ${count}`);
  src = src.replace(oldStr, newStr);
};

// ---- 1. Section supports hidden ----
replaceOnce(
  `    function Section(props) {
      return h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 6, paddingTop: 10, borderTop: "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)" } },`,
  `    function Section(props) {
      return h(
        "div",
        { style: { display: props.hidden ? "none" : "flex", flexDirection: "column", gap: 6, paddingTop: props.hidden ? 0 : 10, borderTop: props.hidden ? "none" : "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)" } },`,
  "Section"
);

// ---- 2. tab state ----
replaceOnce(
  `      const [chartRange, setChartRange] = useState("24h");`,
  `      const [chartRange, setChartRange] = useState("24h");
      const [tab, setTab] = useState("overview");`,
  "tab-state"
);

// ---- 3. insert tab bar before the health Section ----
replaceOnce(
  `          busy.message ? h(TextRow, null, busy.message) : null,
          h(
            Section,
            { title: safeT(t, "healthTitle") },`,
  `          busy.message ? h(TextRow, null, busy.message) : null,
          h(
            "div",
            { role: "tablist", style: { display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)", paddingBottom: 8 } },
            ...[
              ["overview", "tabOverview"],
              ["memory", "tabMemory"],
              ["diagnostics", "tabDiagnostics"],
              ["insights", "tabInsights"],
            ].map(([value, key]) =>
              h(
                "button",
                {
                  key: value,
                  type: "button",
                  role: "tab",
                  "aria-selected": tab === value,
                  onClick: () => setTab(value),
                  style: {
                    font: "inherit",
                    fontSize: 12,
                    padding: "5px 12px",
                    borderRadius: "var(--dsw-radius-md, 8px)",
                    border: "1px solid " + (tab === value ? "var(--dsw-alias-border-accent, #6b8cff)" : "var(--dsw-alias-border-l2, #e5e7eb)"),
                    background: tab === value ? "var(--dsw-alias-bg-accent-weak, rgba(107,140,255,0.12))" : "transparent",
                    color: tab === value ? "var(--dsw-alias-label-primary, #1f2328)" : "var(--dsw-alias-label-secondary, #5c6570)",
                    fontWeight: tab === value ? 600 : 400,
                    cursor: "pointer",
                  },
                },
                safeT(t, key)
              )
            )
          ),
          h(
            Section,
            { title: safeT(t, "healthTitle"), hidden: tab !== "overview" },`,
  "tabbar"
);

// ---- 4. add hidden to remaining sections ----
const groups = [
  ["adviceTitle", "overview", false],
  ["rendererTitle", "memory", false],
  ["minidumpTitle", "diagnostics", false],
  ["attributionTitle", "memory", false],
  ["orphanTitle", "diagnostics", false],
  ["systemTitle", "memory", false],
  ["unattributedTitle", "memory", false],
  ["crashTitle", "diagnostics", true],
  ["historyTitle", "diagnostics", false],
  ["incidentTitle", "diagnostics", false],
  ["trendTitle", "insights", false],
  ["forecastTitle", "insights", false],
  ["chartTitle", "insights", false],
  ["suspectTitle", "insights", false],
  ["preRestartTitle", "diagnostics", false],
  ["rendererSampleTitle", "memory", false],
  ["autoActionTitle", "insights", false],
  ["pluginTitle", "memory", false],
  ["signalsTitle", "memory", false],
  ["resumeTitle", "diagnostics", false],
];

for (const [key, tab, hasArgs] of groups) {
  if (hasArgs) {
    replaceOnce(
      `{ title: safeT(t, "${key}", { days: crashes.days ?? 7 }) },`,
      `{ title: safeT(t, "${key}", { days: crashes.days ?? 7 }), hidden: tab !== "${tab}" },`,
      `hidden:${key}`
    );
  } else {
    replaceOnce(
      `{ title: safeT(t, "${key}") },`,
      `{ title: safeT(t, "${key}"), hidden: tab !== "${tab}" },`,
      `hidden:${key}`
    );
  }
}

// ---- 5. locale keys (zh + en) ----
replaceOnce(
  `      generalRowTitle: "内存守护",
      generalRowMeta: "自动重启：{restart} · 崩溃续接：{resume}",`,
  `      generalRowTitle: "内存守护",
      generalRowMeta: "自动重启：{restart} · 崩溃续接：{resume}",
      tabOverview: "概览",
      tabMemory: "内存",
      tabDiagnostics: "诊断",
      tabInsights: "洞察",
      openPanel: "打开内存守护面板",
      openPanelHint: "打开插件页查看完整内存守护面板",`,
  "locale-zh"
);

replaceOnce(
  `      generalRowTitle: "Memory guard",
      generalRowMeta: "Auto restart: {restart} · Crash resume: {resume}",`,
  `      generalRowTitle: "Memory guard",
      generalRowMeta: "Auto restart: {restart} · Crash resume: {resume}",
      tabOverview: "Overview",
      tabMemory: "Memory",
      tabDiagnostics: "Diagnostics",
      tabInsights: "Insights",
      openPanel: "Open memory guard panel",
      openPanelHint: "Open the plugin page for the full memory guard panel",`,
  "locale-en"
);

// ---- 6. GeneralStatusRow: settings-page entry button ----
replaceOnce(
  `        h(
          "div",
          { style: { fontSize: 12, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } },
          safeT(t, "generalRowMeta", { restart: toggle(autoRestart.enabled), resume: toggle(resume.enabled) })
        )
      );`,
  `        h(
          "div",
          { style: { fontSize: 12, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } },
          safeT(t, "generalRowMeta", { restart: toggle(autoRestart.enabled), resume: toggle(resume.enabled) })
        ),
        typeof props.onOpen === "function"
          ? h(
              "button",
              {
                type: "button",
                onClick: props.onOpen,
                title: safeT(t, "openPanelHint"),
                style: { alignSelf: "flex-start", marginTop: 2, font: "inherit", fontSize: 12, padding: "4px 10px", borderRadius: "var(--dsw-radius-md, 8px)", border: "1px solid var(--dsw-alias-border-l2, #e5e7eb)", background: "transparent", color: "var(--dsw-alias-label-primary, #1f2328)", cursor: "pointer" },
              },
              safeT(t, "openPanel")
            )
          : null
      );`,
  "general-row-button"
);

// ---- 7. pass onOpen from registration ----
replaceOnce(
  `            (ownerProps = {}) => h(GeneralStatusRow, { t: ownerProps.t || t })`,
  `            (ownerProps = {}) =>
              h(GeneralStatusRow, {
                t: ownerProps.t || t,
                onOpen: () => {
                  try {
                    const nav = typeof ctx.reflect?.get === "function" ? ctx.reflect.get("pluginNavigation", false) : null;
                    if (nav && typeof nav.openBundle === "function") {
                      nav.openBundle("dsh-memory-watchdog");
                      return;
                    }
                  } catch {}
                  try {
                    if (typeof window !== "undefined" && window.location) window.location.hash = "#/plugins";
                  } catch {}
                },
              })`,
  "general-row-registration"
);

if (src === orig) fail("no changes applied");
writeFileSync(file, src, "utf8");
console.log("OK applied; bytes", Buffer.byteLength(src));
