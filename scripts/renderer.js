export const MODULE_ID = "slopcoded-moonlyrics";
export const LEGACY_MODULE_ID = "pm-lyrics";

export function t(key, data = null) {
  if (!game?.i18n) return key;
  return data ? game.i18n.format(key, data) : game.i18n.localize(key);
}

export const POSITIONS = ["bottom", "lower", "center", "upper", "top"];

export const DEFAULT_CONFIG = {
  enabled: true,
  loopLyrics: true,
  offset: 0,
  style: {
    font: "'Cormorant Garamond', 'Palatino Linotype', Georgia, serif",
    googleFont: "",
    size: 42,
    color: "#f2eee6",
    strokeColor: "#000000",
    strokeWidth: 1.5,
    glowColor: "#e30022",
    glowSize: 14,
    weight: "700",
    fontStyle: "normal",
    transform: "none",
    spacing: 0.04,
    position: "bottom",
    backdropType: "gradient",
    backdropColor: "#000000",
    backdropOpacity: 0.78,
    animation: "ltr-reveal-shake",
    idleEffect: "none",
    animDuration: 0.55,
    customAnim: null,
    // Слой 2 (дуэты / бэк-вокал)
    layer2Position: "upper",
    layer2Color: "#9fd3ff",
    layer2SizeScale: 0.85,
    layer2Animation: ""
  },
  lines: []
};

export const DEFAULT_CUSTOM_ANIM = {
  name: "My Preset",
  mode: "ltr",
  fromX: -24,
  fromY: 8,
  fromScale: 1.15,
  fromRotate: 0,
  fromBlur: 4,
  fromOpacity: 0,
  duration: 0.35,
  charDelay: 28,
  easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  idleEffect: "none"
};

export const FONT_GROUPS = [
  {
    labelKey: "MOONLYRICS.FontGroups.Google",
    fonts: [
      { value: "'Cormorant Garamond', 'Palatino Linotype', Georgia, serif", label: "Cormorant Garamond", gfont: "Cormorant Garamond" },
      { value: "'Playfair Display', Georgia, serif", label: "Playfair Display", gfont: "Playfair Display" },
      { value: "'Cinzel', Georgia, serif", label: "Cinzel (Latin)", gfont: "Cinzel" },
      { value: "'Oswald', Impact, sans-serif", label: "Oswald", gfont: "Oswald" },
      { value: "'Russo One', Impact, sans-serif", label: "Russo One", gfont: "Russo One" },
      { value: "'Rubik Glitch', Impact, sans-serif", label: "Rubik Glitch", gfont: "Rubik Glitch" },
      { value: "'Caveat', cursive", label: "Caveat", gfont: "Caveat" },
      { value: "'Bad Script', cursive", label: "Bad Script", gfont: "Bad Script" },
      { value: "'Marck Script', cursive", label: "Marck Script", gfont: "Marck Script" },
      { value: "'JetBrains Mono', Consolas, monospace", label: "JetBrains Mono", gfont: "JetBrains Mono" },
      { value: "'Press Start 2P', monospace", label: "Press Start 2P", gfont: "Press Start 2P" }
    ]
  },
  {
    labelKey: "MOONLYRICS.FontGroups.Serif",
    fonts: [
      { value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif", label: "Palatino Linotype" },
      { value: "Gabriola, 'Segoe Script', Georgia, serif", label: "Gabriola" },
      { value: "Garamond, 'Times New Roman', serif", label: "Garamond" },
      { value: "Cambria, Georgia, serif", label: "Cambria" },
      { value: "Constantia, Georgia, serif", label: "Constantia" },
      { value: "Georgia, serif", label: "Georgia" },
      { value: "'Times New Roman', Times, serif", label: "Times New Roman" }
    ]
  },
  {
    labelKey: "MOONLYRICS.FontGroups.Sans",
    fonts: [
      { value: "Bahnschrift, 'Franklin Gothic Medium', sans-serif", label: "Bahnschrift" },
      { value: "Impact, 'Arial Black', sans-serif", label: "Impact" },
      { value: "'Arial Black', Impact, sans-serif", label: "Arial Black" },
      { value: "'Century Gothic', Futura, sans-serif", label: "Century Gothic" },
      { value: "'Trebuchet MS', Helvetica, sans-serif", label: "Trebuchet MS" },
      { value: "Verdana, Geneva, sans-serif", label: "Verdana" },
      { value: "'Segoe UI', Roboto, system-ui, sans-serif", label: "Segoe UI" }
    ]
  },
  {
    labelKey: "MOONLYRICS.FontGroups.Handwriting",
    fonts: [
      { value: "'Segoe Print', 'Comic Sans MS', cursive", label: "Segoe Print" },
      { value: "'Segoe Script', cursive", label: "Segoe Script" },
      { value: "'Comic Sans MS', cursive", label: "Comic Sans MS" }
    ]
  },
  {
    labelKey: "MOONLYRICS.FontGroups.Mono",
    fonts: [
      { value: "Consolas, 'Courier New', monospace", label: "Consolas" },
      { value: "'Courier New', Courier, monospace", label: "Courier New" },
      { value: "'Lucida Console', Monaco, monospace", label: "Lucida Console" }
    ]
  }
];

export const ANIMATION_KEYS = [
  "ltr-reveal-shake",
  "ltr-reveal",
  "rtl-reveal-shake",
  "rtl-reveal",
  "typewriter",
  "slam-shake",
  "slash-reveal",
  "scatter-gather",
  "wave-reveal",
  "glitch-heavy",
  "smoke-expand",
  "cinematic-zoom",
  "slide-up",
  "fade",
  "none"
];

export const IDLE_EFFECT_KEYS = [
  "none",
  "tremble-mild",
  "tremble-hard",
  "float",
  "pulse"
];

export const BACKDROP_KEYS = [
  "none",
  "gradient",
  "solid",
  "full-band",
  "framed"
];

export const EASING_OPTIONS = [
  { value: "cubic-bezier(0.16, 1, 0.3, 1)", labelKey: "MOONLYRICS.Easings.sharp" },
  { value: "ease-out", labelKey: "MOONLYRICS.Easings.smooth" },
  { value: "cubic-bezier(0.34, 1.56, 0.64, 1)", labelKey: "MOONLYRICS.Easings.spring" },
  { value: "steps(3, end)", labelKey: "MOONLYRICS.Easings.stepped" },
  { value: "linear", labelKey: "MOONLYRICS.Easings.linear" }
];

export const STYLE_PRESETS = {
  cadmiumDrama: {
    labelKey: "MOONLYRICS.Presets.cadmiumDrama",
    style: {
      font: "'Cormorant Garamond', 'Palatino Linotype', Georgia, serif",
      googleFont: "",
      size: 46,
      color: "#f2eee6",
      strokeColor: "#000000",
      strokeWidth: 1.5,
      glowColor: "#e30022",
      glowSize: 16,
      weight: "700",
      fontStyle: "normal",
      transform: "none",
      backdropType: "gradient",
      backdropColor: "#000000",
      backdropOpacity: 0.78,
      animation: "ltr-reveal-shake",
      idleEffect: "none",
      animDuration: 0.55,
      customAnim: null
    }
  },
  crimsonFury: {
    labelKey: "MOONLYRICS.Presets.crimsonFury",
    style: {
      font: "'Russo One', Impact, sans-serif",
      googleFont: "",
      size: 48,
      color: "#e30022",
      strokeColor: "#000000",
      strokeWidth: 2.5,
      glowColor: "#940016",
      glowSize: 22,
      weight: "700",
      fontStyle: "normal",
      transform: "uppercase",
      backdropType: "none",
      backdropColor: "#000000",
      backdropOpacity: 0.85,
      animation: "slam-shake",
      idleEffect: "tremble-hard",
      animDuration: 0.5,
      customAnim: null
    }
  },
  gothicScript: {
    labelKey: "MOONLYRICS.Presets.gothicScript",
    style: {
      font: "'Playfair Display', Georgia, serif",
      googleFont: "",
      size: 44,
      color: "#efe3c8",
      strokeColor: "#140c08",
      strokeWidth: 1.5,
      glowColor: "#8c6239",
      glowSize: 14,
      weight: "700",
      fontStyle: "italic",
      transform: "none",
      backdropType: "gradient",
      backdropColor: "#090605",
      backdropOpacity: 0.8,
      animation: "smoke-expand",
      idleEffect: "float",
      animDuration: 0.7,
      customAnim: null
    }
  },
  terminalGlitch: {
    labelKey: "MOONLYRICS.Presets.terminalGlitch",
    style: {
      font: "'JetBrains Mono', Consolas, monospace",
      googleFont: "",
      size: 34,
      color: "#6bff9e",
      strokeColor: "#001408",
      strokeWidth: 1.5,
      glowColor: "#00d95a",
      glowSize: 16,
      weight: "700",
      fontStyle: "normal",
      transform: "uppercase",
      backdropType: "framed",
      backdropColor: "#020b05",
      backdropOpacity: 0.88,
      animation: "glitch-heavy",
      idleEffect: "tremble-mild",
      animDuration: 0.45,
      customAnim: null
    }
  },
  diaryWhisper: {
    labelKey: "MOONLYRICS.Presets.diaryWhisper",
    style: {
      font: "'Caveat', cursive",
      googleFont: "",
      size: 48,
      color: "#dceeff",
      strokeColor: "#06101c",
      strokeWidth: 1.5,
      glowColor: "#63b3ff",
      glowSize: 16,
      weight: "700",
      fontStyle: "normal",
      transform: "none",
      backdropType: "none",
      backdropColor: "#000000",
      backdropOpacity: 0.7,
      animation: "ltr-reveal-shake",
      idleEffect: "tremble-mild",
      animDuration: 0.6,
      customAnim: null
    }
  },
  cinemaSolid: {
    labelKey: "MOONLYRICS.Presets.cinemaSolid",
    style: {
      font: "'Oswald', Impact, sans-serif",
      googleFont: "",
      size: 38,
      color: "#ffffff",
      strokeColor: "#000000",
      strokeWidth: 1.5,
      glowColor: "#000000",
      glowSize: 6,
      weight: "700",
      fontStyle: "normal",
      transform: "uppercase",
      backdropType: "full-band",
      backdropColor: "#000000",
      backdropOpacity: 0.82,
      animation: "slash-reveal",
      idleEffect: "none",
      animDuration: 0.45,
      customAnim: null
    }
  }
};

// Карта встроенных Google Fonts (CSS font-family -> имя в Google Fonts)
const CURATED_GFONT_MAP = new Map();
for (const f of FONT_GROUPS[0].fonts) {
  if (f.gfont) CURATED_GFONT_MAP.set(f.value, f.gfont);
}

const LOADED_GFONTS = new Set();

export function ensureGoogleFont(familyName) {
  const clean = String(familyName ?? "").trim().replace(/^['"]|['"]$/g, "");
  if (!clean) return;
  const key = clean.toLowerCase();
  if (LOADED_GFONTS.has(key)) return;
  LOADED_GFONTS.add(key);

  const encoded = encodeURIComponent(clean).replace(/%20/g, "+");
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.dataset.mlGfont = key;
  // Загружаем обычное, жирное и курсивное начертание (при отсутствии варианта Google просто отдаст доступные)
  link.href = `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,400;0,700;1,400;1,700&display=swap`;
  document.head.appendChild(link);
}

export function resolveFontFamily(style) {
  const customGFont = String(style?.googleFont ?? "").trim();
  if (customGFont) {
    ensureGoogleFont(customGFont);
    const safeName = customGFont.replace(/["']/g, "");
    return `'${safeName}', Georgia, serif`;
  }
  const cssFont = style?.font || DEFAULT_CONFIG.style.font;
  const curated = CURATED_GFONT_MAP.get(cssFont);
  if (curated) ensureGoogleFont(curated);
  return cssFont;
}

export function preloadTrackFonts(config) {
  if (!config) return;
  resolveFontFamily(config.style);
  for (const line of config.lines ?? []) {
    if (line?.overrides?.googleFont || line?.overrides?.font) {
      resolveFontFamily({
        font: line.overrides.font || config.style?.font,
        googleFont: line.overrides.googleFont || ""
      });
    }
  }
}

const PER_CHAR_ANIMATIONS = new Set([
  "ltr-reveal",
  "ltr-reveal-shake",
  "rtl-reveal",
  "rtl-reveal-shake",
  "typewriter",
  "wave-reveal",
  "scatter-gather"
]);

const PER_CHAR_IDLE = new Set(["tremble-mild", "tremble-hard", "float"]);

export function escapeAttr(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function seeded(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || "#000000").replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean.padEnd(6, "0");
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  const a = Math.max(0, Math.min(1, Number(alpha)));
  return `rgba(${r}, ${g}, ${b}, ${Number.isFinite(a) ? a : 0.78})`;
}

export function getCustomAnimPresets() {
  try {
    return foundry.utils.deepClone(game.settings.get(MODULE_ID, "customAnimPresets") ?? {});
  } catch {
    return {};
  }
}

export function getCustomStylePresets() {
  try {
    return foundry.utils.deepClone(game.settings.get(MODULE_ID, "customStylePresets") ?? {});
  } catch {
    return {};
  }
}

export function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec - Math.floor(sec)) * 100);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export function parseTime(str) {
  if (typeof str === "number") return str;
  const clean = String(str ?? "").trim();
  const match = clean.match(/^(\d+):(\d+(?:\.\d+)?)$/);
  if (match) return parseInt(match[1], 10) * 60 + parseFloat(match[2]);
  const num = parseFloat(clean);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

export function parseLRC(rawText) {
  const result = [];
  const rows = rawText.split(/\r?\n/);
  const tagRegex = /\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g;

  for (const row of rows) {
    const matches = [...row.matchAll(tagRegex)];
    let rest = row.replace(tagRegex, "").trim();
    let layer = 1;
    const layerMatch = rest.match(/^\[L([12])\]\s*/i);
    if (layerMatch) {
      layer = parseInt(layerMatch[1], 10);
      rest = rest.slice(layerMatch[0].length);
    }

    if (matches.length > 0) {
      for (const m of matches) {
        const time = parseInt(m[1], 10) * 60 + parseFloat(m[2]);
        result.push({ time: Number(time.toFixed(2)), text: rest, layer, color: "", overrides: {} });
      }
    } else if (rest && !rest.startsWith("[")) {
      result.push({ time: 0, text: rest, layer, color: "", overrides: {} });
    }
  }
  return result;
}

export function exportLRC(lines) {
  return lines
    .map(l => {
      const prefix = Number(l.layer) === 2 ? "[L2] " : "";
      return `[${formatTime(l.time)}] ${prefix}${l.text ?? ""}`;
    })
    .join("\n");
}

export function getSavedTrackData(soundDoc) {
  return soundDoc?.flags?.[MODULE_ID]?.data ?? soundDoc?.flags?.[LEGACY_MODULE_ID]?.data ?? null;
}

export function normalizeTrackStyle(rawStyle = {}) {
  const style = foundry.utils.mergeObject(
    foundry.utils.deepClone(DEFAULT_CONFIG.style),
    foundry.utils.deepClone(rawStyle)
  );
  if (!rawStyle.backdropType && typeof rawStyle.backdrop === "boolean") {
    style.backdropType = rawStyle.backdrop ? "gradient" : "none";
  }
  return style;
}

export function normalizeLine(line = {}) {
  return {
    time: Number.isFinite(Number(line.time)) ? Number(line.time) : 0,
    text: String(line.text ?? ""),
    layer: Number(line.layer) === 2 ? 2 : 1,
    color: String(line.color ?? ""),
    overrides: foundry.utils.deepClone(line.overrides ?? {})
  };
}

export function hasLineOverrides(line) {
  const ov = line?.overrides;
  if (!ov) return false;
  const hasPosOffset =
    ov.positionOffset !== undefined &&
    ov.positionOffset !== null &&
    ov.positionOffset !== "" &&
    Number.isFinite(Number(ov.positionOffset));
  return Boolean(
    ov.position ||
    hasPosOffset ||
    ov.font ||
    ov.googleFont ||
    ov.animation ||
    ov.idleEffect ||
    ov.backdropType ||
    (Number.isFinite(Number(ov.size)) && Number(ov.size) > 0)
  );
}

// Собирает итоговый стиль для конкретной строки с учётом Слоя 2 и индивидуальных переопределений
export function resolveLineStyle(baseStyle, line = {}) {
  const style = normalizeTrackStyle(baseStyle);
  const layer = Number(line.layer) === 2 ? 2 : 1;

  if (layer === 2) {
    if (style.layer2Position) style.position = style.layer2Position;
    style.positionOffset = Number(style.layer2PositionOffset) || 0;
    if (style.layer2Color) style.color = style.layer2Color;
    const scale = Number(style.layer2SizeScale);
    if (Number.isFinite(scale) && scale > 0) {
      style.size = Math.max(14, Math.round(style.size * scale));
    }
    if (style.layer2Animation) {
      style.animation = style.layer2Animation;
      if (style.animation.startsWith("custom:")) {
        const pid = style.animation.slice("custom:".length);
        style.customAnim = getCustomAnimPresets()[pid] ?? style.customAnim;
      } else {
        style.customAnim = null;
      }
    }
  } else {
    style.positionOffset = Number(style.positionOffset) || 0;
  }

  if (line.color) {
    style.color = line.color;
  }

  const ov = line.overrides ?? {};
  if (ov.position) style.position = ov.position;
  if (
    ov.positionOffset !== undefined &&
    ov.positionOffset !== null &&
    ov.positionOffset !== "" &&
    Number.isFinite(Number(ov.positionOffset))
  ) {
    style.positionOffset = Number(ov.positionOffset);
  }
  if (Number.isFinite(Number(ov.size)) && Number(ov.size) > 0) style.size = Number(ov.size);
  if (ov.font) {
    style.font = ov.font;
    if (!ov.googleFont) style.googleFont = "";
  }
  if (ov.googleFont) style.googleFont = ov.googleFont;
  if (ov.backdropType) style.backdropType = ov.backdropType;
  if (ov.idleEffect) style.idleEffect = ov.idleEffect;
  if (ov.animation) {
    style.animation = ov.animation;
    if (ov.animation.startsWith("custom:")) {
      const pid = ov.animation.slice("custom:".length);
      style.customAnim = getCustomAnimPresets()[pid] ?? style.customAnim;
    } else {
      style.customAnim = null;
    }
  }

  return style;
}

// Поиск встроенного или пользовательского оформления по ключу или имени (для Macro API)
export function resolvePresetStyle(presetNameOrKey) {
  if (!presetNameOrKey) return foundry.utils.deepClone(DEFAULT_CONFIG.style);
  const query = String(presetNameOrKey).trim().toLowerCase();

  // 1. Пользовательские оформления
  const custom = getCustomStylePresets();
  for (const [id, p] of Object.entries(custom)) {
    if (id.toLowerCase() === query || String(p.name ?? "").trim().toLowerCase() === query) {
      return normalizeTrackStyle(p.style);
    }
  }

  // 2. Встроенные оформления (по ключу или локализованному названию)
  for (const [key, p] of Object.entries(STYLE_PRESETS)) {
    if (key.toLowerCase() === query || t(p.labelKey).toLowerCase() === query) {
      return normalizeTrackStyle(p.style);
    }
  }

  return foundry.utils.deepClone(DEFAULT_CONFIG.style);
}

export function applyTextElement(container, text, rawStyle, lineColor = "") {
  const style = normalizeTrackStyle(rawStyle);
  const resolvedFont = resolveFontFamily(style);
  container.innerHTML = "";

  container.classList.remove("bg-none", "bg-gradient", "bg-solid", "bg-full-band", "bg-framed", "ml-idle-pulse");
  const bgType = style.backdropType || "gradient";
  container.classList.add(`bg-${bgType}`);
  container.style.setProperty("--ml-bg-rgba", hexToRgba(style.backdropColor, style.backdropOpacity));
  container.style.setProperty("--ml-bg-border", style.glowColor || "#E30022");
  container.style.setProperty("--ml-offset-y", `${Number(style.positionOffset) || 0}vh`);

  const el = document.createElement("div");
  el.className = "ml-lyrics-text";

  el.style.setProperty("--ml-font", resolvedFont);
  el.style.setProperty("--ml-size", `${style.size}px`);
  el.style.setProperty("--ml-color", lineColor || style.color);
  el.style.setProperty("--ml-stroke-color", style.strokeColor);
  el.style.setProperty("--ml-stroke-width", `${style.strokeWidth}px`);
  el.style.setProperty("--ml-glow-color", style.glowColor);
  el.style.setProperty("--ml-glow-size", `${style.glowSize}px`);
  el.style.setProperty("--ml-weight", style.weight || "700");
  el.style.setProperty("--ml-style", style.fontStyle || "normal");
  el.style.setProperty("--ml-transform", style.transform || "none");
  el.style.setProperty("--ml-spacing", `${style.spacing ?? 0.04}em`);
  el.style.setProperty("--ml-anim-dur", `${style.animDuration || 0.5}s`);

  const anim = style.animation || "fade";
  const isCustomAnim = anim.startsWith("custom:");
  let customCfg = null;

  if (isCustomAnim) {
    const presetId = anim.slice("custom:".length);
    const presets = getCustomAnimPresets();
    customCfg = foundry.utils.mergeObject(
      foundry.utils.deepClone(DEFAULT_CUSTOM_ANIM),
      foundry.utils.deepClone(style.customAnim ?? presets[presetId] ?? {})
    );
  }

  let idle = style.idleEffect || "none";
  if ((anim === "ltr-reveal-shake" || anim === "rtl-reveal-shake") && idle === "none") {
    idle = "tremble-mild";
  }

  if (isCustomAnim && customCfg) {
    el.style.setProperty("--ml-c-x", `${customCfg.fromX}px`);
    el.style.setProperty("--ml-c-y", `${customCfg.fromY}px`);
    el.style.setProperty("--ml-c-scale", String(customCfg.fromScale));
    el.style.setProperty("--ml-c-rot", `${customCfg.fromRotate}deg`);
    el.style.setProperty("--ml-c-blur", `${customCfg.fromBlur}px`);
    el.style.setProperty("--ml-c-op", String(customCfg.fromOpacity));
    el.style.setProperty("--ml-c-ease", customCfg.easing || "ease-out");
    el.style.setProperty("--ml-c-dur", `${style.animDuration || customCfg.duration || 0.4}s`);

    if (customCfg.mode === "line") el.classList.add("ml-anim-custom-line");
    else if (customCfg.mode === "rtl") el.classList.add("ml-anim-custom-char-rtl");
    else if (customCfg.mode === "random") el.classList.add("ml-anim-custom-char-rnd");
    else el.classList.add("ml-anim-custom-char-ltr");
  } else if (anim !== "none") {
    el.classList.add(`ml-anim-${anim}`);
  }

  if (idle === "pulse") {
    container.classList.add("ml-idle-pulse");
  } else if (idle !== "none") {
    el.classList.add(`ml-idle-${idle}`);
  }

  const needsChars =
    PER_CHAR_ANIMATIONS.has(anim) ||
    PER_CHAR_IDLE.has(idle) ||
    (isCustomAnim && customCfg && customCfg.mode !== "line");

  if (needsChars) {
    const visibleChars = Array.from(text).filter(ch => ch !== "\n" && ch !== " ");
    const total = Math.max(visibleChars.length, 1);

    const delayMs = isCustomAnim && customCfg
      ? Math.max(0, Number(customCfg.charDelay) || 26)
      : Math.max(12, Math.min(48, ((style.animDuration || 0.55) * 1000) / total));
    el.style.setProperty("--ml-char-delay", `${delayMs.toFixed(1)}ms`);

    const rndOrder = Array.from({ length: total }, (_, idx) => idx);
    for (let k = total - 1; k > 0; k--) {
      const j = Math.floor(seeded(k + 55) * (k + 1));
      [rndOrder[k], rndOrder[j]] = [rndOrder[j], rndOrder[k]];
    }

    const isHardShake = idle === "tremble-hard";
    const amp = isHardShake ? 3.2 : 1.5;
    const rotAmp = isHardShake ? 3.5 : 1.2;

    let charIdx = 0;
    const lines = text.split("\n");

    lines.forEach((lineStr, lineNum) => {
      if (lineNum > 0) el.appendChild(document.createElement("br"));

      const tokens = lineStr.split(/( +)/);
      for (const token of tokens) {
        if (!token) continue;
        if (/^ +$/.test(token)) {
          el.appendChild(document.createTextNode(token));
          continue;
        }

        const wordSpan = document.createElement("span");
        wordSpan.className = "ml-word";

        for (const ch of Array.from(token)) {
          const i = charIdx++;
          const ri = total - 1 - i;

          const wrap = document.createElement("span");
          wrap.className = "ml-char-wrap";
          wrap.style.setProperty("--i", i);
          wrap.style.setProperty("--ri", ri);
          wrap.style.setProperty("--rnd", rndOrder[i] ?? i);

          const sx = ((seeded(i + 1) - 0.5) * 90).toFixed(1);
          const sy = ((seeded(i + 101) - 0.5) * 70).toFixed(1);
          const srot = ((seeded(i + 201) - 0.5) * 50).toFixed(1);
          wrap.style.setProperty("--sx", `${sx}px`);
          wrap.style.setProperty("--sy", `${sy}px`);
          wrap.style.setProperty("--srot", `${srot}deg`);

          const inner = document.createElement("span");
          inner.className = "ml-char-inner";
          inner.textContent = ch;

          const jx1 = ((seeded(i + 301) - 0.5) * 2 * amp).toFixed(2);
          const jy1 = ((seeded(i + 401) - 0.5) * 2 * amp).toFixed(2);
          const jx2 = ((seeded(i + 501) - 0.5) * 2 * amp).toFixed(2);
          const jy2 = ((seeded(i + 601) - 0.5) * 2 * amp).toFixed(2);
          const jx3 = ((seeded(i + 701) - 0.5) * 2 * amp).toFixed(2);
          const jy3 = ((seeded(i + 801) - 0.5) * 2 * amp).toFixed(2);
          const jr1 = ((seeded(i + 901) - 0.5) * 2 * rotAmp).toFixed(2);
          const jr2 = ((seeded(i + 1001) - 0.5) * 2 * rotAmp).toFixed(2);
          const jd = (isHardShake ? 0.11 + seeded(i + 1101) * 0.08 : 0.16 + seeded(i + 1101) * 0.12).toFixed(3);
          const jdelay = (-seeded(i + 1201) * 0.3).toFixed(3);

          inner.style.setProperty("--jx1", `${jx1}px`);
          inner.style.setProperty("--jy1", `${jy1}px`);
          inner.style.setProperty("--jx2", `${jx2}px`);
          inner.style.setProperty("--jy2", `${jy2}px`);
          inner.style.setProperty("--jx3", `${jx3}px`);
          inner.style.setProperty("--jy3", `${jy3}px`);
          inner.style.setProperty("--jr1", `${jr1}deg`);
          inner.style.setProperty("--jr2", `${jr2}deg`);
          inner.style.setProperty("--jd", `${jd}s`);
          inner.style.setProperty("--jdelay", `${jdelay}s`);

          wrap.appendChild(inner);
          wordSpan.appendChild(wrap);
        }
        el.appendChild(wordSpan);
      }
    });
  } else {
    el.textContent = text;
  }

  container.appendChild(el);
}