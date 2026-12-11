export const MODULE_ID = "slopcoded-moonlyrics";
export const LEGACY_MODULE_ID = "pm-lyrics";

export function t(key, data = null) {
  if (!game?.i18n) return key;
  return data ? game.i18n.format(key, data) : game.i18n.localize(key);
}

const DICT_CACHE = {};
let originalTranslations = null;

export async function initModuleLanguage() {
  originalTranslations = game.i18n?.translations?.MOONLYRICS
    ? foundry.utils.deepClone(game.i18n.translations.MOONLYRICS)
    : null;

  const lang = game.settings.get(MODULE_ID, "language") || "auto";
  if (lang !== "auto") {
    await applyModuleLanguage(lang, { rerender: false });
  }
}

export async function applyModuleLanguage(lang = "auto", { rerender = true } = {}) {
  if (!game?.i18n?.translations) return;

  if (lang === "auto") {
    if (originalTranslations) {
      game.i18n.translations.MOONLYRICS = foundry.utils.deepClone(originalTranslations);
    } else {
      delete game.i18n.translations.MOONLYRICS;
    }
  } else if (lang === "ru" || lang === "en") {
    if (!DICT_CACHE[lang]) {
      try {
        const resp = await fetch(`modules/${MODULE_ID}/lang/${lang}.json`);
        if (resp.ok) DICT_CACHE[lang] = await resp.json();
      } catch (err) {
        console.warn(`${MODULE_ID} | Failed to load language "${lang}":`, err);
      }
    }
    if (DICT_CACHE[lang]?.MOONLYRICS) {
      game.i18n.translations.MOONLYRICS = foundry.utils.deepClone(DICT_CACHE[lang].MOONLYRICS);
    }
  }

  if (rerender) {
    ui.playlists?.render();
    foundry.applications?.instances?.get("ml-lyrics-editor")?.render();
    if (game.settings?.sheet?.rendered) game.settings.sheet.render();
    foundry.applications?.instances?.get("client-settings")?.render();
  }
}

export const POSITIONS = ["bottom", "lower", "center", "upper", "top"];

export const DEFAULT_CONFIG = {
  enabled: true,
  loopLyrics: true,
  bindToCanvas: false,
  offset: 0,
  style: {
    font: "'Cormorant Garamond', 'Palatino Linotype', Georgia, serif",
    googleFont: "",
    size: 42,
    color: "#f2eee6",
    accentColor: "#ff2a4b",
    strokeColor: "#000000",
    strokeWidth: 1.5,
    glowColor: "#e30022",
    glowSize: 14,
    weight: "700",
    fontStyle: "normal",
    transform: "none",
    spacing: 0.04,
    position: "bottom",
    positionOffset: 0,
    positionOffsetX: 0,
    zoneMode: "single",
    terminalCursor: true,
    hardBounds: false,
    boundsWidth: 46,
    boundsHeight: 30,
    boundsOverflow: "wrap",
    randomPosition: false,
    randomSpreadX: 18,
    randomSpreadY: 12,
    backdropType: "gradient",
    backdropColor: "#000000",
    backdropOpacity: 0.78,
    animation: "ltr-reveal-shake",
    idleEffect: "none",
    trembleIntensity: 100,
    trembleAmplitude: 2.0,
    trembleTiming: 160,
    angledBaseline: false,
    angledBaselineMode: "off",
    angledBaselineAngle: 5,
    angledBaselineRangeMin: -15,
    angledBaselineRangeMax: 15,
    animDuration: 0.55,
    customAnim: null,
    // Слой 2 (дуэты / бэк-вокал)
    layer2Position: "upper",
    layer2PositionOffset: 0,
    layer2PositionOffsetX: 0,
    layer2ZoneMode: "single",
    layer2TerminalCursor: true,
    layer2HardBounds: false,
    layer2BoundsWidth: 46,
    layer2BoundsHeight: 26,
    layer2BoundsOverflow: "wrap",
    layer2RandomPosition: false,
    layer2RandomSpreadX: 18,
    layer2RandomSpreadY: 12,
    layer2Font: "",
    layer2GoogleFont: "",
    layer2AngledBaselineMode: "",
    layer2AngledBaselineAngle: 5,
    layer2AngledBaselineRangeMin: -15,
    layer2AngledBaselineRangeMax: 15,
    layer2Color: "#9fd3ff",
    layer2SizeScale: 0.85,
    layer2Animation: ""
  },
  lines: []
};

export const ZONE_PRESETS = {
  subtitles: {
    labelKey: "MOONLYRICS.Editor.ZonePresetSubtitles",
    style: {
      position: "bottom",
      positionOffset: 0,
      positionOffsetX: 0,
      zoneMode: "single",
      hardBounds: false,
      randomPosition: false,
      backdropType: "gradient"
    }
  },
  center: {
    labelKey: "MOONLYRICS.Editor.ZonePresetCenter",
    style: {
      position: "center",
      positionOffset: 0,
      positionOffsetX: 0,
      zoneMode: "single",
      hardBounds: true,
      boundsWidth: 66,
      boundsHeight: 34,
      boundsOverflow: "wrap",
      randomPosition: false,
      backdropType: "none"
    }
  },
  terminal: {
    labelKey: "MOONLYRICS.Editor.ZonePresetTerminal",
    style: {
      position: "upper",
      positionOffset: -6,
      positionOffsetX: -22,
      zoneMode: "terminal",
      terminalCursor: true,
      hardBounds: true,
      boundsWidth: 42,
      boundsHeight: 42,
      boundsOverflow: "wrap",
      randomPosition: false,
      backdropType: "framed"
    }
  },
  scatter: {
    labelKey: "MOONLYRICS.Editor.ZonePresetScatter",
    style: {
      position: "center",
      positionOffset: 0,
      positionOffsetX: 0,
      zoneMode: "single",
      hardBounds: false,
      randomPosition: true,
      randomSpreadX: 26,
      randomSpreadY: 22,
      backdropType: "none"
    }
  }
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
  "keyboard-type",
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
      accentColor: "#ff2a4b",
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
      accentColor: "#ffffff",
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
      accentColor: "#e09f5a",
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
      size: 32,
      color: "#6bff9e",
      accentColor: "#ff5566",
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
      animation: "keyboard-type",
      idleEffect: "none",
      animDuration: 0.65,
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
      accentColor: "#7cc4ff",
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
      accentColor: "#ffd166",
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
  if (config.style?.layer2Font || config.style?.layer2GoogleFont) {
    resolveFontFamily({
      font: config.style.layer2Font || config.style.font,
      googleFont: config.style.layer2GoogleFont || ""
    });
  }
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
  "keyboard-type",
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

// Парсер встроенных inline-тегов ({accent}, {color:#hex}, {b}, {i}, {shake}, {glow}, {br})
export function parseInlineTags(rawText) {
  const str = String(rawText ?? "");
  if (!str.includes("{")) {
    return [{ text: str, accent: false, color: "", bold: false, italic: false, shake: false, glow: false }];
  }

  const tagRegex = /\{(accent|\/accent|b|\/b|i|\/i|shake|\/shake|glow|\/glow|br|\/color|color:([#a-zA-Z0-9(),.\s%-]+))\}/gi;
  const segments = [];
  const state = { accent: false, color: "", bold: false, italic: false, shake: false, glow: false };
  let lastIndex = 0;
  let match;

  while ((match = tagRegex.exec(str)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: str.slice(lastIndex, match.index), ...state });
    }
    const token = match[1].toLowerCase();
    if (token === "br") {
      segments.push({ br: true });
    } else if (token === "accent") {
      state.accent = true;
    } else if (token === "/accent") {
      state.accent = false;
    } else if (token === "b") {
      state.bold = true;
    } else if (token === "/b") {
      state.bold = false;
    } else if (token === "i") {
      state.italic = true;
    } else if (token === "/i") {
      state.italic = false;
    } else if (token === "shake") {
      state.shake = true;
    } else if (token === "/shake") {
      state.shake = false;
    } else if (token === "glow") {
      state.glow = true;
    } else if (token === "/glow") {
      state.glow = false;
    } else if (token === "/color") {
      state.color = "";
    } else if (token.startsWith("color:") && match[2]) {
      const candidate = match[2].trim();
      if (/^#[0-9a-fA-F]{3,8}$|^[a-zA-Z]{3,20}$/.test(candidate)) {
        state.color = candidate;
      }
    }
    lastIndex = tagRegex.lastIndex;
  }

  if (lastIndex < str.length) {
    segments.push({ text: str.slice(lastIndex), ...state });
  }

  return segments.length
    ? segments
    : [{ text: str, accent: false, color: "", bold: false, italic: false, shake: false, glow: false }];
}

// Лёгкий кэш пресетов
let _animPresetsCache = null;
let _stylePresetsCache = null;

export function invalidatePresetCaches() {
  _animPresetsCache = null;
  _stylePresetsCache = null;
}

export function getCustomAnimPresets() {
  if (_animPresetsCache) return _animPresetsCache;
  try {
    _animPresetsCache = foundry.utils.deepClone(game.settings.get(MODULE_ID, "customAnimPresets") ?? {});
  } catch {
    _animPresetsCache = {};
  }
  return _animPresetsCache;
}

export function getCustomStylePresets() {
  if (_stylePresetsCache) return _stylePresetsCache;
  try {
    _stylePresetsCache = foundry.utils.deepClone(game.settings.get(MODULE_ID, "customStylePresets") ?? {});
  } catch {
    _stylePresetsCache = {};
  }
  return _stylePresetsCache;
}

export function getPerformanceMode() {
  try {
    return game.settings.get(MODULE_ID, "performanceMode") || "full";
  } catch {
    return "full";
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

  if (rawStyle.angledBaseline === false && (!rawStyle.angledBaselineMode || rawStyle.angledBaselineMode === "random")) {
    style.angledBaselineMode = "off";
  } else if (style.angledBaselineMode === "random") {
    style.angledBaselineMode = style.angledBaseline ? "small-random" : "off";
  }
  style.angledBaseline = style.angledBaselineMode !== "off";

  if (style.layer2AngledBaselineMode === "random") {
    style.layer2AngledBaselineMode = "small-random";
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

function hasNumOverride(val) {
  return val !== undefined && val !== null && val !== "" && Number.isFinite(Number(val));
}

export function hasLineOverrides(line) {
  const ov = line?.overrides;
  if (!ov) return false;
  return Boolean(
    ov.position ||
    hasNumOverride(ov.positionOffset) ||
    hasNumOverride(ov.positionOffsetX) ||
    ov.font ||
    ov.googleFont ||
    ov.animation ||
    ov.idleEffect ||
    ov.backdropType ||
    (ov.angledBaseline && ov.angledBaseline !== "inherit") ||
    hasNumOverride(ov.angledBaselineAngle) ||
    hasNumOverride(ov.angledBaselineRangeMin) ||
    hasNumOverride(ov.angledBaselineRangeMax) ||
    (Number.isFinite(Number(ov.size)) && Number(ov.size) > 0)
  );
}

export function resolveLineStyle(baseStyle, line = {}) {
  const style = normalizeTrackStyle(baseStyle);
  const layer = Number(line.layer) === 2 ? 2 : 1;

  if (layer === 2) {
    if (style.layer2Position) style.position = style.layer2Position;
    style.positionOffset = Number(style.layer2PositionOffset) || 0;
    style.positionOffsetX = Number(style.layer2PositionOffsetX) || 0;
    style.zoneMode = style.layer2ZoneMode || "single";
    style.terminalCursor = style.layer2TerminalCursor !== false;
    style.hardBounds = Boolean(style.layer2HardBounds);
    style.boundsWidth = Number(style.layer2BoundsWidth ?? 46);
    style.boundsHeight = Number(style.layer2BoundsHeight ?? 26);
    style.boundsOverflow = style.layer2BoundsOverflow || "wrap";
    style.randomPosition = Boolean(style.layer2RandomPosition);
    style.randomSpreadX = Number(style.layer2RandomSpreadX ?? 18);
    style.randomSpreadY = Number(style.layer2RandomSpreadY ?? 12);

    if (style.layer2Font) {
      style.font = style.layer2Font;
      if (!style.layer2GoogleFont) style.googleFont = "";
    }
    if (style.layer2GoogleFont) {
      style.googleFont = style.layer2GoogleFont;
    }

    if (style.layer2AngledBaselineMode) {
      style.angledBaselineMode = style.layer2AngledBaselineMode;
      style.angledBaseline = style.angledBaselineMode !== "off";
      if (hasNumOverride(style.layer2AngledBaselineAngle)) {
        style.angledBaselineAngle = Number(style.layer2AngledBaselineAngle);
      }
      if (hasNumOverride(style.layer2AngledBaselineRangeMin)) {
        style.angledBaselineRangeMin = Number(style.layer2AngledBaselineRangeMin);
      }
      if (hasNumOverride(style.layer2AngledBaselineRangeMax)) {
        style.angledBaselineRangeMax = Number(style.layer2AngledBaselineRangeMax);
      }
    }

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
    style.positionOffsetX = Number(style.positionOffsetX) || 0;
  }

  if (line.color) {
    style.color = line.color;
  }

  const ov = line.overrides ?? {};
  if (ov.position) style.position = ov.position;
  if (hasNumOverride(ov.positionOffset)) style.positionOffset = Number(ov.positionOffset);
  if (hasNumOverride(ov.positionOffsetX)) style.positionOffsetX = Number(ov.positionOffsetX);
  if (Number.isFinite(Number(ov.size)) && Number(ov.size) > 0) style.size = Number(ov.size);
  if (ov.font) {
    style.font = ov.font;
    if (!ov.googleFont) style.googleFont = "";
  }
  if (ov.googleFont) style.googleFont = ov.googleFont;
  if (ov.backdropType) style.backdropType = ov.backdropType;
  if (ov.idleEffect) style.idleEffect = ov.idleEffect;

  if (ov.angledBaseline === "off") {
    style.angledBaselineMode = "off";
    style.angledBaseline = false;
  } else if (["small-random", "on", "range-random", "up", "down", "custom"].includes(ov.angledBaseline)) {
    style.angledBaselineMode = ov.angledBaseline === "on" ? "small-random" : ov.angledBaseline;
    style.angledBaseline = true;
  }

  if (hasNumOverride(ov.angledBaselineAngle)) {
    style.angledBaselineAngle = Number(ov.angledBaselineAngle);
    if (!ov.angledBaseline || ov.angledBaseline === "inherit") {
      style.angledBaselineMode = "custom";
      style.angledBaseline = true;
    }
  }
  if (hasNumOverride(ov.angledBaselineRangeMin)) {
    style.angledBaselineRangeMin = Number(ov.angledBaselineRangeMin);
  }
  if (hasNumOverride(ov.angledBaselineRangeMax)) {
    style.angledBaselineRangeMax = Number(ov.angledBaselineRangeMax);
  }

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

export function resolvePresetStyle(presetNameOrKey) {
  if (!presetNameOrKey) return foundry.utils.deepClone(DEFAULT_CONFIG.style);
  const query = String(presetNameOrKey).trim().toLowerCase();

  const custom = getCustomStylePresets();
  for (const [id, p] of Object.entries(custom)) {
    if (id.toLowerCase() === query || String(p.name ?? "").trim().toLowerCase() === query) {
      return normalizeTrackStyle(p.style);
    }
  }

  for (const [key, p] of Object.entries(STYLE_PRESETS)) {
    if (key.toLowerCase() === query || t(p.labelKey).toLowerCase() === query) {
      return normalizeTrackStyle(p.style);
    }
  }

  return foundry.utils.deepClone(DEFAULT_CONFIG.style);
}

export function computeCoordsWithRandom(style, lineSeed = 0) {
  let offX = Number(style.positionOffsetX) || 0;
  let offY = Number(style.positionOffset) || 0;

  if (style.randomPosition) {
    const spreadX = Math.max(0, Math.min(45, Number(style.randomSpreadX ?? 18)));
    const spreadY = Math.max(0, Math.min(40, Number(style.randomSpreadY ?? 12)));
    offX += (seeded(lineSeed + 41) * 2 - 1) * spreadX;
    offY += (seeded(lineSeed + 83) * 2 - 1) * spreadY;
  }

  return { offX, offY };
}

export function clampBoxToViewport(box) {
  if (!box || box.classList.contains("is-hidden")) return;
  const rect = box.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const safeX = Math.max(16, vw * 0.02);
  let safeY = Math.max(16, vh * 0.025);

  const rawSlopeExtra = Number(box.dataset.mlSlopeExtraY) || 0;
  if (rawSlopeExtra > 0) {
    const maxExtraY = Math.max(0, vh * 0.44 - rect.height * 0.5);
    safeY += Math.min(maxExtraY, rawSlopeExtra);
  }

  let dx = 0;
  let dy = 0;

  if (rect.left < safeX) dx = safeX - rect.left;
  else if (rect.right > vw - safeX) dx = (vw - safeX) - rect.right;

  if (rect.top < safeY) dy = safeY - rect.top;
  else if (rect.bottom > vh - safeY) dy = (vh - safeY) - rect.bottom;

  if (dx !== 0) {
    const curX = box.style.getPropertyValue("--ml-offset-x") || "0vw";
    box.style.setProperty("--ml-offset-x", `calc(${curX} + ${dx.toFixed(1)}px)`);
  }
  if (dy !== 0) {
    const curY = box.style.getPropertyValue("--ml-offset-y") || "0vh";
    box.style.setProperty("--ml-offset-y", `calc(${curY} - ${dy.toFixed(1)}px)`);
  }
}

// Заморозка старых строк в режиме терминала для защиты слабых ПК
function freezeTerminalLines(container, isLiteOrBalanced) {
  const oldLines = container.querySelectorAll(".ml-terminal-line");
  oldLines.forEach(lineEl => {
    lineEl.classList.add("is-frozen");
    lineEl.querySelectorAll(".ml-terminal-cursor").forEach(c => c.remove());

    if (isLiteOrBalanced) {
      lineEl.classList.remove(
        "ml-idle-tremble-mild",
        "ml-idle-tremble-hard",
        "ml-idle-float",
        "ml-anim-keyboard-type",
        "ml-anim-ltr-reveal",
        "ml-anim-ltr-reveal-shake",
        "ml-anim-rtl-reveal",
        "ml-anim-rtl-reveal-shake",
        "ml-anim-typewriter",
        "ml-anim-wave-reveal",
        "ml-anim-scatter-gather"
      );
      lineEl.querySelectorAll(".ml-tag-shake").forEach(s => s.classList.remove("ml-tag-shake"));
    }
  });

  // Ограничиваем буфер терминала 12 последними строками в DOM
  while (container.children.length >= 12) {
    container.firstElementChild?.remove();
  }
}

// Применение векторного наклона (до ±90°) после вставки элемента в DOM
function applyVectorSlant(el, container, slopeDeg, fontSize, lineSeed, charMetaByLine) {
  if (!charMetaByLine.length) {
    container.dataset.mlSlopeExtraY = "0";
    return;
  }

  const rad = (slopeDeg * Math.PI) / 180;
  const cosT = Math.cos(rad);
  const sinT = Math.sin(rad);
  const s2 = sinT * sinT;
  const hasLayout = el.offsetWidth > 0;
  const numLines = charMetaByLine.length;
  let maxAbsY = 0;

  charMetaByLine.forEach((items, lineIdx) => {
    const centerSlot = (items[0].slot + items[items.length - 1].slot) * 0.5;
    let lineCenterX = 0;
    let centerTop = 0;

    if (hasLayout) {
      let minL = Infinity;
      let maxR = -Infinity;
      let minT = Infinity;
      let maxT = -Infinity;
      for (const it of items) {
        const l = it.wrap.offsetLeft;
        const r = l + it.wrap.offsetWidth;
        const top = it.wrap.offsetTop;
        if (l < minL) minL = l;
        if (r > maxR) maxR = r;
        if (top < minT) minT = top;
        if (top > maxT) maxT = top;
      }
      lineCenterX = (minL + maxR) * 0.5;
      centerTop = (minT + maxT) * 0.5;
    }

    const multiLineShiftX = (lineIdx - (numLines - 1) * 0.5) * (fontSize * 1.25) * s2;

    for (const it of items) {
      const natX = hasLayout
        ? (it.wrap.offsetLeft + it.wrap.offsetWidth * 0.5) - lineCenterX
        : (it.slot - centerSlot) * (fontSize * 0.58);
      const vertSlotDist = (it.slot - centerSlot) * (fontSize * 0.96);

      const dx = natX * (cosT - 1) + multiLineShiftX;
      const rowCancelY = hasLayout ? -(it.wrap.offsetTop - centerTop) * s2 : 0;
      const microStep = (seeded(it.i + lineSeed + 1337) - 0.5) * 3.0 * (1 - s2 * 0.65);
      const dy = -sinT * (natX * (1 - s2) + vertSlotDist * s2) + rowCancelY + microStep;

      it.wrap.style.setProperty("--ml-slope-x", `${dx.toFixed(2)}px`);
      it.wrap.style.setProperty("--ml-slope-y", `${dy.toFixed(2)}px`);
      if (Math.abs(dy) > maxAbsY) maxAbsY = Math.abs(dy);
    }
  });

  container.dataset.mlSlopeExtraY = String(Math.ceil(maxAbsY) + 8);
}

export function applyTextElement(container, text, rawStyle, lineColor = "", lineSeed = 0, options = {}) {
  const style = normalizeTrackStyle(rawStyle);
  const perf = options.forceFullQuality ? "full" : getPerformanceMode();
  const isLite = perf === "lite";
  const isBalanced = perf === "balanced";
  const isTerminal = style.zoneMode === "terminal";
  const appendTerminal = Boolean(options.appendTerminal && isTerminal);

  const resolvedFont = resolveFontFamily(style);

  // Настройка контейнера зоны (фон, жёсткие границы, режим терминала)
  container.classList.remove(
    "bg-none", "bg-gradient", "bg-solid", "bg-full-band", "bg-framed",
    "ml-idle-pulse", "has-hard-bounds", "bounds-wrap", "bounds-clip", "is-terminal"
  );

  const bgType = style.backdropType || "gradient";
  container.classList.add(`bg-${bgType}`);
  container.style.setProperty("--ml-bg-rgba", hexToRgba(style.backdropColor, style.backdropOpacity));
  container.style.setProperty("--ml-bg-border", style.glowColor || "#E30022");
  container.style.setProperty("--ml-accent-color", style.accentColor || "#ff2a4b");

  if (style.hardBounds) {
    container.classList.add("has-hard-bounds");
    const bw = Math.max(10, Math.min(96, Number(style.boundsWidth ?? 46)));
    const bh = Math.max(6, Math.min(92, Number(style.boundsHeight ?? 30)));
    container.style.setProperty("--ml-bounds-w", `${bw}vw`);
    container.style.setProperty("--ml-bounds-h", `${bh}vh`);
    container.classList.add(style.boundsOverflow === "clip" ? "bounds-clip" : "bounds-wrap");
  } else {
    container.style.removeProperty("--ml-bounds-w");
    container.style.removeProperty("--ml-bounds-h");
  }

  if (isTerminal) {
    container.classList.add("is-terminal");
  }

  if (!options.skipScreenOffsets) {
    const { offX, offY } = computeCoordsWithRandom(style, lineSeed);
    container.style.setProperty("--ml-offset-x", `${offX.toFixed(2)}vw`);
    container.style.setProperty("--ml-offset-y", `${offY.toFixed(2)}vh`);
  }

  if (appendTerminal) {
    freezeTerminalLines(container, isLite || isBalanced);
  } else {
    container.innerHTML = "";
  }

  const el = document.createElement("div");
  el.className = "ml-lyrics-text";
  el.style.position = "relative";
  if (isTerminal) {
    el.classList.add("ml-terminal-line");
  }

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

  let anim = style.animation || "fade";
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

  if (isLite && (PER_CHAR_ANIMATIONS.has(anim) || (isCustomAnim && customCfg?.mode !== "line"))) {
    anim = "fade";
  }

  let idle = style.idleEffect || "none";
  if ((anim === "ltr-reveal-shake" || anim === "rtl-reveal-shake") && idle === "none") {
    idle = "tremble-mild";
  }
  if ((isLite || isBalanced) && PER_CHAR_IDLE.has(idle)) {
    idle = "none";
  }

  if (!isLite && isCustomAnim && customCfg) {
    el.style.setProperty("--ml-c-x", `${customCfg.fromX}px`);
    el.style.setProperty("--ml-c-y", `${customCfg.fromY}px`);
    el.style.setProperty("--ml-c-scale", String(customCfg.fromScale));
    el.style.setProperty("--ml-c-rot", `${customCfg.fromRotate}deg`);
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

  const segments = parseInlineTags(text);
  const hasInlineShake = !isLite && segments.some(s => s.shake);
  const slantMode = style.angledBaselineMode || (style.angledBaseline ? "small-random" : "off");
  const useAngled = !isLite && slantMode !== "off";

  const needsChars =
    !isLite &&
    (PER_CHAR_ANIMATIONS.has(anim) ||
      PER_CHAR_IDLE.has(idle) ||
      hasInlineShake ||
      useAngled ||
      (isCustomAnim && customCfg && customCfg.mode !== "line"));

  if (needsChars) {
    let total = 0;
    for (const seg of segments) {
      if (seg.br) continue;
      for (const ch of Array.from(seg.text)) {
        if (ch !== "\n" && ch !== " ") total++;
      }
    }
    total = Math.max(total, 1);

    let delayMs;
    if (isCustomAnim && customCfg) {
      delayMs = Math.max(0, Number(customCfg.charDelay) || 26);
    } else if (anim === "keyboard-type") {
      delayMs = Math.max(15, Math.min(250, ((style.animDuration || 0.8) * 1000) / total));
    } else {
      delayMs = Math.max(12, Math.min(48, ((style.animDuration || 0.55) * 1000) / total));
    }
    el.style.setProperty("--ml-char-delay", `${delayMs.toFixed(1)}ms`);

    const rndOrder = Array.from({ length: total }, (_, idx) => idx);
    for (let k = total - 1; k > 0; k--) {
      const j = Math.floor(seeded(k + 55) * (k + 1));
      [rndOrder[k], rndOrder[j]] = [rndOrder[j], rndOrder[k]];
    }

    const hasGlobalTremble = idle === "tremble-mild" || idle === "tremble-hard";
    const intensityMult = (Number(style.trembleIntensity ?? 100) / 100) * (idle === "tremble-hard" ? 1.55 : 1.0);
    const amp = Math.max(0, Number(style.trembleAmplitude ?? 2.0)) * intensityMult;
    const rotAmp = Math.min(22, amp * 0.75);
    const baseTimingSec = Math.max(0.03, (Number(style.trembleTiming ?? 160) / 1000) * (idle === "tremble-hard" ? 0.75 : 1.0));

    let slopeDeg = 0;
    if (useAngled) {
      const rawDeg = Number(style.angledBaselineAngle);
      const baseMag = Number.isFinite(rawDeg) ? Math.max(0, Math.min(90, Math.abs(rawDeg))) : 5;

      if (slantMode === "up") {
        slopeDeg = baseMag;
      } else if (slantMode === "down") {
        slopeDeg = -baseMag;
      } else if (slantMode === "custom") {
        slopeDeg = Number.isFinite(rawDeg) ? Math.max(-90, Math.min(90, rawDeg)) : 0;
      } else if (slantMode === "range-random") {
        const rMin = Math.max(-90, Math.min(90, Number(style.angledBaselineRangeMin ?? -15)));
        const rMax = Math.max(-90, Math.min(90, Number(style.angledBaselineRangeMax ?? 15)));
        const lo = Math.min(rMin, rMax);
        const hi = Math.max(rMin, rMax);
        slopeDeg = lo + seeded(lineSeed + 999) * (hi - lo);
      } else {
        const smallMax = Math.max(0.5, Math.min(90, baseMag || 5));
        const sign = seeded(lineSeed + 777) >= 0.5 ? 1 : -1;
        slopeDeg = sign * smallMax * (0.35 + seeded(lineSeed + 888) * 0.65);
      }
    }

    let charIdx = 0;
    const charMetaByLine = [];
    let currentLineItems = [];
    let slot = 0;

    const pushLineBreak = () => {
      el.appendChild(document.createElement("br"));
      if (useAngled && currentLineItems.length > 0) {
        charMetaByLine.push(currentLineItems);
      }
      currentLineItems = [];
      slot = 0;
    };

    for (const seg of segments) {
      if (seg.br) {
        pushLineBreak();
        continue;
      }

      const segHasStyle = seg.accent || seg.color || seg.bold || seg.italic || (seg.shake && !isLite) || seg.glow;
      let segHost = el;
      if (segHasStyle) {
        const tagSpan = document.createElement("span");
        if (seg.accent) tagSpan.classList.add("ml-tag-accent");
        if (seg.bold) tagSpan.classList.add("ml-tag-bold");
        if (seg.italic) tagSpan.classList.add("ml-tag-italic");
        if (seg.glow) tagSpan.classList.add("ml-tag-glow");
        if (seg.shake && !isLite) tagSpan.classList.add("ml-tag-shake");
        if (seg.color) tagSpan.style.color = seg.color;
        el.appendChild(tagSpan);
        segHost = tagSpan;
      }

      const subLines = seg.text.split("\n");
      subLines.forEach((lineStr, subIdx) => {
        if (subIdx > 0) pushLineBreak();

        const tokens = lineStr.split(/( +)/);
        for (const token of tokens) {
          if (!token) continue;
          if (/^ +$/.test(token)) {
            segHost.appendChild(document.createTextNode(token));
            slot += token.length * 0.55;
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

            if (useAngled) {
              currentLineItems.push({ wrap, slot, i });
              slot += 1;
            }

            if (anim === "scatter-gather") {
              const sx = ((seeded(i + 1) - 0.5) * 90).toFixed(1);
              const sy = ((seeded(i + 101) - 0.5) * 70).toFixed(1);
              const srot = ((seeded(i + 201) - 0.5) * 50).toFixed(1);
              wrap.style.setProperty("--sx", `${sx}px`);
              wrap.style.setProperty("--sy", `${sy}px`);
              wrap.style.setProperty("--srot", `${srot}deg`);
            }

            const inner = document.createElement("span");
            inner.className = "ml-char-inner";
            inner.textContent = ch;

            if (hasGlobalTremble || (seg.shake && !isLite)) {
              const jx1 = ((seeded(i + 301) - 0.5) * 2 * amp).toFixed(2);
              const jy1 = ((seeded(i + 401) - 0.5) * 2 * amp).toFixed(2);
              const jx2 = ((seeded(i + 501) - 0.5) * 2 * amp).toFixed(2);
              const jy2 = ((seeded(i + 601) - 0.5) * 2 * amp).toFixed(2);
              const jx3 = ((seeded(i + 701) - 0.5) * 2 * amp).toFixed(2);
              const jy3 = ((seeded(i + 801) - 0.5) * 2 * amp).toFixed(2);
              const jr1 = ((seeded(i + 901) - 0.5) * 2 * rotAmp).toFixed(2);
              const jr2 = ((seeded(i + 1001) - 0.5) * 2 * rotAmp).toFixed(2);
              const jd = (baseTimingSec * (0.78 + seeded(i + 1101) * 0.44)).toFixed(3);
              const jdelay = (-seeded(i + 1201) * baseTimingSec * 1.5).toFixed(3);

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
            }

            wrap.appendChild(inner);
            wordSpan.appendChild(wrap);
          }
          segHost.appendChild(wordSpan);
        }
      });
    }

    if (useAngled && currentLineItems.length > 0) {
      charMetaByLine.push(currentLineItems);
    }

    if (isTerminal && style.terminalCursor !== false) {
      const cur = document.createElement("span");
      cur.className = "ml-terminal-cursor";
      cur.textContent = "_";
      el.appendChild(cur);
    }

    container.appendChild(el);

    if (useAngled) {
      applyVectorSlant(el, container, slopeDeg, Number(style.size) || 42, lineSeed, charMetaByLine);
    } else {
      container.dataset.mlSlopeExtraY = "0";
    }
  } else {
    // Быстрый рендер без побуквенных обёрток (включая облегчённый режим для слабых ПК)
    for (const seg of segments) {
      if (seg.br) {
        el.appendChild(document.createElement("br"));
        continue;
      }
      const segHasStyle = seg.accent || seg.color || seg.bold || seg.italic || seg.glow;
      if (segHasStyle) {
        const span = document.createElement("span");
        if (seg.accent) span.classList.add("ml-tag-accent");
        if (seg.bold) span.classList.add("ml-tag-bold");
        if (seg.italic) span.classList.add("ml-tag-italic");
        if (seg.glow) span.classList.add("ml-tag-glow");
        if (seg.color) span.style.color = seg.color;
        span.textContent = seg.text;
        el.appendChild(span);
      } else {
        el.appendChild(document.createTextNode(seg.text));
      }
    }

    if (isTerminal && style.terminalCursor !== false) {
      const cur = document.createElement("span");
      cur.className = "ml-terminal-cursor";
      cur.textContent = "_";
      el.appendChild(cur);
    }

    container.appendChild(el);
    container.dataset.mlSlopeExtraY = "0";
  }
}