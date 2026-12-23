/* Floating Nav Bar 0.5.1 — Navigation Management Center */
const VERSION = "0.5.1";
const DEFAULTS = {
  appearance: {
    width: 510,
    opacity: 1,
    hiddenOpacity: 0,
    backgroundOpacity: 0.92,
    background: "#ffffff",
    darkBackground: "#111111",
    borderColor: "#610000",
    radius: 24,
    padding: 3,
    gap: 4,
    iconSize: 23,
    buttonHeight: 40,
    showLabels: false,
    buttonBackground: false,
    align: "center",
    xOffset: 0,
  },
  motion: {
    hideOnScroll: true,
    hideMs: 250,
    showMs: 400,
    idleMs: 1500,
    slidePx: 60,
    easing: "ease-in-out",
  },
  profiles: {
    top: {
      position: "top",
      offset: 56,
      reserve: 52,
      buttons: ["overview", "energy", "settings"],
    },
    bottom: {
      position: "bottom",
      offset: 0,
      reserve: 58,
      buttons: ["overview", "energy", "settings"],
    },
    desktop_top: {
      position: "inline",
      hideOnScroll: false,
      reserve: 0,
      buttons: ["overview", "energy", "settings"],
    },
    desktop_bottom: {
      position: "inline",
      hideOnScroll: false,
      reserve: 0,
      buttons: ["overview", "energy", "settings"],
    },
  },
  buttons: {
    overview: {
      name: "Overview",
      icon: "mdi:home",
      tap_action: {
        action: "navigate",
        navigation_path: "/lovelace",
      },
    },
    energy: {
      name: "Energy",
      icon: "mdi:lightning-bolt",
      tap_action: {
        action: "navigate",
        navigation_path: "/energy",
      },
    },
    settings: {
      name: "Settings",
      icon: "mdi:cog",
      tap_action: {
        action: "navigate",
        navigation_path: "/config",
      },
    },
  },
};

// Public design values only. No dashboard data is imported into this resource.
function originalDesign(key, screen) {
  if (key === "motion")
    return {
      scrollMode: "idle",
      opacity: 1,
      hiddenOpacity: 0,
      hideMs: 1000,
      showMs: 1000,
      idleMs: 1500,
      slidePx: 0,
      slideDirection: "auto",
      easing: "ease-in-out",
      scrollThreshold: 8.5,
      thresholdMode: "event",
    };
  const top = key === "top",
    inline = screen === "tablet" || screen === "desktop";
  const alpha = inline ? 0 : top ? 0.875 : 0.925;
  const border = top ? "#d3d3d3" : "#808080";
  return {
    position: inline ? "inline" : key,
    offset: !inline && top ? 56 : 0,
    reserveMode: !inline && top ? "manual" : "none",
    reserve: !inline && top ? 50 : 0,
    align: "center",
    widthMode: "fixed",
    width: 510,
    height: top ? 47 : 65,
    edgeMargin: top ? 2 : 0,
    xOffset: 0,
    padding: 0,
    blur: 0,
    gap: top ? 12 : 20,
    background: "#ffffff",
    darkBackground: "#000000",
    backgroundOpacity: alpha,
    darkBackgroundOpacity: alpha,
    borderColor: border,
    darkBorderColor: border,
    borderWidth: 0,
    borderTop: !inline && !top ? 1 : 0,
    borderBottom: !inline && top ? 1 : 0,
    radius: 0,
    radiusTL: top || inline ? 0 : 25,
    radiusTR: top || inline ? 0 : 25,
    iconSize: 24,
    buttonHeight: 40,
    buttonPadding: 0,
    buttonBackground: false,
    showLabels: false,
    buttonWidth: top ? 40 : 70,
    activeColor: top ? "#5f9ea0" : "#ffd700",
  };
}
function originalStarter() {
  const buttons = {};
  for (const [id, name, icon] of [
    ["lights", "Lights", "lightbulb"],
    ["climate", "Climate", "thermostat"],
    ["media", "Media", "play-circle"],
    ["security", "Security", "shield-home"],
    ["favorites", "Favorites", "star"],
    ["scenes", "Scenes", "palette"],
  ]) {
    buttons[id] = { name, icon: "mdi:" + icon, tap_action: { action: "none" } };
  }
  const profiles = {};
  for (const key of ["top", "bottom"]) {
    const order =
      key === "top"
        ? [
            "overview",
            "lights",
            "security",
            "climate",
            "media",
            "energy",
            "settings",
          ]
        : ["overview", "settings", "favorites", "scenes"];
    const screens = {};
    for (const screen of ["tablet", "desktop"])
      screens[screen] = {
        position: "inline",
        offset: 0,
        reserveMode: "none",
        backgroundOpacity: 0,
        darkBackgroundOpacity: 0,
        borderTop: 0,
        borderBottom: 0,
        radiusTL: 0,
        radiusTR: 0,
      };
    profiles[key] = { ...originalDesign(key), buttons: order, screens };
    profiles["desktop_" + key] = {
      ...originalDesign(key, "desktop"),
      buttons: order,
      scrollMode: "always",
    };
  }
  return {
    profiles,
    buttons,
    motion: originalDesign("motion"),
    appearance: originalDesign("bottom"),
    configure: {
      buttons: profiles.bottom.buttons,
      screens: { tablet: {}, desktop: {} },
    },
    screenDefaults: {
      tablet: profiles.bottom.screens.tablet,
      desktop: profiles.bottom.screens.desktop,
    },
  };
}
// Traverse only configuration layers that own button appearances.
function migrateButtonFills(settings) {
  if (settings.buttonFillMigration === 1) return;
  const clear = (layer) => {
    if (!layer || typeof layer !== "object") return;
    for (const key of [
      "buttonBackground",
      "show_background",
      "state_background",
    ])
      if (Object.hasOwn(layer, key)) layer[key] = false;
  };
  const scope = (layer) => {
    clear(layer);
    for (const button of [
      ...Object.values(layer?.exceptions || {}),
      ...Object.values(layer?.buttonOverrides || {}),
    ])
      clear(button);
  };
  for (const layer of [
    settings.appearance,
    settings.configure,
    ...Object.values(settings.screenDefaults || {}),
    ...Object.values(settings.bars || {}),
    ...Object.values(settings.profiles || {}),
  ]) {
    scope(layer);
    Object.values(layer?.screens || {}).forEach(scope);
  }
  Object.values(settings.buttons || {}).forEach(clear);
  for (const preset of Object.values(settings.presets || {})) {
    scope(preset?.base);
    Object.values(preset?.screens || {}).forEach(scope);
  }
  settings.buttonFillMigration = 1;
}
function rememberButtonFillRecovery(card, previous, next) {
  if (
    !card.button_fill_recovery &&
    previous?.buttonFillMigration !== 1 &&
    next?.buttonFillMigration === 1 &&
    Object.keys(previous || {}).some((k) => k !== "starter")
  ) {
    card.button_fill_recovery = JSON.parse(JSON.stringify(previous));
  }
}
function migrateSettings(input = {}, editing = true) {
  const fresh =
    input?.starter === "original" && Object.keys(input).length === 1;
  const out = JSON.parse(
    JSON.stringify(fresh ? originalStarter() : input || {}),
  );
  migrateButtonFills(out);
  out.schemaVersion = 2;
  if (editing) out.presets = normalizePresets(out.presets);
  if (!out.bars) {
    out.bars = {};
    for (const id of new Set([
      ...Object.keys(DEFAULTS.profiles),
      ...Object.keys(out.profiles || {}),
    ])) {
      const p = {
        ...(DEFAULTS.profiles[id] || {
          position: "inline",
          reserve: 0,
          buttons: [],
        }),
        ...out.profiles?.[id],
      };
      out.bars[id] = {
        ...p,
        name:
          p.name ||
          id.replace(/_/g, " ").replace(/\b\w/g, (x) => x.toUpperCase()),
        screens: p.screens || {},
      };
    }
  }
  out.buttons ??= {};
  out.appearance ??= {};
  out.motion ??= {};
  out.screenDefaults ??= {};
  out.breakpoints ??= { mobileMax: 767, tabletMax: 1023 };

  const legacyConfig = !out.configure;
  for (const key of ["opacity", "hiddenOpacity"]) {
    if (out.appearance[key] != null) {
      out.motion[key] ??= out.appearance[key];
      delete out.appearance[key];
    }
  }
  const normalizeLayer = (layer) => {
    if (layer.hideOnScroll != null && !layer.scrollMode)
      layer.scrollMode = layer.hideOnScroll ? "idle" : "always";
    if (legacyConfig && layer.reserve != null && !layer.reserveMode)
      layer.reserveMode = "manual";
  };
  for (const layer of [
    out.motion,
    out.appearance,
    ...Object.values(out.screenDefaults),
  ])
    normalizeLayer(layer);
  out.configure ??= {
    buttons: DEFAULTS.profiles.bottom.buttons.filter((k) => catalog(out)[k]),
  };
  for (const bar of [out.configure, ...Object.values(out.bars)]) {
    for (const [screen, layer] of [
      ["base", bar],
      ...Object.entries(bar.screens || {}),
    ]) {
      normalizeLayer(layer);
      if (
        legacyConfig &&
        layer === bar &&
        bar !== out.configure &&
        !bar.position &&
        !out.appearance.position &&
        !Object.values(out.screenDefaults).some((x) => x.position)
      )
        bar.position = "inline";
      // A matching occurrence in a legacy screen keeps its base placement identity.
      const counts = new Map();
      if (Array.isArray(layer.buttons)) {
        layer.placements = layer.buttons.map((key, i) => {
          const occurrence = counts.get(key) || 0;
          counts.set(key, occurrence + 1);
          const base =
            layer === bar
              ? null
              : bar.placements?.filter((p) => p.key === key)[occurrence];
          const prev = layer.placements?.[i];
          return prev?.id && prev.key === key
            ? prev
            : { id: base?.id || (editing ? newId() : screen + "-" + i), key };
        });
      }
      if (layer.buttonOverrides) {
        for (const place of layer.placements || bar.placements || []) {
          const legacy =
            Object.hasOwn(layer.buttonOverrides, place.key) &&
            layer.buttonOverrides[place.key];
          if (legacy) {
            const map = (layer.exceptions ??= {});
            map[place.id] = {
              ...JSON.parse(JSON.stringify(legacy)),
              ...map[place.id],
            };
          }
        }
        for (const key of Object.keys(layer.buttonOverrides))
          if (
            (layer.placements || bar.placements || []).some(
              (p) => p.key === key,
            )
          )
            delete layer.buttonOverrides[key];
      }
    }
  }
  return out;
}
function copyBar(bar) {
  const copy = JSON.parse(JSON.stringify(bar)),
    ids = new Map();
  const fresh = (id) => {
    if (!ids.has(id)) ids.set(id, newId());
    return ids.get(id);
  };
  for (const layer of [copy, ...Object.values(copy.screens || {})]) {
    for (const p of layer.placements || []) p.id = fresh(p.id);
    if (layer.exceptions)
      layer.exceptions = Object.fromEntries(
        Object.entries(layer.exceptions).map(([id, v]) => [fresh(id), v]),
      );
  }
  return copy;
}
function screenWidth(bp, screen) {
  return screen === "mobile"
    ? 240
    : screen === "tablet"
      ? Number(bp.mobileMax) + 1
      : Number(bp.tabletMax) + 1;
}
function screenClass(settings, width) {
  const mobile = Math.max(
    240,
    Math.min(3000, Number(settings.breakpoints?.mobileMax) || 767),
  );
  const tablet = Math.max(
    mobile + 1,
    Math.min(6000, Number(settings.breakpoints?.tabletMax) || 1023),
  );
  return width <= mobile ? "mobile" : width <= tablet ? "tablet" : "desktop";
}
function catalog(settings) {
  const entries = { ...DEFAULTS.buttons };
  for (const [k, v] of Object.entries(settings.buttons || {})) {
    if (v === null) delete entries[k];
    else entries[k] = { ...entries[k], ...v };
  }
  return entries;
}
function chooseBar(settings, config, width) {
  const id = config.bar_id ?? config.profile ?? "top";
  const migrated = settings;
  const bar = Object.hasOwn(migrated.bars, id) ? migrated.bars[id] : null;
  if (!bar)
    return {
      name: "Unknown bar",
      buttons: [],
      position: "inline",
      visible: false,
      missing: true,
    };
  const screen = screenClass(migrated, width);
  const scoped = bar.screens?.[screen] || {};
  const effective = blend(bar, scoped);
  if (
    Object.hasOwn(scoped, "hideOnScroll") &&
    !Object.hasOwn(scoped, "scrollMode")
  )
    delete effective.scrollMode;
  return {
    ...effective,

    baseExceptions: bar.exceptions,
    screenExceptions: scoped.exceptions,
    buttonOverrides: Object.fromEntries(
      [
        ...new Set([
          ...Object.keys(bar.buttonOverrides || {}),
          ...Object.keys(scoped.buttonOverrides || {}),
        ]),
      ].map((k) => [
        k,
        { ...bar.buttonOverrides?.[k], ...scoped.buttonOverrides?.[k] },
      ]),
    ),
    screen,
  };
}
function findSettingsCards(x) {
  const cards = [];
  function walk(n) {
    if (!n || typeof n !== "object") return;
    if (n.type === "custom:floating-nav-settings") {
      cards.push(n);
      return;
    }
    for (const v of Object.values(n)) if (v && typeof v === "object") walk(v);
  }
  walk(x);
  return cards;
}
function applySettingsSave(dashboard, baseline, draft) {
  const next = JSON.parse(JSON.stringify(dashboard)),
    cards = findSettingsCards(next);
  if (cards.length !== 1)
    throw Error("Expected exactly one settings card in this dashboard.");
  if (
    JSON.stringify(cards[0].settings || {}) !== JSON.stringify(baseline || {})
  )
    throw Error("Settings changed elsewhere. Reload before saving.");
  rememberButtonFillRecovery(cards[0], baseline, draft);
  cards[0].settings = JSON.parse(JSON.stringify(draft));
  return next;
}
function normalizePresets(source) {
  const result = {};
  for (const [id, preset] of Object.entries(source || {})) {
    if (
      !/^bar-[a-z0-9-]+$|^[a-f0-9-]{36}$/i.test(id) ||
      !preset ||
      !["configure", "appearance", "motion"].includes(preset.category) ||
      typeof preset.name !== "string" ||
      !preset.name.trim() ||
      !preset.base ||
      typeof preset.base !== "object" ||
      Array.isArray(preset.base)
    )
      continue;
    result[id] = preset;
  }
  return result;
}
function mergePresetSettings(current, incoming) {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming))
    throw Error("Settings object required");
  const result = JSON.parse(JSON.stringify(current)),
    source = migrateSettings(incoming);
  for (const group of ["buttons", "bars", "presets"]) {
    result[group] ??= {};
    for (const [key, value] of Object.entries(source[group] || {}))
      if (!Object.hasOwn(result[group], key))
        Object.defineProperty(result[group], key, {
          value: JSON.parse(JSON.stringify(value)),
          enumerable: true,
          writable: true,
          configurable: true,
        });
  }
  return result;
}
function newId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    "bar-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)
  );
}

function scrollMode(o) {
  return o.position === "inline" || o.visible === false || o.missing
    ? "always"
    : ["always", "idle", "direction"].includes(o.scrollMode)
      ? o.scrollMode
      : o.hideOnScroll === false
        ? "always"
        : "idle";
}
class VisibilityController {
  constructor(
    paint,
    clock = { set: (f, n) => setTimeout(f, n), clear: (t) => clearTimeout(t) },
  ) {
    this.paint = paint;
    this.clock = clock;
    this.hidden = false;
    this.options = {};
    this.distance = 0;
    this.direction = 0;
    this.timer = null;
  }
  cancel() {
    if (this.timer !== null) this.clock.clear(this.timer);
    this.timer = null;
  }
  show(value) {
    if (this.hidden !== value) {
      this.hidden = value;
      this.paint(value);
    }
  }
  reset() {
    this.cancel();
    this.distance = 0;
    this.direction = 0;
    this.show(false);
  }
  configure(o, blocked = false) {
    const next = {
      mode: blocked ? "always" : scrollMode(o),
      delay: o.idleMs ?? 1500,
      threshold: o.scrollThreshold ?? 0,
      perEvent: o.thresholdMode === "event",
    };
    if (JSON.stringify(next) !== JSON.stringify(this.options)) {
      this.options = next;
      this.reset();
    }
  }
  scroll(delta) {
    const { mode, delay, threshold } = this.options;
    if (mode === "always" || !Number.isFinite(delta) || !delta) return;
    const direction = Math.sign(delta);
    if (direction !== this.direction) {
      this.distance = 0;
      this.direction = direction;
    }
    this.distance += Math.abs(delta);
    if (
      !this.hidden &&
      (this.options.perEvent
        ? Math.abs(delta) <= threshold
        : this.distance < threshold)
    )
      return;
    if (mode === "direction") {
      if (direction > 0) {
        this.cancel();
        this.show(true);
      } else if (this.hidden && this.timer === null)
        this.timer = this.clock.set(() => {
          this.timer = null;
          this.show(false);
        }, delay);
      return;
    }
    this.show(true);
    this.cancel();
    this.timer = this.clock.set(() => {
      this.timer = null;
      this.distance = 0;
      this.show(false);
    }, delay);
  }
  dispose() {
    this.reset();
  }
}
function scrollDelta(previous, current) {
  return Number.isFinite(previous) && Number.isFinite(current)
    ? current - previous
    : 0;
}
function buttonPlacement(b) {
  const bound = (v, min, max, def = 0) =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.max(min, Math.min(max, v))
      : def;
  return {
    before: bound(b.spaceBefore, 0, 160),
    after: bound(b.spaceAfter, 0, 160),
    x: bound(b.offsetX, -100, 100),
    y: bound(b.offsetY, -50, 50),
    anchor:
      typeof b.anchorPercent === "number"
        ? bound(b.anchorPercent, 0, 100)
        : null,
  };
}
function placementCSS(b, manual) {
  const p = buttonPlacement(b);
  return (
    (manual && p.anchor !== null
      ? "position:absolute!important;left:" +
        (p.anchor === 0 || p.anchor === 100
          ? p.anchor === 0
            ? "var(--fnb-half-button, 18px)"
            : "calc(100% - var(--fnb-half-button, 18px))"
          : p.anchor + "%") +
        "!important;top:50%!important;translate:-50% -50%;"
      : "") +
    "margin-inline-start:" +
    p.before +
    "px!important;margin-inline-end:" +
    p.after +
    "px!important;transform:translate(" +
    p.x +
    "px," +
    p.y +
    "px)!important;"
  );
}

const edges = ["borderTop", "borderRight", "borderBottom", "borderLeft"];
const corners = ["radiusTL", "radiusTR", "radiusBR", "radiusBL"];
function blend(...layers) {
  const result = {};
  for (const layer of layers.filter(Boolean)) {
    if (layer.borderWidth != null)
      for (const edge of edges) result[edge] = layer.borderWidth;
    if (layer.radius != null)
      for (const corner of corners) result[corner] = layer.radius;
    Object.assign(result, layer);
    if (Object.hasOwn(layer, "easing"))
      for (const key of ["hideEasing", "showEasing"])
        if (!Object.hasOwn(layer, key)) result[key] = layer.easing;
    if (layer.hideOnScroll != null && !Object.hasOwn(layer, "scrollMode"))
      result.scrollMode = layer.hideOnScroll ? "idle" : "always";
  }
  return result;
}
function normalizeColor(v, f) {
  if (
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((x) => Number.isInteger(x) && x >= 0 && x <= 255)
  )
    return "#" + v.map((n) => n.toString(16).padStart(2, "0")).join("");
  if (typeof v === "string" && /^#[a-f0-9]{3}$/i.test(v))
    return (
      "#" +
      v
        .slice(1)
        .split("")
        .map((x) => x + x)
        .join("")
    );
  return typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : f;
}
function cardYaml(id, path) {
  return [
    "type: custom:floating-nav-bar",
    "bar_id: " + JSON.stringify(String(id)),
    "settings_dashboard: " + JSON.stringify(path),
    "",
  ].join("\n");
}
function resolve(settings = {}, config = {}, width = 1024) {
  settings = migrateSettings(settings, false);
  const p = chooseBar(settings, config, width);
  const layers = [
    { position: "bottom", visible: true, reserveMode: "auto", offset: 0 },
    DEFAULTS.appearance,
    DEFAULTS.motion,
    settings.appearance,
    settings.motion,
    settings.screenDefaults?.[p.screen],
    p,
    config.overrides?.reserve != null
      ? { reserveMode: "manual", ...config.overrides }
      : config.overrides,
  ];
  const x = blend(...layers);
  x.scrollMode = scrollMode(x);
  const n = (key, min, max, fallback) =>
    (x[key] = Number.isFinite(Number(x[key]))
      ? Math.min(max, Math.max(min, Number(x[key])))
      : fallback);
  for (const [k, a, b, c] of [
    ["width", 100, 2400, 510],
    ["opacity", 0, 1, 1],
    ["hiddenOpacity", 0, 1, 0],
    ["backgroundOpacity", 0, 1, 0.92],
    ["radius", 0, 80, 24],
    ["padding", 0, 32, 3],
    ["gap", 0, 40, 4],
    ["iconSize", 12, 64, 23],
    ["buttonHeight", 28, 100, 40],
    ["hideMs", 0, 5000, 250],
    ["showMs", 0, 5000, 400],
    ["idleMs", 100, 10000, 1500],
    ["slidePx", 0, 300, 60],
    ["offset", 0, 400, 0],
    ["reserve", 0, 300, 52],
  ])
    n(k, a, b, c);
  n("xOffset", -400, 400, 0);
  n("borderWidth", 0, 12, 1);
  for (const k of ["radiusTL", "radiusTR", "radiusBR", "radiusBL"])
    n(k, 0, 100, x.radius);
  for (const k of ["borderTop", "borderRight", "borderBottom", "borderLeft"])
    n(k, 0, 12, x.borderWidth);
  n("height", 0, 180, 0);
  n("edgeMargin", 0, 60, 6);
  n("buttonPadding", 0, 30, 0);
  if (!["full", "fixed", "content"].includes(x.widthMode))
    x.widthMode = "fixed";
  if (
    ![
      "start",
      "center",
      "end",
      "space-evenly",
      "space-between",
      "space-around",
      "manual",
    ].includes(x.distribution)
  )
    x.distribution = "space-evenly";

  n("blur", 0, 40, 0);
  n("scrollThreshold", 0, 100, 0);
  if (!["left", "center", "right"].includes(x.align)) x.align = "center";
  if (!["top", "bottom", "inline"].includes(x.position)) x.position = "inline";
  if (
    !["linear", "ease", "ease-in", "ease-out", "ease-in-out"].includes(x.easing)
  )
    x.easing = "ease-in-out";
  for (const key of ["hideEasing", "showEasing"])
    if (
      !["linear", "ease", "ease-in", "ease-out", "ease-in-out"].includes(x[key])
    )
      x[key] = x.easing;
  const color = normalizeColor;
  for (const k of ["background", "darkBackground", "borderColor"])
    x[k] = color(x[k], DEFAULTS.appearance[k]);
  x.darkBorderColor = color(x.darkBorderColor, x.borderColor);
  n("darkBackgroundOpacity", 0, 1, x.backgroundOpacity);
  const buttons = catalog(settings);

  x.items = (Array.isArray(x.buttons) ? x.buttons : []).flatMap((key, i) => {
    if (typeof key !== "string" || !Object.hasOwn(buttons, key)) return [];
    const pid = x.placements?.[i]?.key === key ? x.placements[i].id : null;
    const definition = buttons[key];
    return [
      {
        ...buttonDefaults(x),
        ...definition,
        ...p.buttonOverrides?.[key],
        ...p.baseExceptions?.[pid],
        ...p.screenExceptions?.[pid],
        ...config.button_overrides?.[key],
        key,
        placementId: pid,
      },
    ];
  });
  if (x.distribution === "manual")
    x.items = x.items.map((b, i, a) => ({
      ...b,
      anchorPercent:
        typeof b.anchorPercent === "number"
          ? b.anchorPercent
          : (100 * (i + 0.5)) / a.length,
    }));
  if (x.buttonWidth > 0 && x.items.length > 1) {
    const available =
      Math.min(width - 2 * x.edgeMargin, x.width) -
      2 * x.padding -
      x.borderLeft -
      x.borderRight;
    x.gap = Math.min(
      x.gap,
      Math.max(
        0,
        Math.floor((available - 36 * x.items.length) / (x.items.length - 1)),
      ),
    );
  }
  return x;
}
function hasActionTarget(target) {
  return ["entity_id", "device_id", "area_id", "floor_id", "label_id"].some(
    (key) => {
      const value = target?.[key];
      return Array.isArray(value) ? value.length : !!value;
    },
  );
}
function compatibleActionEntity(entity, service) {
  const filters = [service?.target?.entity].flat().filter(Boolean);
  return (
    !!entity &&
    (!filters.length ||
      filters.some(
        (filter) =>
          !filter.domain ||
          [filter.domain].flat().includes(entity.split(".")[0]),
      ))
  );
}
function safeButton(b, states, opts, i, services) {
  const {
    key,
    placementId,
    activeColor,
    inactiveColor,
    activeState,
    doorEntity,
    spinWhenActive,
    entityRegistryId,
    doorRegistryId,
    visibleWhen,
    iconSize,
    iconColor,
    buttonWeight,
    spaceBefore,
    spaceAfter,
    offsetX,
    offsetY,
    anchorPercent,
    ...raw
  } = b;
  const out = {
    tap_action: { action: "none" },
    hold_action: { action: "none" },
    double_tap_action: { action: "none" },
    show_name: opts.showLabels,
    show_icon: true,
    force_icon: true,
    show_background: opts.buttonBackground,
    state_background: false,
    ...raw,
    ...(opts.transparentButtons === true
      ? { show_background: false, state_background: false }
      : {}),
    css_class: "fnb-item-" + i,
    fill_width: false,
  };
  const exists =
    typeof raw.entity === "string" &&
    !!states[raw.entity] &&
    !["unknown", "unavailable"].includes(states[raw.entity].state);
  if (!exists && (raw.entity || entityRegistryId)) {
    delete out.entity;
    out.icon ||= "mdi:alert-circle-outline";
  }
  for (const key of ["tap_action", "double_tap_action", "hold_action"]) {
    const { targetSource, ...action } = out[key] || { action: "none" };
    const service = ["perform-action", "call-service"].includes(action.action);
    const [domain, name] = (
      action.perform_action ||
      action.service ||
      ""
    ).split(".");
    const metadata = services?.[domain]?.[name];
    if (service && targetSource === "associated") {
      if (!exists || !compatibleActionEntity(raw.entity, metadata)) {
        out[key] = { action: "none" };
        continue;
      }
      action.target = { entity_id: raw.entity };
      for (const field of ["data", "service_data"])
        if (action[field]) {
          action[field] = { ...action[field] };
          for (const key of [
            "entity_id",
            "device_id",
            "area_id",
            "floor_id",
            "label_id",
          ])
            delete action[field][key];
        }
    } else if (
      !exists &&
      (raw.entity || entityRegistryId) &&
      !["navigate", "url", "none"].includes(action.action) &&
      !(
        service &&
        (targetSource === "independent" ||
          action.target ||
          [action.data, action.service_data].some((data) =>
            hasActionTarget(data),
          ))
      )
    ) {
      out[key] = { action: "none" };
      continue;
    }
    if (
      service &&
      (targetSource === "independent" || metadata?.target) &&
      ![action.target, action.data, action.service_data].some((data) =>
        hasActionTarget(data),
      )
    ) {
      out[key] = { action: "none" };
      continue;
    }
    out[key] = action;
  }
  return out;
}

function buttonDefaults(o) {
  const values = {
    show_name: o.showLabels,
    show_background: o.buttonBackground,
  };
  for (const k of [
    "iconSize",
    "buttonHeight",
    "buttonPadding",
    "buttonRadius",
    "outlineWidth",
    "iconColor",
    "inactiveColor",
    "activeColor",
    "unavailableColor",
    "buttonColor",
    "buttonOpacity",
    "outlineColor",
  ]) {
    for (const key of [k, "dark" + k[0].toUpperCase() + k.slice(1)])
      if (o[key] != null) values[key] = o[key];
  }
  return values;
}
const clone = (x) => JSON.parse(JSON.stringify(x));
const hexRGBA = (hex, a) =>
  "rgba(" +
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",") +
  "," +
  a +
  ")";
const NONE = { action: "none" };
const registry = new Map();
const identityCache = new WeakMap();
function bindIdentity(b, entries) {
  const copy = { ...b };
  if (b.visibleWhen?.registryId) {
    const e = entries?.find((x) => x.id === b.visibleWhen.registryId);
    copy.visibleWhen = { ...b.visibleWhen, entity: e?.entity_id };
  }
  for (const [stable, mutable] of [
    ["entityRegistryId", "entity"],
    ["doorRegistryId", "doorEntity"],
  ])
    if (b[stable]) {
      const e = entries?.find((x) => x.id === b[stable]);
      copy[mutable] = e?.entity_id;
    }
  if (
    b.entityRegistryId &&
    copy.entity &&
    b.entity &&
    copy.entity !== b.entity
  ) {
    for (const k of ["tap_action", "hold_action", "double_tap_action"]) {
      const a = b[k];
      if (!a?.target) continue;
      const old = a.target.entity_id;
      const next = Array.isArray(old)
        ? old.map((x) => (x === b.entity ? copy.entity : x))
        : old === b.entity
          ? copy.entity
          : old;
      copy[k] = { ...a, target: { ...a.target, entity_id: next } };
    }
  }
  return copy;
}
async function registryEntries(hass) {
  const key = hass.connection || hass;
  const old = identityCache.get(key);
  if (old && old.entities === hass.entities && Date.now() - old.time < 30000)
    return old.promise;
  const promise = hass
    .callWS({ type: "config/entity_registry/list" })
    .then((x) => (Array.isArray(x) ? x : []))
    .catch(() => []);
  identityCache.set(key, {
    time: Date.now(),
    promise,
    entities: hass.entities,
  });
  return promise;
}
const dashboardRequest = (path, type = "lovelace/config") => ({
  type,
  ...(path === "lovelace" ? {} : { url_path: path }),
});
// Keep recovery snapshots off the shared settings dashboard.
const vaultPath = "floating-nav-recovery";
const sameConfig = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const encodeBytes = (bytes) =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
const decodeBytes = (value) =>
  Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
async function recoveryKey(session, salt) {
  const id = encodeBytes(salt);
  if (session.salt === id && session.key) return session.key;
  session.key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    session.material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  session.salt = id;
  return session.key;
}
async function sealHistory(session, records, salt) {
  const key = await recoveryKey(session, salt);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new TextEncoder().encode(JSON.stringify(records));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, bytes),
  );
  // Use chunks to avoid exceeding argument and string conversion limits.
  let binary = "";
  for (let i = 0; i < cipher.length; i += 16384)
    binary += String.fromCharCode(...cipher.subarray(i, i + 16384));
  return {
    salt: encodeBytes(salt),
    nonce: encodeBytes(nonce),
    cipher: btoa(binary),
  };
}
async function openHistory(session, value) {
  try {
    const key = await recoveryKey(session, decodeBytes(value.salt));
    const bytes = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: decodeBytes(value.nonce) },
      key,
      decodeBytes(value.cipher),
    );
    const records = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(records)) throw Error("Invalid history");
    return records;
  } catch {
    throw Error(
      "Could not unlock dashboard backups. Check the recovery passphrase.",
    );
  }
}

async function previousDashboardBackups(hass, phrase) {
  if (!hass.user?.is_admin || !globalThis.isSecureContext)
    throw Error(
      "Use an administrator account on a secure Home Assistant connection.",
    );
  const rows = await hass.callWS({ type: "lovelace/dashboards/list" });
  if (
    !rows.some(
      (row) =>
        row.url_path === vaultPath &&
        row.mode === "storage" &&
        row.require_admin === true,
    )
  )
    throw Error("Earlier recovery dashboard is unavailable.");
  const original = await hass.callWS({
    ...dashboardRequest(vaultPath),
    force: true,
  });
  if (
    Array.isArray(original.floatingNavHistory) &&
    !original.floatingNavEncrypted
  )
    return original.floatingNavHistory;
  if (!original.floatingNavEncrypted)
    throw Error("No earlier dashboard backups were found.");
  if (phrase.length < 16)
    throw Error("Enter the recovery passphrase used to create these backups.");
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(phrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return openHistory({ material }, original.floatingNavEncrypted);
}
// HA opens this store using the authenticated connection's user ID. Each
// transaction uses a separate entry so independent devices cannot replace
// one another's new backups. Key material stays inside that same account.
const recoveryPrefix = "floating_nav.recovery.v1.";
async function dashboardHistory(hass) {
  if (!hass.user?.is_admin) throw Error("Administrator access required.");
  if (!globalThis.isSecureContext)
    throw Error(
      "Use a secure Home Assistant connection for dashboard backups.",
    );
  const account = async (key) => {
    const result = await hass.callWS({
      type: "frontend/get_user_data",
      ...(key ? { key } : {}),
    });
    if (!Object.hasOwn(result || {}, "value"))
      throw Error("Home Assistant recovery storage is unavailable.");
    return result.value;
  };
  const [all, rows] = await Promise.all([
    account(),
    hass.callWS({ type: "lovelace/dashboards/list" }),
  ]);
  if (!all || typeof all !== "object" || Array.isArray(all))
    throw Error("Invalid Home Assistant recovery storage response.");
  const original = new Map();
  const entries = await Promise.all(
    Object.entries(all)
      .filter(([key, value]) => key.startsWith(recoveryPrefix) && value != null)
      .map(async ([key, value]) => {
        const cryptoKey = await crypto.subtle.importKey(
          "raw",
          decodeBytes(value.key),
          "AES-GCM",
          false,
          ["decrypt"],
        );
        const [record] = await openHistory(
          { key: cryptoKey, salt: value.salt },
          value,
        );
        if (
          !record?.id ||
          key !== recoveryPrefix + record.id ||
          !record.target?.id ||
          !Array.isArray(record.before?.views) ||
          !Array.isArray(record.after?.views)
        )
          throw Error("A stored dashboard backup is invalid.");
        original.set(record.id, { record, value });
        return record;
      }),
  );
  const records = clone(entries).sort((a, b) => b.date.localeCompare(a.date));
  const read = (path) =>
    hass.callWS({ ...dashboardRequest(path), force: true });
  const save = async (path, config) => {
    await hass.callWS({
      ...dashboardRequest(path, "lovelace/config/save"),
      config,
    });
    if (!sameConfig(await read(path), config))
      throw Error(
        "Dashboard readback mismatch. Review recovery before continuing.",
      );
  };
  const commit = async () => {
    const next = new Map(records.map((record) => [record.id, record]));
    for (const id of new Set([...original.keys(), ...next.keys()])) {
      const old = original.get(id),
        record = next.get(id);
      if (sameConfig(old?.record, record)) continue;
      const key = recoveryPrefix + id;
      let value = null;
      if (record) {
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const cryptoKey = await crypto.subtle.importKey(
          "raw",
          bytes,
          "AES-GCM",
          false,
          ["encrypt"],
        );
        value = {
          ...(await sealHistory(
            { key: cryptoKey, salt: encodeBytes(salt) },
            [record],
            salt,
          )),
          key: encodeBytes(bytes),
        };
      }
      if (!sameConfig(await account(key), old?.value ?? null))
        throw Error("Recovery history changed. Inspect again.");
      await hass.callWS({ type: "frontend/set_user_data", key, value });
      if (!sameConfig(await account(key), value))
        throw Error("Recovery backup could not be verified.");
    }
  };
  return {
    rows: rows.filter((row) => row.url_path !== vaultPath),
    targets: rows.filter(
      (row) => row.mode === "storage" && row.url_path !== vaultPath,
    ),
    legacy: rows.some((row) => row.url_path === vaultPath),
    records,
    read,
    save,
    commit,
  };
}

function canDeleteRecovery(record, records) {
  return (
    !!record &&
    !record.protected &&
    ["accepted", "restored", "resolved"].includes(record.status) &&
    !records.some((row) => row.status === "pending" && row.undoId === record.id)
  );
}
async function deleteRecovery(hass, ids) {
  const history = await dashboardHistory(hass);
  for (const id of ids) {
    if (
      !canDeleteRecovery(
        history.records.find((r) => r.id === id),
        history.records,
      )
    )
      throw Error("A selected backup is unavailable or protected by recovery.");
  }
  const deleting = new Set(ids);
  history.records.splice(
    0,
    history.records.length,
    ...history.records.filter((r) => !deleting.has(r.id)),
  );
  await history.commit();
}

function dashboardCards(view, visit, path = []) {
  if (!view || typeof view !== "object") return;
  if (view.type === "custom:floating-nav-bar") visit(view, path);
  for (const key of ["sections", "cards", "elements"]) {
    if (Array.isArray(view[key]))
      view[key].forEach((child, i) =>
        dashboardCards(child, visit, [...path, key, i]),
      );
  }
  if (view.card) dashboardCards(view.card, visit, [...path, "card"]);
}
function cardGroups(view) {
  if (view.strategy || view.type === "panel" || view.panel) return [];
  if (view.type === "sections")
    return (view.sections || []).flatMap((section, index) =>
      section.type === "grid" && Array.isArray(section.cards)
        ? [{ cards: section.cards, index }]
        : [],
    );
  return Array.isArray(view.cards) ? [{ cards: view.cards, index: null }] : [];
}
function barPlacement(settings, id) {
  const positions = [
    390,
    screenWidth(settings.breakpoints, "tablet"),
    screenWidth(settings.breakpoints, "desktop"),
  ].map((width) => resolve(settings, { bar_id: id }, width).position);
  return positions.find((p) => p !== "inline") || "inline";
}
function surgicalUndo(before, after, current) {
  if (sameConfig(current, after)) return clone(before);
  if (
    !sameConfig(
      before.views.map((v) => v.path ?? v.title),
      after.views.map((v) => v.path ?? v.title),
    ) ||
    !sameConfig(
      current.views?.map((v) => v.path ?? v.title),
      after.views.map((v) => v.path ?? v.title),
    )
  )
    throw Error("View identity changed. Review a full restore.");
  const output = clone(current);
  let changes = 0;
  for (let i = 0; i < before.views.length; i++) {
    const a = cardGroups(before.views[i]),
      b = cardGroups(after.views[i]),
      c = cardGroups(output.views[i]);
    if (a.length !== b.length || a.length !== c.length)
      throw Error("Section layout changed. Review a full restore.");
    for (let j = 0; j < a.length; j++) {
      const old = a[j].cards,
        saved = b[j].cards,
        live = c[j].cards;
      if (sameConfig(old, saved)) continue;
      const prefix = old.findIndex((x, k) => !sameConfig(x, saved[k]));
      const start = prefix < 0 ? old.length : prefix;
      let end = 0;
      while (
        end < Math.min(old.length, saved.length) - start &&
        sameConfig(old.at(-1 - end), saved.at(-1 - end))
      )
        end++;
      const removed = old.slice(start, old.length - end),
        added = saved.slice(start, saved.length - end);
      if (
        removed.some((card) => card.type !== "custom:floating-nav-bar") ||
        added.some((card) => card.type !== "custom:floating-nav-bar")
      )
        throw Error("The recorded change is too broad for surgical undo.");
      let candidates = [];
      if (added.length)
        for (let k = 0; k <= live.length - added.length; k++) {
          if (sameConfig(live.slice(k, k + added.length), added))
            candidates.push(k);
        }
      else
        for (let k = 0; k <= live.length; k++) {
          const left = start > 0 ? saved[start - 1] : null,
            right = saved[start];
          if (
            (left ? sameConfig(live[k - 1], left) : k === 0) &&
            (right ? sameConfig(live[k], right) : k === live.length)
          )
            candidates.push(k);
        }
      if (candidates.length !== 1)
        throw Error(
          "The changed card location is ambiguous. Review a full restore.",
        );
      const [index] = candidates;
      live.splice(index, added.length, ...clone(removed));
      changes++;
    }
  }
  if (!changes) throw Error("No supported card changes found.");
  return output;
}
function recoveryStatus(record, current) {
  if (
    record.status === "accepted" ||
    record.status === "restored" ||
    record.status === "resolved"
  )
    return record.status;
  if (sameConfig(current, record.after)) return "Awaiting your verification";
  if (sameConfig(current, record.before))
    return "Original configuration present";
  return current
    ? "Review required · dashboard differs"
    : "Review required · dashboard unavailable";
}
async function configFingerprint(config) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(config)),
  );
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function changeDashboard(
  hass,
  target,
  before,
  after,
  description,
  undoId,
  details = {},
) {
  const history = await dashboardHistory(hass);
  const path = target.url_path;
  if (
    undoId &&
    !history.records.some(
      (record) => record.id === undoId && record.target.id === target.id,
    )
  )
    throw Error("The selected recovery backup is no longer available.");
  if (
    !history.targets.some((t) => t.id === target.id && t.url_path === path) ||
    !sameConfig(await history.read(path), before)
  )
    throw Error("Dashboard changed. Inspect again.");
  if (
    sameConfig(before, after) ||
    !Array.isArray(before.views) ||
    !Array.isArray(after.views)
  )
    throw Error("No valid dashboard changes.");
  const record = {
    id: newId(),
    target: { id: target.id, url_path: path, title: target.title || path },
    description,
    date: new Date().toISOString(),
    before,
    after,
    status: "pending",
    operation: details.operation || description.split(" · ")[0],
    barId: details.barId || null,
    views:
      details.views ||
      before.views.flatMap((view, index) =>
        sameConfig(view, after.views[index])
          ? []
          : [view.path ?? view.title ?? String(index)],
      ),
    version: VERSION,
    protected: false,
    beforeFingerprint: await configFingerprint(before),
    afterFingerprint: await configFingerprint(after),
    undoId: undoId || null,
  };
  history.records.unshift(record);
  await history.commit();
  const check = await dashboardHistory(hass);
  if (
    !check.targets.some((t) => t.id === target.id && t.url_path === path) ||
    !sameConfig(
      check.records.find((entry) => entry.id === record.id),
      record,
    ) ||
    (undoId && !check.records.some((entry) => entry.id === undoId)) ||
    !sameConfig(await check.read(path), before)
  )
    throw Error("Backup or dashboard changed. Target left unchanged.");
  try {
    await check.save(path, after);
  } catch (error) {
    // Reconcile uncertain requests without replacing an unrecognized live configuration.
    const current = await check.read(path).catch(() => null);
    if (!sameConfig(current, after)) {
      throw Error(
        sameConfig(current, before)
          ? "Installation failed. Original configuration is present."
          : "Installation could not be verified. Inspect the protected backup before restoring.",
      );
    }
  }
  await updateRecovery(hass, record.id, (entry) => {
    entry.verified = true;
  });
  return record.id;
}
async function updateRecovery(hass, id, update) {
  const history = await dashboardHistory(hass),
    index = history.records.findIndex((r) => r.id === id);
  if (index < 0) throw Error("Backup no longer exists.");
  update(history.records[index], history.records, index);
  await history.commit();
}
async function acceptDashboard(hass, id) {
  const history = await dashboardHistory(hass),
    record = history.records.find((r) => r.id === id);
  if (
    !record ||
    !history.targets.some(
      (t) => t.id === record.target.id && t.url_path === record.target.url_path,
    ) ||
    !sameConfig(await history.read(record.target.url_path), record.after)
  )
    throw Error("Current dashboard differs from the recorded result.");
  record.status = "accepted";
  const undone = history.records.find((r) => r.id === record.undoId);
  if (undone) undone.status = "restored";
  await history.commit();
}

function settingsStore(path) {
  if (registry.has(path)) return registry.get(path);
  let hass,
    timer,
    pending = false,
    retry = false,
    settings = null,
    subscribers = new Set(),
    error = "";
  async function refresh() {
    if (pending) {
      retry = true;
      return;
    }
    if (!hass || !subscribers.size) return;
    pending = true;
    try {
      const d = await hass.callWS(dashboardRequest(path));
      const cards = findSettingsCards(d);
      if (cards.length !== 1)
        throw Error("Expected exactly one floating-nav-settings card");
      const next = cards[0].settings ?? {};
      if (typeof next !== "object" || Array.isArray(next))
        throw Error(
          "Invalid settings. Check the saved dashboard configuration.",
        );
      if (JSON.stringify(next) !== JSON.stringify(settings) || error) {
        settings = next;
        error = "";
        subscribers.forEach((fn) => fn(settings, error));
      }
    } catch (e) {
      const msg = String(e.message || e);
      if (msg !== error) {
        error = msg;
        subscribers.forEach((fn) => fn(settings, error));
      }
    } finally {
      pending = false;
      if (retry) {
        retry = false;
        refresh();
      }
    }
  }
  const store = {
    setHass(h) {
      hass = h;
    },
    subscribe(fn) {
      subscribers.add(fn);
      fn(settings, error);
      if (!timer) timer = setInterval(refresh, 30000);
      refresh();
      return () => {
        subscribers.delete(fn);
        if (!subscribers.size) {
          clearInterval(timer);
          timer = null;
          registry.delete(path);
        }
      };
    },
    refresh,
  };
  registry.set(path, store);
  return store;
}

const watchers = new Set(),
  roots = new Map(),
  scrollPositions = new WeakMap(),
  handledEvents = new WeakSet();
let discoveryTimer = null;
function rootChain(el) {
  const found = new Set([window, document]);
  let n = el;
  while (n) {
    const root = n.getRootNode?.();
    if (root) found.add(root);
    n =
      n.assignedSlot ||
      n.parentNode ||
      (n instanceof ShadowRoot ? n.host : null);
  }
  return found;
}
function dashboardRoot(w) {
  let n = w;
  while (n) {
    if (n.localName === "hui-root" || n.localName === "hui-view") return n;
    n =
      n.assignedSlot ||
      n.parentNode ||
      (n instanceof ShadowRoot ? n.host : null);
  }
  return null;
}
function discover(w) {
  const found = rootChain(w),
    dashboard = dashboardRoot(w);
  if (dashboard) {
    const seen = new Set();
    function visit(node) {
      if (!node || seen.has(node)) return;
      seen.add(node);
      if (
        node === w ||
        node.localName === "ha-dialog" ||
        node.localName === "ha-more-info-dialog" ||
        node.getAttribute?.("role") === "dialog"
      )
        return;
      if (node.shadowRoot) {
        found.add(node.shadowRoot);
        visit(node.shadowRoot);
      }
      for (const child of node.children || []) visit(child);
    }
    visit(dashboard);
  }
  return found;
}
function syncRoots(w) {
  const next = discover(w),
    old = w._roots || new Set();
  for (const root of old) if (!next.has(root)) releaseRoot(root);
  for (const root of next)
    if (!old.has(root)) {
      const count = roots.get(root) || 0;
      if (!count)
        root.addEventListener("scroll", scrolled, {
          capture: true,
          passive: true,
        });
      roots.set(root, count + 1);
    }
  w._roots = next;
}
function releaseRoot(root) {
  const count = (roots.get(root) || 1) - 1;
  if (!count) {
    root.removeEventListener("scroll", scrolled, true);
    roots.delete(root);
  } else roots.set(root, count);
}
function scrolled(e) {
  if (handledEvents.has(e)) return;
  handledEvents.add(e);
  const path = e.composedPath?.() || [e.target];
  if (
    path.some(
      (n) =>
        n?.localName === "ha-dialog" ||
        n?.localName === "ha-more-info-dialog" ||
        n?.getAttribute?.("role") === "dialog" ||
        watchers.has(n) ||
        n?.localName === "floating-nav-settings",
    )
  )
    return;
  const target =
    (e.target === document ? document.scrollingElement : e.target) || window;
  const y = target === window ? window.scrollY : target.scrollTop;
  if (!Number.isFinite(y)) return;
  const old = scrollPositions.get(target);
  scrollPositions.set(target, y);
  const delta = scrollDelta(old ?? 0, y);
  if (!delta) return;
  for (const w of watchers) {
    if (!w.isConnected) continue;
    const dashboard = dashboardRoot(w);
    if (
      dashboard &&
      target !== window &&
      target !== document.scrollingElement &&
      !path.includes(dashboard) &&
      !w._roots?.has(target.getRootNode?.())
    )
      continue;
    w.onScroll(delta);
  }
}

function reserveSpace() {
  const groups = new Map(),
    heights = new Map();
  for (const card of watchers) {
    const o = card.opts;
    if (
      !card.isConnected ||
      !o ||
      card.editing ||
      o.position === "inline" ||
      o.visible === false ||
      o.missing ||
      o.reserveMode === "none" ||
      !card.getClientRects().length
    )
      continue;
    const dashboard = dashboardRoot(card) || document;
    if (!groups.has(dashboard)) groups.set(dashboard, {});
    const edges = groups.get(dashboard);
    const size =
      o.reserveMode === "manual"
        ? o.reserve
        : card.bar.offsetHeight +
          (parseFloat(getComputedStyle(card.bar)[o.position]) || 0);
    const owner = (edges[o.position] ??= card);
    heights.set(owner, Math.max(heights.get(owner) || 0, Math.ceil(size)));
  }
  for (const card of watchers)
    card.style.minHeight = (heights.get(card) || 0) + "px";
}
function register(w) {
  if (watchers.has(w)) return;
  watchers.add(w);
  syncRoots(w);
  if (!discoveryTimer)
    discoveryTimer = setInterval(() => {
      for (const bar of watchers) if (bar.isConnected) syncRoots(bar);
    }, 1000);
}
function unregister(w) {
  watchers.delete(w);

  reserveSpace();
  for (const root of w._roots || []) releaseRoot(root);
  w._roots = null;
  if (!watchers.size && discoveryTimer !== null) {
    clearInterval(discoveryTimer);
    discoveryTimer = null;
  }
}
function conditionMet(c, states) {
  const value = states[c.entity]?.state;
  return (
    !!value && !["unknown", "unavailable"].includes(value) && value === c.state
  );
}
function isDark(hass, mode = "auto") {
  return mode === "auto"
    ? (hass?.themes?.darkMode ??
        matchMedia("(prefers-color-scheme:dark)").matches)
    : mode === "dark";
}
function buttonState(b, states) {
  const value = states[b.entity]?.state;
  if (
    (b.entity || b.entityRegistryId) &&
    (!value || ["unknown", "unavailable"].includes(value))
  )
    return "unavailable";
  return value === (b.activeState || "on") ? "active" : "inactive";
}
function styleBar(b, o, dark, fixed, hidden) {
  const side = fixed ? "var(--ha-sidebar-width, 0px)" : "0px",
    margin = o.edgeMargin + "px";
  const available = "calc(100% - " + side + " - " + 2 * o.edgeMargin + "px)";
  const base = { left: "0%", right: "-100%", center: "-50%" }[o.align];
  const left = {
    left: side + " + " + margin,
    right: "100% - " + margin,
    center: "50% + " + side + " / 2",
  }[o.align];
  const slide = hidden
    ? (o.slideDirection === "up" ||
      (o.slideDirection !== "down" && o.position === "top")
        ? -1
        : 1) * o.slidePx
    : 0;
  // Absolute anchors contribute no intrinsic width. Reserve one touch slot per button.
  const manualWidth =
    o.items.reduce(
      (sum, item) =>
        sum +
        Math.max(
          32,
          (item.buttonHeight ?? o.buttonHeight) *
            Math.min(8, Math.max(0.2, Number(item.buttonWeight) || 1)),
        ) +
        buttonPlacement(item).before +
        buttonPlacement(item).after,
      0,
    ) +
    Math.max(0, o.items.length - 1) * o.gap +
    2 * o.padding +
    o.borderLeft +
    o.borderRight;
  const timing =
    (hidden ? o.hideMs : o.showMs) +
    "ms " +
    ((hidden ? o.hideEasing : o.showEasing) || o.easing);
  const blur = "blur(" + o.blur + "px)";
  Object.assign(b.style, {
    boxSizing: "border-box",
    position: fixed ? "fixed" : "relative",
    left: "calc(" + left + " + " + o.xOffset + "px)",
    margin: "0",
    width:
      o.widthMode === "full"
        ? available
        : o.widthMode === "content"
          ? o.distribution === "manual"
            ? manualWidth + "px"
            : "max-content"
          : o.width + "px",
    maxWidth:
      o.widthMode === "content"
        ? "min(" + available + ", " + o.width + "px)"
        : available,
    height: o.height ? o.height + "px" : "auto",
    top: fixed && o.position === "top" ? o.offset + "px" : "",
    bottom:
      fixed && o.position === "bottom"
        ? "calc(" + o.offset + "px + env(safe-area-inset-bottom,0px))"
        : "",
    transform: "translate(" + base + ", " + slide + "px)",
    opacity: String(hidden ? o.hiddenOpacity : o.opacity),
    transition: "opacity " + timing + ", transform " + timing,
    borderStyle: "solid",
    borderWidth: edges.map((k) => o[k] + "px").join(" "),
    borderRadius: corners.map((k) => o[k] + "px").join(" "),
    borderColor: dark ? o.darkBorderColor : o.borderColor,
    padding: o.padding + "px",
    background: hexRGBA(
      dark ? o.darkBackground : o.background,
      dark ? o.darkBackgroundOpacity : o.backgroundOpacity,
    ),
    backdropFilter: blur,
    webkitBackdropFilter: blur,
    pointerEvents: hidden ? "none" : "auto",
  });
  b.style.setProperty("--base-transform", "translateX(" + base + ")");
  b.inert = hidden;
  b.setAttribute("aria-hidden", String(hidden));
}
function layoutStyle(o) {
  return `
 @keyframes fnb-spin{to{transform:rotate(360deg)}}
 ha-card, .card-content, .bubble-container, .bubble-sub-button-bottom-container,.bubble-sub-button-alignment-lane,.bubble-sub-button-group {
 display:flex!important;align-items:center!important;box-sizing:border-box!important;width:100%!important;height:${o.height ? "100%" : "auto"}!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:visible!important;position:relative!important;inset:auto!important;background:transparent!important;border:none!important;box-shadow:none!important}
 .bubble-sub-button-group,.preview {display:flex;align-items:center;justify-content:${o.distribution === "manual" ? "start" : o.distribution}!important;gap:${o.gap}px!important;min-height:${o.height ? 0 : o.buttonHeight}px!important}
 .bubble-sub-button-container{display:none!important}
 @media(prefers-reduced-motion:reduce){.bubble-sub-button ha-icon,.preview-item ha-icon{animation:none!important}}
 `;
}
function buttonStyle(b, o, dark, state, sel, states = {}) {
  const clamp = (n, min, max, def) =>
    Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def;
  const theme = (k) =>
    dark ? (b["dark" + k[0].toUpperCase() + k.slice(1)] ?? b[k]) : b[k];
  const icon =
    b.doorEntity && states[b.doorEntity]?.state === "on"
      ? "#d58d00"
      : normalizeColor(
          theme(state + "Color"),
          normalizeColor(theme("iconColor"), dark ? "#eceff1" : "#283441"),
        );
  const bg =
    o.transparentButtons === true
      ? "transparent"
      : (b.show_background ?? o.buttonBackground)
        ? hexRGBA(
            normalizeColor(theme("buttonColor"), dark ? "#ffffff" : "#607d8b"),
            clamp(theme("buttonOpacity"), 0, 1, 0.16),
          )
        : "transparent";
  const weight = clamp(b.buttonWeight, 0.2, 8, 1),
    size = clamp(b.iconSize, 12, 64, o.iconSize),
    height = clamp(b.buttonHeight, 28, 100, o.buttonHeight);
  const manual =
    o.distribution === "manual" && typeof b.anchorPercent === "number";
  const flex =
    manual ||
    o.widthMode === "content" ||
    (!Number.isFinite(b.buttonWeight) &&
      !o.items.some((x) => Number.isFinite(x.buttonWeight)))
      ? "0 1 auto"
      : weight + " 1 0px";
  return `${sel}{${placementCSS(b, manual)}--fnb-half-button:${Math.max(32, height * weight) / 2}px;box-sizing:border-box!important;display:flex;align-items:center;justify-content:center;
 width:${manual ? Math.max(32, height * weight) + "px" : o.buttonWidth > 0 ? clamp(o.buttonWidth, 28, 180, 40) + "px" : "auto"}!important;min-width:${manual ? 32 : Math.min(36, height)}px!important;max-width:none!important;flex:${flex}!important;height:${height}px!important;min-height:0!important;
 padding:0 ${clamp(b.buttonPadding, 0, 30, o.buttonPadding)}px!important;
 background:${bg}!important;color:${icon}!important;opacity:${state === "unavailable" ? 0.5 : 1}!important;
 border:${clamp(b.outlineWidth, 0, 12, 0)}px solid ${normalizeColor(theme("outlineColor"), icon)}!important;border-radius:${clamp(b.buttonRadius, 0, 100, 50)}px!important}
 ${sel} ha-icon{display:inline-flex!important;color:${icon}!important;--mdc-icon-size:${size}px!important;width:${size}px!important;height:${size}px!important;${state === "active" && b.spinWhenActive ? "animation:fnb-spin 3s linear infinite;" : ""}}`;
}

class FloatingNavBar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._settings = null;
    this._signature = "";
    this._hidden = false;
    this.visibilityController = new VisibilityController((v) => {
      this._hidden = v;
      this.paint();
    });
    this.shadowRoot.innerHTML =
      '<style>:host{display:block;min-width:0} .bar{box-sizing:border-box;display:block;min-width:0;pointer-events:auto;isolation:isolate;overflow:visible} .bar.fixed{position:fixed;left:50%;width:calc(100% - 12px);z-index:10} .bar.inline{position:relative;width:100%;margin-inline:auto} .bar[inert]{pointer-events:none} .message{font-size:12px;color:var(--secondary-text-color);padding:4px} @media(prefers-reduced-motion:reduce){.bar{transition:none!important;transform:var(--base-transform)!important}}</style><div class="bar"><div class="message">Loading navigation…</div></div>';
    this.bar = this.shadowRoot.querySelector(".bar");
  }
  setConfig(c) {
    this.config = { ...c };
    this._signature = "";
    this._settings = null;
    if (this.isConnected) this.bind();
    this.update();
  }
  set hass(h) {
    this._hass = h;
    this.store?.setHass(h);
    if (this.isConnected && !this.unsubscribe) this.bind();
    this.update();
  }
  getCardSize() {
    return 1;
  }
  getGridOptions() {
    return { columns: 12, rows: "auto", min_columns: 3, min_rows: 1 };
  }
  connectedCallback() {
    this.bind();
    register(this);

    this._measurement = new ResizeObserver(reserveSpace);
    this._measurement.observe(this.bar);
    this._resize = () => this.update();
    window.addEventListener("resize", this._resize, { passive: true });
    this.update();
  }
  disconnectedCallback() {
    this._measurement?.disconnect();
    window.removeEventListener("resize", this._resize);
    unregister(this);
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.visibilityController.dispose();
    this._hidden = false;
    this._run = (this._run || 0) + 1;
    this._serial = (this._serial || 0) + 1;
  }
  bind() {
    if (!this.config || !this._hass) return;
    this.unsubscribe?.();
    this.store = settingsStore(
      String(this.config.settings_dashboard || "floating-nav-settings")
        .split("/")
        .filter(Boolean)[0],
    );
    this.store.setHass(this._hass);
    this.unsubscribe = this.store.subscribe((s, e) => {
      this._settings = s;
      this._error = e;
      this.update();
    });
  }
  get editing() {
    return this.config?.preview === true || this._editMode === true;
  }
  set editMode(v) {
    this._editMode = v;
    this.visibilityController.reset();
    this.update();
  }
  onScroll(delta) {
    if (!this.isConnected || this.bar.matches(":focus-within")) return;
    this.visibilityController.scroll(delta);
  }
  setHidden(v) {
    this.visibilityController.show(v);
  }
  paint() {
    const o = this.opts;
    if (!o) return;
    const visible = o.visible !== false && !o.missing;
    this.style.display = visible || this.editing ? "block" : "none";
    const fixed = o.position !== "inline" && !this.editing,
      hidden = this._hidden && fixed && scrollMode(o) !== "always";
    const b = this.bar;
    b.className = "bar " + (fixed ? "fixed" : "inline");
    styleBar(b, o, isDark(this._hass), fixed, hidden);

    reserveSpace();
  }
  async update() {
    if (!this.config || !this._hass || !this.isConnected) return;
    const id = this.config.bar_id ?? this.config.profile ?? "top";
    const problem =
      this._error ||
      (!this._settings
        ? "Loading saved settings…"
        : !Object.hasOwn(migrateSettings(this._settings, false).bars, id) ||
            !String(id)
          ? "Bar not found. Save the bar and copy its YAML again."
          : "");
    if (problem) {
      this._run = (this._run || 0) + 1;
      this._serial = (this._serial || 0) + 1;
      this.opts = null;

      reserveSpace();
      this.visibilityController.reset();
      this.child = null;
      this._signature = "";
      this.style.display = "block";
      this.style.minHeight = "";
      this.bar.className = "message";
      this.bar.style.cssText = "";
      this.bar.inert = false;
      this.bar.removeAttribute("aria-hidden");
      this.bar.textContent =
        "Navigation · " +
        id +
        " (" +
        (this.config.settings_dashboard || "floating-nav-settings") +
        ") — " +
        problem;
      return;
    }
    this.opts = resolve(
      this._settings,
      { ...this.config, bar_id: String(id) },
      window.innerWidth,
    );
    this.visibilityController.configure(this.opts, this.editing);
    this.paint();
    const o = this.opts,
      states = this._hass.states || {};
    const run = (this._run = (this._run || 0) + 1);
    const needsRegistry = o.items.some(
      (b) =>
        b.entityRegistryId || b.doorRegistryId || b.visibleWhen?.registryId,
    );
    const gestures = ["tap_action", "hold_action", "double_tap_action"];
    const dashboards = o.items.some((b) =>
      gestures.some((k) => b[k]?.dashboardId),
    )
      ? await listDashboards(this._hass)
      : [];
    const entries = needsRegistry ? await registryEntries(this._hass) : [];
    if (run !== this._run || !this.isConnected) return;
    const items = o.items
      .map((b) => bindIdentity(b, entries))
      .filter((b) => !b.visibleWhen || conditionMet(b.visibleWhen, states));
    const sub = items.map((x, i) => {
      const button = safeButton(x, states, o, i, this._hass?.services);
      for (const k of gestures)
        button[k] = followDashboard(button[k], dashboards);
      return button;
    });
    // Keep CSS templates free of unsafe entity dereferences and user-supplied code.
    const dark = isDark(this._hass);
    const rules = items
      .map((b, i) =>
        buttonStyle(
          b,
          o,
          dark,
          buttonState(b, states),
          ".bubble-sub-button.fnb-item-" + i,
          states,
        ),
      )
      .join("\n");
    if (!sub.length) {
      this.child = null;
      this._signature = "";
      const msg = document.createElement("div");
      msg.className = "message";
      msg.textContent = o.missing
        ? "Navigation bar not found"
        : "No visible buttons";
      this.bar.replaceChildren(msg);
      return;
    }
    const bubble = {
      type: "custom:bubble-card",
      card_type: "sub-buttons",
      hide_main_background: true,
      footer_mode: false,
      card_layout: "normal",
      sub_button: {
        main: [],
        bottom: [{ group: sub, buttons_layout: "inline" }],
      },
      styles: layoutStyle(o) + rules,
    };
    const sig = JSON.stringify(bubble);
    if (sig === this._signature && this.child) {
      this.child.hass = this._hass;
      this.title = "Floating Nav Bar " + VERSION;
      return;
    }
    const serial = (this._serial = (this._serial || 0) + 1);
    try {
      const helpers = await window.loadCardHelpers();
      if (serial !== this._serial || run !== this._run || !this.isConnected)
        return;
      // Rebuild changed groups. Bubble can retain obsolete action targets after setConfig.
      this.child = helpers.createCardElement(bubble);
      this.bar.replaceChildren(this.child);
      this.child.hass = this._hass;
      this._signature = sig;
      this.title = "Floating Nav Bar " + VERSION;
    } catch (e) {
      if (serial !== this._serial) return;
      this._signature = "";
      this.child = null;
      const msg = document.createElement("div");
      msg.className = "message";
      msg.textContent = "Floating Nav Bar: " + (e.message || e);
      this.bar.replaceChildren(msg);
    }
  }
  static getStubConfig() {
    return { profile: "top" };
  }
}
const speedPatterns = [
  ["linear", "Constant speed"],
  ["ease-in", "Slow start, fast finish"],
  ["ease-out", "Fast start, slow finish"],
  ["ease-in-out", "Slow start and finish"],
  ["ease", "Smooth, natural motion"],
];
const FIELD_GROUPS = {
  appearance: [
    ["width", "Max width (px)"],
    ["opacity", "Visible opacity (0–1)"],
    ["hiddenOpacity", "Hidden opacity (0–1)"],
    ["backgroundOpacity", "Background opacity (0–1)"],
    ["background", "Light background"],
    ["darkBackground", "Dark background"],
    ["borderColor", "Border color"],
    ["radius", "Corner radius (px)"],
    ["padding", "Padding (px)"],
    ["gap", "Button gap (px)"],
    ["iconSize", "Icon size (px)"],
    ["buttonHeight", "Button height (px)"],
    ["showLabels", "Show labels"],
    ["buttonBackground", "Button backgrounds"],
    ["align", "Horizontal alignment"],
    ["xOffset", "Horizontal offset (px)"],
  ],
  motion: [
    ["scrollMode", "Scroll visibility behavior"],
    ["hideMs", "Hide duration (ms)"],
    ["showMs", "Return duration (ms)"],
    ["idleMs", "Idle delay (ms)"],
    ["slidePx", "Slide distance (px)"],
    ["hideEasing", "Hide speed pattern"],
    ["showEasing", "Return speed pattern"],
    ["slideDirection", "Slide direction"],
  ],
};

const buttonFields = [
  ["iconSize", "Icon size (px)", 23],
  ["show_background", "Button background", false],
  ["buttonHeight", "Button height (px)", 40],
  ["buttonPadding", "Button padding (px)", 0],
  ["buttonRadius", "Button radius (px)", 50],
  ["outlineWidth", "Outline width (px)", 0],
  ...["", "dark"].flatMap((prefix) =>
    [
      ["iconColor", "Icon color", "#607d8b"],
      ["inactiveColor", "Inactive color", "#607d8b"],
      ["activeColor", "Active color", "#039be5"],
      ["unavailableColor", "Unavailable color", "#999999"],
      ["buttonColor", "Button color", "#607d8b"],
      ["buttonOpacity", "Button opacity", 0.16],
      ["outlineColor", "Outline color", "#607d8b"],
    ].map(([k, l, v]) => [
      prefix ? "dark" + k[0].toUpperCase() + k.slice(1) : k,
      (prefix ? "Dark " : "") + l,
      v,
    ]),
  ),
];

const screens = ["mobile", "tablet", "desktop"];
const functional = [
  "distribution",
  "buttons",
  "placements",
  "exceptions",
  "buttonOverrides",
];
const motionKeys = [
  "opacity",
  "hiddenOpacity",
  "scrollThreshold",
  "thresholdMode",
  "easing",
  "hideOnScroll",
  ...FIELD_GROUPS.motion.map(([k]) => k),
];
const darkKey = (k) => "dark" + k[0].toUpperCase() + k.slice(1);
const themeKeys = [
  "background",
  "backgroundOpacity",
  "borderColor",
  "iconColor",
  "inactiveColor",
  "activeColor",
  "unavailableColor",
  "buttonColor",
  "buttonOpacity",
  "outlineColor",
];
const visualKeys = [
  ...new Set(
    [
      ...FIELD_GROUPS.appearance.map(([k]) => k),
      ...edges,
      ...corners,
      "widthMode",
      "buttonWidth",
      "transparentButtons",
      "height",
      "edgeMargin",
      "buttonPadding",
      "darkBorderColor",
      "darkBackgroundOpacity",
      "borderWidth",
      "blur",
      "visible",
      "position",
      "offset",
      "reserve",
      "reserveMode",
      ...buttonFields.map(([k]) => k),
    ].filter((k) => !motionKeys.includes(k) && k !== "show_background"),
  ),
];
function replaceKeys(target, source, keys) {
  for (const k of keys) {
    if (Object.hasOwn(source, k)) target[k] = clone(source[k]);
    else delete target[k];
  }
}
function scopeValues(d, b, screen) {
  return blend(
    {
      position: "bottom",
      offset: 0,
      visible: true,
      reserveMode: "auto",
      reserve: 52,
      widthMode: "fixed",
      height: 0,
      edgeMargin: 6,
      buttonPadding: 0,
      borderWidth: 1,
      blur: 0,
      scrollThreshold: 0,
      slideDirection: "auto",
      distribution: "space-evenly",
    },
    DEFAULTS.appearance,
    DEFAULTS.motion,
    d.appearance,
    d.motion,
    d.screenDefaults?.[screen],
    b,
    b?.screens?.[screen],
  );
}
function configureCopy(d, b) {
  const result = { screens: {} };
  replaceKeys(result, b, functional);
  result.distribution ??= scopeValues(d, b).distribution;
  for (const screen of screens) {
    const dest = (result.screens[screen] = {});
    replaceKeys(dest, b.screens?.[screen] || {}, functional);
    const value = scopeValues(d, b, screen).distribution;
    if (value !== result.distribution) dest.distribution = value;
  }
  return copyBar(result);
}
function promote(d, b, category, screen) {
  if (category === "configure") {
    d.configure = configureCopy(d, b);
    return;
  }
  const keys = category === "motion" ? motionKeys : visualKeys;
  const values = [undefined, ...screens].map((s) => {
    const values = scopeValues(d, b, s);
    // Keep uniform borders and radii editable after promotion.
    const raw = Object.assign(
      {},
      d.appearance,
      d.screenDefaults[s],
      b,
      b.screens?.[s],
    );
    for (const key of [...edges, ...corners])
      if (!Object.hasOwn(raw, key)) delete values[key];
    return values;
  });
  if (!screen) replaceKeys(d[category], values[0], keys);
  screens.forEach((s, i) => {
    if (screen && s !== screen) return;
    const next = (d.screenDefaults[s] ??= {});
    const source = values[i + 1];
    const previousKeys = new Set(Object.keys(next));
    // Preserve responsive distinctions without freezing identical inherited values.
    replaceKeys(next, source, keys);
    if (!screen)
      for (const k of keys)
        if (
          !previousKeys.has(k) &&
          next[k] === values[0][k] &&
          !Object.hasOwn(b.screens?.[s] || {}, k)
        )
          delete next[k];
  });
}
const presetCategories = ["configure", "appearance", "motion"];
const presetKeys = {
  configure: functional,
  appearance: visualKeys,
  motion: motionKeys,
};

function builtInPresets(category) {
  if (category === "configure") {
    return ["top", "bottom"].map((key) => {
      const profile = originalStarter().profiles[key];
      const buttons = profile.buttons.filter((button) =>
        Object.hasOwn(DEFAULTS.buttons, button),
      );
      return {
        id: "original-layout-" + key,
        name:
          key === "top" ? "Original Top Starter" : "Original Bottom Starter",
        base: { buttons, distribution: "space-evenly" },
      };
    });
  }
  if (category === "motion")
    return [
      {
        id: "original-mobile-motion",
        name: "Original Mobile Motion",
        base: originalDesign("motion"),
      },
      {
        id: "original-stationary",
        name: "Original Desktop / Tablet Stationary",
        base: { ...originalDesign("motion"), scrollMode: "always" },
      },
    ];
  return ["mobile", "desktop"].flatMap((screen) =>
    ["top", "bottom"].map((key) => ({
      id: "original-" + screen + "-" + key,
      name:
        "Original " +
        (screen === "mobile" ? "Mobile" : "Desktop / Tablet") +
        " " +
        (key === "top" ? "Top" : "Bottom"),
      base: { ...originalDesign(key, screen), transparentButtons: true },
      preserveVisibility: true,
    })),
  );
}
function panelValues(layer, category) {
  return Object.fromEntries(
    presetKeys[category]
      .filter((key) => Object.hasOwn(layer || {}, key))
      .map((key) => [key, clone(layer[key])]),
  );
}
function capturePreset(draft, bar, category, screen) {
  const target = bar || draft[category];
  const responsive =
    bar || category === "configure" ? target.screens : draft.screenDefaults;
  if (screen) {
    const effective =
      category === "configure"
        ? blend(target, responsive?.[screen])
        : scopeValues(draft, bar, screen);
    if (category === "configure") {
      const scoped = responsive?.[screen];
      effective.exceptions = Object.fromEntries(
        (effective.placements || []).map(({ id }) => [
          id,
          { ...target.exceptions?.[id], ...scoped?.exceptions?.[id] },
        ]),
      );
    }
    return { base: panelValues(effective, category) };
  }
  return {
    base: panelValues(target, category),
    screens: Object.fromEntries(
      screens.map((size) => [size, panelValues(responsive?.[size], category)]),
    ),
  };
}
function missingPresetButtons(draft, preset, screen) {
  const layers = screen
    ? [preset.screens?.[screen]?.buttons ? preset.screens[screen] : preset.base]
    : [preset.base, ...screens.map((size) => preset.screens?.[size])];
  const buttons = catalog(draft);
  return [
    ...new Set(
      layers.flatMap((layer) =>
        Array.isArray(layer?.buttons) ? layer.buttons : [],
      ),
    ),
  ]
    .filter((key) => typeof key !== "string" || !Object.hasOwn(buttons, key))
    .map(String);
}
function applyPanelPreset(draft, barId, category, preset, screen) {
  const bar = barId == null ? null : draft.bars[barId];
  if (barId != null && !bar) throw Error("Choose an available navigation bar.");
  const keys =
    category === "appearance" && preset.preserveVisibility === true
      ? visualKeys.filter((key) => key !== "visible")
      : presetKeys[category];
  if (!keys) throw Error("Unknown preset category.");
  const target = bar || draft[category];
  if (category === "configure") {
    const missing = missingPresetButtons(draft, preset, screen);
    if (missing.length)
      throw Error("Unavailable buttons: " + missing.join(", "));
  }
  const responsive =
    bar || category === "configure"
      ? (target.screens ??= {})
      : draft.screenDefaults;
  const placementIds = new Map();
  const replace = (local, values) => {
    const data = panelValues(values, category);
    if (category === "configure" && Array.isArray(data.buttons)) {
      const available = [...(local.placements || target.placements || [])];
      const old = data.placements || [];
      const exceptions = data.exceptions || {};
      data.exceptions = {};
      data.placements = data.buttons.map((key, index) => {
        const previous = old[index]?.key === key ? old[index].id : null;
        const match = available.findIndex((place) => place.key === key);
        const existing = match < 0 ? null : available.splice(match, 1)[0];
        const id = placementIds.get(previous) || existing?.id || newId();
        if (previous) placementIds.set(previous, id);
        if (previous && Object.hasOwn(exceptions, previous))
          data.exceptions[id] = exceptions[previous];
        return { id, key };
      });
    } else if (category === "configure" && data.exceptions) {
      data.exceptions = Object.fromEntries(
        Object.entries(data.exceptions)
          .filter(([id]) => placementIds.has(id))
          .map(([id, value]) => [placementIds.get(id), value]),
      );
    }
    replaceKeys(local, data, keys);
  };
  if (screen) {
    let values = blend(preset.base, preset.screens?.[screen]);
    if (category === "configure" && preset.screens?.[screen]?.exceptions) {
      const combined = { ...preset.base.exceptions };
      for (const [id, value] of Object.entries(
        preset.screens[screen].exceptions,
      ))
        Object.defineProperty(combined, id, {
          value: { ...combined[id], ...value },
          enumerable: true,
          configurable: true,
        });
      values = { ...values, exceptions: combined };
    }
    replace((responsive[screen] ??= {}), values);
  } else {
    replace(target, preset.base);
    for (const size of screens)
      replace((responsive[size] ??= {}), preset.screens?.[size] || {});
  }
}
const help = [
  [
    /Select preset/,
    "Choose a reusable design separately from the bar you are editing. Preview is temporary. Apply updates the draft after confirmation.",
  ],
  [
    /Keep all buttons transparent/,
    "Leave every button unboxed in both themes, including highlighted buttons. Turn this off to use the button and placement background settings.",
  ],
  [
    /Button distribution/,
    "Arrange buttons across the available bar width. Choose Manual percentage placement to enter exact horizontal positions in Button spacing.",
  ],
  [
    /Reserve dashboard space/,
    "Reserve content space next to a floating bar in its visible screen categories. Automatic uses the visible bar height. Inline bars already occupy space.",
  ],
  [
    /Icon size/,
    "Size of the button icon in pixels. The button itself can be sized separately.",
  ],
  [
    /speed pattern/i,
    "Changes acceleration within the transition. Duration sets how long the transition takes.",
  ],
  [
    /Manual horizontal position/,
    "Percent of the usable horizontal travel. 0% is the left edge, 50% the center and 100% the right edge. Check the preview for overlapping buttons.",
  ],
  [
    /What triggers the fade/,
    "Choose whether small movements in one direction add up to the threshold or one movement must cross it on its own.",
  ],
  [
    /Collection design/,
    "Preview changes only the sample. Apply or restore replaces the selected category in your draft. Save changes to update installed bars.",
  ],
  [
    /Highlight button when/,
    "Choose the entity state that activates the highlight and optional rotation. This does not hide the button or perform an action.",
  ],
  [
    /Source screen/,
    "Copy the selected category’s exceptions to the current screen. The copy can then be edited independently.",
  ],
  [
    /Preview position/,
    "Simulation only. Try the opposite edge without changing Appearance. Inline bars stay visible.",
  ],
  [
    /Button backgrounds/,
    "Show the fill behind each icon. A button or placement can override it. Set color and opacity under each theme.",
  ],

  [
    /Reserve dashboard space|Manual reservation/,
    "Automatic measures the floating bar and its edge offset. Manual keeps a fixed number of pixels. None allows overlap. Inline and disabled bars need no extra room. Scrolling keeps the space stable.",
  ],
  [
    /Select a bar/,
    "Global Defaults sets the starting layout for new bars. Appearance and motion stay linked until edited. Select a saved bar to edit its exceptions.",
  ],
  [
    /Settings for screen/,
    "All screens sets the base. Individual screens inherit until edited. Application Settings defines the viewport widths in CSS pixels.",
  ],
  [
    /Horizontal alignment/,
    "Align a fixed or content-width bar within the available area. Full width uses the entire row.",
  ],
  [
    /Search buttons|Add shared/,
    "Each placement links to a Button Library definition. Repeated placements can have independent actions, visibility and styling.",
  ],
  [
    /Vertical offset/,
    "Distance in pixels from the top or bottom edge of a floating bar. Increase the top offset to clear the dashboard header.",
  ],
  [
    /^Visible$/,
    "Show this bar in the selected scope. For example, disable it on mobile while retaining desktop navigation.",
  ],
  [
    /Manual horizontal/,
    "In manual distribution, place the button center at this percentage of the inner row. 50 centers it. Leave room at both ends for touch targets.",
  ],
  [
    /blur/i,
    "Softens dashboard content behind the bar by this many pixels. Try 12 with a translucent background. Opaque fills conceal blur.",
  ],
  [
    /sensitivity/i,
    "How far to scroll in one direction before hiding the bar. Increase the pixel threshold to ignore small movements.",
  ],
  [
    /visibility condition|Required state|Condition entity|Show this button/i,
    "Only displays the shortcut while the monitored entity matches this state. Missing or unavailable entities hide it. This never triggers a device action.",
  ],
  [
    /scroll visibility/i,
    "Hide while scrolling returns after inactivity. Direction mode waits for upward scrolling. Inline bars remain visible.",
  ],
  [
    /duration|delay/i,
    "Milliseconds. 500 is half a second. Delay precedes the return transition, while duration controls the transition itself.",
  ],
  [
    /slide|easing/i,
    "Choose the travel distance in pixels, direction or speed curve for hiding. Automatic moves toward the nearest configured edge.",
  ],
  [
    /opacity/i,
    "0 is transparent and 1 is opaque. Use background opacity to keep icons legible, or visible and hidden opacity to fade the whole bar.",
  ],
  [
    /color|light background|dark background/i,
    "Choose a theme color or enter six-digit hex. Check contrast in both preview themes. State colors take precedence over the base icon.",
  ],
  [
    /width mode|max width/i,
    "Full spans the available space, fixed uses the pixel width up to available space, and content shrinks to fit its buttons up to the maximum.",
  ],
  [
    /distribution|relative/i,
    "Distribute spare width between buttons or set manual anchors. A relative weight of 2 gets twice the flexible space of 1 in automatic layout.",
  ],
  [
    /border|outline|radius/i,
    "Set thickness or curvature in pixels. Zero removes an edge or makes a square corner. Independent values override the uniform value.",
  ],
  [
    /padding|margin|gap|space/i,
    "Pixels of breathing room. Padding is inside, margin is outside and gap separates adjacent buttons. Reduce these for narrow screens.",
  ],
  [
    /adjustment|offset/i,
    "Moves the control in pixels without moving its neighbors. Positive values move right or down. Check for overlap.",
  ],
  [
    /height|size/i,
    "Size in pixels. Use zero for automatic bar height. Allow enough space for icons, labels, borders and padding.",
  ],
  [
    /action|Tap|Hold|URL|destination|path/i,
    "Choose what happens for this gesture. Navigate opens an internal path, URL opens a link, and toggle operates the bound entity. None disables it.",
  ],
  [
    /entity|active state|spin/i,
    "The registry association follows renames. The active state selects the highlight and optional rotation. For a switch try on.",
  ],
  [
    /theme|preview/i,
    "Only changes the local simulation. Follow uses Home Assistant’s current theme. Preview buttons cannot operate devices.",
  ],
  [
    /maximum/i,
    "Viewport breakpoint in CSS pixels. Widths above the tablet maximum use desktop rules.",
  ],
  [
    /position/i,
    "Top and bottom float over dashboard content. Inline follows the card in the layout and never hides on scroll.",
  ],
  [
    /icon/i,
    "Search by name or browse the installed icon collections. Choose a recognizable symbol when hiding the label.",
  ],
  [
    /name|label/i,
    "Use a short descriptive title. Renaming keeps the saved identifier and existing references.",
  ],
  [
    /JSON|backup|file/i,
    "Review the configuration before applying it. Merge adds missing IDs. Restore replaces settings. Keep backups private.",
  ],
  [
    /button|order/i,
    "Choose a shared shortcut from the Button Library. Changes to shared shortcuts affect every bar using them.",
  ],
  [
    /screen/i,
    "Choose which viewport rules to edit. A screen override takes precedence over the shared value at the same level.",
  ],
];
function information(title) {
  return (
    help.find(([re]) => re.test(title))?.[1] ||
    "Choose the design you want to edit. Changes remain in the draft until you save and verify them."
  );
}
const dashboardLists = new WeakMap();
async function listDashboards(hass) {
  const key = hass.connection || hass,
    old = dashboardLists.get(key);
  if (old && Date.now() - old.time < 30000) return old.promise;
  const promise = hass
    .callWS({ type: "lovelace/dashboards/list" })
    .then((list) => list.filter((d) => !d.require_admin || hass.user?.is_admin))
    .catch(() => []);
  dashboardLists.set(key, { time: Date.now(), promise });
  return promise;
}
async function destinations(hass) {
  const routes = new Map();
  const dashboards = [...(await listDashboards(hass))];
  const add = (path, title, group, id, icon) =>
    routes.set(path, { path, title, group, id, icon });
  for (const [key, p] of Object.entries(hass.panels || {})) {
    if (p.require_admin && !hass.user?.is_admin) continue;
    const path = p.url_path || key;
    add(
      "/" + path,
      p.title || hass.localize?.("panel." + key) || key,
      "Panels",
      null,
      p.icon,
    );
    if (
      p.component_name === "lovelace" &&
      !dashboards.some((d) => d.url_path === path)
    )
      dashboards.push({ ...p, url_path: path });
  }
  await Promise.all(
    dashboards.map(async (d) => {
      const path = "/" + d.url_path,
        title = d.title || d.url_path;
      try {
        const config = await hass.callWS(dashboardRequest(d.url_path));
        if (!Array.isArray(config.views)) return;
        add(path, title, "Dashboards", d.id, d.icon);
        config.views.forEach((v, i) => {
          if (
            v.visible === false ||
            (Array.isArray(v.visible) &&
              !v.visible.some((item) => item.user === hass.user?.id))
          )
            return;
          add(
            path + "/" + (v.path ?? i),
            title + " / " + (v.title || v.path || i),
            "Views",
            d.id,
            v.icon,
          );
        });
      } catch {
        /* Unreadable dashboards do not contribute views. */
      }
    }),
  );
  return [...routes.values()].sort((a, b) =>
    (a.group + a.title).localeCompare(b.group + b.title),
  );
}
function followDashboard(action, list) {
  if (!action?.dashboardId || action.action !== "navigate") return action;
  const d = list.find((item) => item.id === action.dashboardId);
  if (!d) return { action: "none" };
  return {
    ...action,
    navigation_path: action.navigation_path.replace(
      /^\/[^/]+/,
      "/" + d.url_path,
    ),
  };
}

function iconButton(button, icon) {
  button.classList.add("icon-action");
  button.title = button.textContent;
  button.setAttribute("aria-label", button.title);
  const symbol = document.createElement("ha-icon");
  symbol.icon = icon;
  symbol.setAttribute("aria-hidden", "true");
  button.replaceChildren(symbol);
}
function themeHex(el, name) {
  if (typeof name !== "string") return;
  const variable =
    /^[a-z-]+$/i.test(name) &&
    getComputedStyle(el)
      .getPropertyValue("--" + name + "-color")
      .trim();
  const color = variable || name;
  if (
    !CSS.supports("color", color) ||
    /^(currentcolor|var|inherit)/i.test(color)
  )
    return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  return normalizeColor([...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3));
}
function closePopup(menu) {
  if (menu.hidePopover && menu.matches(":popover-open")) menu.hidePopover();
  menu.hidden = true;
  menu.cleanup?.();
}
function openPopup(anchor, menu) {
  if (!menu.hidden) return;
  menu.hidden = false;
  if (menu.showPopover) menu.showPopover();
  const rect = anchor.getBoundingClientRect(),
    width = Math.min(innerWidth - 20, Math.max(245, rect.width));
  const up =
    innerHeight - rect.bottom < 220 && rect.top > innerHeight - rect.bottom;
  Object.assign(menu.style, {
    width: width + "px",
    left: Math.max(10, Math.min(rect.left, innerWidth - width - 10)) + "px",
    top: up ? "auto" : rect.bottom + 4 + "px",
    bottom: up ? innerHeight - rect.top + 4 + "px" : "auto",
    maxHeight:
      Math.max(
        60,
        Math.min(
          320,
          innerHeight * 0.45,
          (up ? rect.top : innerHeight - rect.bottom) - 16,
        ),
      ) + "px",
  });
  anchor.setAttribute("aria-expanded", "true");
  const abort = new AbortController(),
    options = { signal: abort.signal, capture: true };
  menu.cleanup = () => {
    abort.abort();
    anchor.setAttribute("aria-expanded", "false");
    anchor.removeAttribute("aria-activedescendant");
    menu.hidden = true;
  };
  menu.addEventListener(
    "toggle",
    (e) => {
      if (e.newState === "closed") menu.cleanup();
    },
    options,
  );
  window.addEventListener("resize", () => closePopup(menu), options);
  window.addEventListener(
    "scroll",
    (e) => {
      if (!e.composedPath().includes(menu)) closePopup(menu);
    },
    options,
  );
  anchor.getRootNode().addEventListener(
    "scroll",
    (e) => {
      if (!e.composedPath().includes(menu)) closePopup(menu);
    },
    options,
  );
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        !e.composedPath().includes(menu) &&
        !e.composedPath().includes(anchor)
      )
        closePopup(menu);
    },
    options,
  );
  menu.addEventListener(
    "click",
    (e) => {
      if (e.composedPath().some((node) => node instanceof HTMLButtonElement))
        closePopup(menu);
    },
    options,
  );
  menu.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") {
        closePopup(menu);
        anchor.focus();
      }
    },
    options,
  );
}
const cssColorNames =
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen".split(
    " ",
  );
function destinationMenu(input, load, select) {
  const list = document.createElement("div");
  input.after(list);
  list.className = "popup";
  list.hidden = true;
  list.id = newId();
  list.setAttribute("popover", "manual");
  list.setAttribute("role", "listbox");
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-controls", list.id);
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-autocomplete", "list");
  input.autocomplete = "off";
  let items = [],
    index = -1,
    loading = true;
  const render = () => {
    list.replaceChildren();
    index = -1;
    input.removeAttribute("aria-activedescendant");
    const query = input.value.trim().toLowerCase();
    for (const item of items) {
      if (
        !(item.title + " " + item.path + " " + item.group)
          .toLowerCase()
          .includes(query)
      )
        continue;
      const b = document.createElement("button");
      b.type = "button";
      b.tabIndex = -1;
      b.id = newId();
      b.setAttribute("role", "option");
      const icon = document.createElement("ha-icon");
      icon.icon = item.icon || "mdi:arrow-right-circle-outline";
      const title = document.createElement("span");
      title.textContent = item.title;
      const path = document.createElement("small");
      path.textContent = item.group + " · " + item.path;
      title.append(path);
      b.append(icon, title);
      b.onmousedown = (e) => e.preventDefault();
      b.onclick = () => {
        select(item);
        input.value = "";
        closePopup(list);
      };
      list.append(b);
    }
    if (!list.children.length)
      list.textContent = loading
        ? "Loading destinations…"
        : "No matches. Enter a custom path.";
  };
  const show = () => {
    render();
    openPopup(input, list);
  };
  input.onfocus = show;
  input.onclick = show;
  input.oninput = show;
  input.onkeydown = (e) => {
    if (["Escape", "Tab"].includes(e.key)) {
      closePopup(list);
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
    e.preventDefault();
    if (list.hidden) show();
    const buttons = list.querySelectorAll("button");
    if (!buttons.length) return;
    if (e.key === "Enter") {
      buttons[Math.max(index, 0)].click();
      return;
    }
    if (index >= 0) buttons[index].setAttribute("aria-selected", "false");
    index =
      index < 0
        ? e.key === "ArrowUp"
          ? buttons.length - 1
          : 0
        : (index + (e.key === "ArrowUp" ? -1 : 1) + buttons.length) %
          buttons.length;
    const next = buttons[index];
    input.setAttribute("aria-activedescendant", next.id);
    next.setAttribute("aria-selected", "true");
    next.scrollIntoView({ block: "nearest" });
  };
  load()
    .then((rows) => {
      items = rows;
    })
    .catch(() => {})
    .finally(() => {
      loading = false;
      if (!list.hidden) render();
    });
}

// The dashboard may scroll in the document or in HA's shadow/slot hierarchy.
// Include clipping ancestors for positioning, but store only real scroll owners.
function editorAncestors(node) {
  const result = [];
  for (let layer = node; layer; layer = layer.assignedSlot || layer.parentNode || layer.host)
    if (layer instanceof HTMLElement) result.push(layer);
  return result;
}
function editorScrollOwners(node) {
  const doc = node.ownerDocument.scrollingElement;
  return [...new Set([doc, ...editorAncestors(node).filter((layer) =>
    /auto|scroll|overlay/.test(getComputedStyle(layer).overflowY) ||
    layer.scrollTop > 0
  )])].filter(Boolean);
}
function editorScrollKeys(node) {
  const counts = new Map();
  return editorScrollOwners(node).map((layer) => {
    const base = layer === node.ownerDocument.scrollingElement
      ? "document"
      : layer.localName + (layer.id ? "#" + layer.id : "");
    const count = counts.get(base) || 0;
    counts.set(base, count + 1);
    return [layer, base + ":" + count];
  });
}

const editorContext = [
  "_tab",
  "_barPage",
  "_selected",
  "_button",
  "_global",
  "_screen",
  "_previewScreen",
  "_theme",
  "_labPosition",
];

class FloatingNavSettings extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = "bars";
    this._status = "";
  }
  setConfig(c) {
    const candidate = clone(c);
    const revision = this._configRevision = Symbol();
    // Echoed configuration must not replace the editor's authoritative draft,
    // including while an asynchronous save or registry binding is in progress.
    if (this._dirty || this._saving || this._binding) return;
    if (this.draft && sameConfig(this.baseline, candidate.settings || {})) {
      this.config = candidate;
      return;
    }
    const apply = () => {
      this.config = candidate;
      this.baseline = clone(candidate.settings || {});
      this.draft = migrateSettings(this.baseline);
      this._conditionCache?.clear();
      this.render();
    };
    if (!this.draft || !this._hass || !this.isConnected || this.editorMode) {
      apply();
      return;
    }
    // HA may replay an older settings card after a connection change. Verify
    // differing clean snapshots against the dashboard before replacing nodes.
    // Unchanged echoes are cheap and never cause network calls or a rebuild.
    const baseline = this.baseline, account = this._editorAccount, path = this.path;
    this._hass.callWS(dashboardRequest(path)).then((dashboard) => {
      if (!this.isConnected || this._configRevision !== revision ||
          this._dirty || this._saving || this._binding || this.baseline !== baseline ||
          account !== this._editorAccount || path !== this.path) return;
      const cards = findSettingsCards(dashboard);
      if (cards.length !== 1 || !sameConfig(cards[0].settings || {}, candidate.settings || {})) return;
      apply();
    }).catch(() => { /* retain the current draft if the refresh cannot be verified */ });
  }

  set hass(h) {
    const first = !this._hass;
    const accountChanged =
      !!this._editorAccount && this._editorAccount !== h.user?.id;
    this._editorAccount = h.user?.id;
    const previousHass = this._hass;
    this._hass = h;
    if (accountChanged && this.config) {
      for (const field of editorContext) delete this[field];
      this._tab = "bars";
      this._positions = this._restorePositions = null;
      this._suspended = false;
      this._renderedScope = undefined;
      this._sectionStates = new Map();
      this._conditionCache?.clear();
      this._resumed = this._dirty = false;
      this._status = "";
      this.baseline = clone(this.config.settings || {});
      this.draft = migrateSettings(this.baseline);
    }
    if ((first || accountChanged) && this.config) this.render();
    else {
      for (const picker of this.shadowRoot.querySelectorAll("ha-selector"))
        picker.hass = h;
      // Refresh the preview from the current draft, not a captured HA object.
      // Signature comparison avoids disturbing playback on unrelated state updates.
      if (previousHass?.connection !== h.connection ||
          previousHass?.themes?.darkMode !== h.themes?.darkMode ||
          this._previewEntities?.some((id) => previousHass?.states?.[id]?.state !== h.states?.[id]?.state))
        this.drawPreview();
      this.status();
    }
    this._dark = h.themes?.darkMode;
    if (first) this.fitSection();
  }
  connectedCallback() {
    this.fitSection();
    this._suspend = () => {
      if (!this._suspended) this.rememberSession();
      this.stopLab();
      for (const popup of this.shadowRoot.querySelectorAll(
        ".popup:not([hidden])",
      ))
        closePopup(popup);
      this._suspended = true;
    };
    this._foreground = () => {
      if (document.visibilityState === "hidden") {
        this._suspend();
      } else if (this._suspended) {
        this._suspended = false;
        this.drawPreview(true);
        this._updateDock?.();
      }
    };
    window.addEventListener("pagehide", this._suspend);
    window.addEventListener("pageshow", this._foreground);
    document.addEventListener("visibilitychange", this._foreground);
    // A reused element already owns its controls and draft. Never rebuild it
    // merely because Home Assistant removed and reattached the card.
    if (this.config) {
      this._suspended = false;
      if (!this.shadowRoot.querySelector("ha-card")) this.render();
      else {
        // Restore only at attachment, never in a delayed foreground callback.
        if (this._positions && !this._restorePositions)
          this._restorePositions = this._positions;
        this.restoreSessionScroll();
        this.drawPreview(true);
        this.bindPreviewDock();
      }
    }
    if (!customElements.get("ha-selector") && !this._loadingSelectors) {
      this._loadingSelectors = true;
      Promise.resolve()
        .then(async () => {
          const helpers = await window.loadCardHelpers?.();
          const editor =
            customElements.get("hui-button-card") ||
            helpers?.createCardElement({ type: "button", name: "Preview" })
              ?.constructor;
          await editor?.getConfigElement?.();
          // Avoid replacing an active editing tree on a late module load.
          // Native selectors are used on the next intentional panel render.
        })
        .catch(() => {
          this._loadingSelectors = false;
        });
    }
  }
  async fitSection() {
    if (
      !this.isConnected ||
      !this._hass ||
      this.editorMode ||
      this._sectionCleanup
    )
      return;
    let host = this;
    while (host && host.localName !== "hui-sections-view")
      host = host.assignedSlot || host.parentNode || host.host;
    if (!host) return;
    const key = "--ha-view-sections-column-max-width",
      epoch = (this._layoutEpoch = Symbol());
    try {
      const dashboard = await this._hass.callWS(dashboardRequest(this.path));
      const slug = decodeURIComponent(location.pathname.split("/")[2] || "0");
      const view =
        dashboard.views?.find((v) => v.path === slug) ??
        dashboard.views?.[Number(slug)];
      const sections = view?.sections;
      if (
        !this.isConnected ||
        this._layoutEpoch !== epoch ||
        view?.max_columns !== 1 ||
        sections?.length !== 1 ||
        sections[0].cards?.length !== 1 ||
        sections[0].cards[0].type !== "custom:floating-nav-settings" ||
        host.style.getPropertyValue(key)
      )
        return;
      host.style.setProperty(key, "1440px");
      this._sectionCleanup = () => {
        if (host.style.getPropertyValue(key) === "1440px")
          host.style.removeProperty(key);
      };
    } catch {
      /* Leave other layouts and unreadable dashboards unchanged. */
    }
  }
  disconnectedCallback() {
    window.removeEventListener("pagehide", this._suspend);
    window.removeEventListener("pageshow", this._foreground);
    document.removeEventListener("visibilitychange", this._foreground);
    for (const popup of this.shadowRoot.querySelectorAll(
      ".popup:not([hidden])",
    ))
      closePopup(popup);
    this._layoutEpoch = null;
    this._sectionCleanup?.();
    this._sectionCleanup = null;
    this.stopLab();
    this.unbindPreviewDock();
  }
  sessionKey() {
    if (this.editorMode || !this._hass?.user?.id || !this.baseline) return null;
    return "floating-nav:editor:" + this._hass.user.id + ":" + this.path;
  }
  rememberSession() {
    const key = this.sessionKey();
    if (!key || !this.draft || !this.isConnected || this._suspended) return;
    const sections = new Map(this._sectionStates);
    sections.set(
      this._renderedScope,
      new Map(
        [...this.shadowRoot.querySelectorAll("details[data-section-key]")].map(
          (node) => [node.dataset.sectionKey, node.open],
        ),
      ),
    );
    this._positions = editorScrollKeys(this).map(([layer, key]) => [key, layer.scrollTop]);
    const ui = {};
    for (const prop of editorContext) ui[prop] = this[prop];
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({
          baseline: this.baseline,
          draft: this._dirty ? this.draft : null,
          ui,
          positions: this._positions,
          sections: [...sections].map(([k, v]) => [k, [...v]]),
        }),
      );
    } catch {}
  }
  resumeSession() {
    const key = this.sessionKey();
    if (!key || this._resumed) return;
    this._resumed = true;
    try {
      const state = JSON.parse(sessionStorage.getItem(key));
      if (!state) return;
      if (state.draft && !this._dirty) {
        this.draft = migrateSettings(state.draft);
        this._dirty = true;
        this._status = sameConfig(state.baseline, this.baseline)
          ? "Recovered unsaved draft"
          : "Saved settings changed. Export the recovered draft before reloading.";
        this.baseline = state.baseline;
      }
      for (const prop of editorContext)
        if (Object.hasOwn(state.ui || {}, prop)) this[prop] = state.ui[prop];
      this._sectionStates = new Map(
        state.sections.map(([k, v]) => [k, new Map(v)]),
      );
      this._renderedScope = undefined;
      // Ignore obsolete v0.5.0 positional arrays: indices no longer identify
      // the same scroll container following HA layout reconstruction.
      this._restorePositions = Array.isArray(state.positions) &&
        state.positions.every((p) => Array.isArray(p)) ? state.positions : null;
    } catch {}
  }
  get path() {
    return (
      (
        this.config?.settings_dashboard ||
        decodeURIComponent(location.pathname) ||
        this._hass?.panelUrl
      )
        .split("/")
        .filter(Boolean)[0] || "lovelace"
    );
  }
  getCardSize() {
    return 10;
  }
  getGridOptions() {
    return { columns: "full", rows: "auto", min_columns: 6, min_rows: 3 };
  }
  static getStubConfig() {
    return { settings: { starter: "original" } };
  }
  static getConfigElement() {
    return document.createElement("floating-nav-settings-editor");
  }
  dirty() {
    if (this._tryOriginal) {
      this._tryOriginal = null;
      if (this._endSample) this._endSample.textContent = "Preview";
    }
    this._dirty = true;
    this._status = "Unsaved changes";
    this.status();
    if (this.editorMode) this.emitDraft?.();
    this.drawPreview();
    this.rememberSession();
  }
  status() {
    if (this.promotionButton)
      this.promotionButton.disabled =
        !!this._binding || !!this._saving || !this._hass;
    if (this.copyButton) {
      this.copyButton.textContent = this._dirty
        ? "Save & Copy YAML"
        : "Copy card YAML";
      this.copyButton.disabled =
        !!this._saving || !!this._binding || !this._hass;
      this.notice.textContent = this._dirty
        ? "Installed cards use the last saved design."
        : "";
    }
    if (this.statusEl)
      this.statusEl.textContent = this._status || "All changes saved";
    if (this.saveBtn)
      this.saveBtn.disabled =
        !!this._saving || !!this._binding || !this._dirty || !this._hass;
  }
  async save() {
    if (this._saving || this._binding || !this._dirty || !this._hass) return;
    this._saving = true;
    this._status = "Saving…";
    this.status();
    try {
      const path = this.path,
        hass = this._hass,
        draft = clone(this.draft);
      const dashboard = await hass.callWS(dashboardRequest(path));
      const next = applySettingsSave(dashboard, this.baseline, draft);
      const history = await dashboardHistory(hass);
      const target = history.targets.find((row) => row.url_path === path);
      if (!target)
        throw Error("Settings require a supported storage dashboard.");
      if (!sameConfig(dashboard, next)) {
        const id = await changeDashboard(
          hass,
          target,
          dashboard,
          next,
          "Save application settings",
        );
        await acceptDashboard(hass, id);
      }
      const verified = await hass.callWS(dashboardRequest(path));
      if (
        findSettingsCards(verified).length !== 1 ||
        JSON.stringify(findSettingsCards(verified)[0]?.settings) !==
          JSON.stringify(draft) ||
        !sameConfig(
          findSettingsCards(verified)[0]?.button_fill_recovery,
          findSettingsCards(next)[0].button_fill_recovery,
        )
      )
        throw Error("Save could not be verified; reload before retrying.");
      this.baseline = draft;
      this.config.settings = clone(draft);
      this.config.button_fill_recovery =
        findSettingsCards(verified)[0].button_fill_recovery;
      this._dirty = JSON.stringify(this.draft) !== JSON.stringify(draft);
      this._status = this._dirty
        ? "Saved previous changes; newer edits unsaved"
        : "Saved and verified";
      this.rememberSession();
      registry.get(path)?.refresh();
    } catch (e) {
      this._status = "Save failed: " + (e.message || e);
    } finally {
      this._saving = false;
      this.status();
    }
  }
  async reload() {
    const before = this.draft, version = JSON.stringify(before),
      account = this._editorAccount, path = this.path;
    try {
      const d = await this._hass.callWS(dashboardRequest(path));
      if (this.draft !== before || JSON.stringify(this.draft) !== version ||
          account !== this._editorAccount || path !== this.path)
        throw Error("Newer edits preserved; reload again to discard them.");
      const cards = findSettingsCards(d);
      if (cards.length !== 1) throw Error("Expected exactly one settings card");
      this.baseline = clone(cards[0].settings || {});
      this.draft = migrateSettings(this.baseline);
      this._conditionCache?.clear();
      this.config.settings = clone(this.baseline);
      this.config.button_fill_recovery = cards[0].button_fill_recovery;
      this._dirty = false;
      this._status = "Reloaded saved settings";
      this.rememberSession();
      this.render();
    } catch (e) {
      this._status = "Reload failed: " + (e.message || e);
      this.status();
    }
  }
  scrollSnapshot() {
    return editorScrollOwners(this).map((node) => [node, node.scrollTop]);
  }
  restoreScroll(snapshot) {
    for (const [node, top] of snapshot)
      if (node.scrollTop !== top) node.scrollTop = top;
  }
  render() {
    if (!this.draft) return;
    this.resumeSession();
    this._tryOriginal = null;
    this.stopLab();
    this.repeatButton = null;
    this.preview = null;
    this.copyButton = null;
    this.promotionButton = null;
    const scrolls = this.scrollSnapshot();
    const focused = this.shadowRoot.activeElement,
      focusIndex = [
        ...this.shadowRoot.querySelectorAll(
          "input,button,select,textarea,ha-selector",
        ),
      ].indexOf(focused);

    const root = this.shadowRoot;
    const generation = this._renderGeneration = Symbol();
    this.unbindPreviewDock();
    this._selected = Object.hasOwn(this.draft.bars, this._selected)
      ? this._selected
      : Object.keys(this.draft.bars)[0];
    if (
      this._tab === "buttons" &&
      !Object.hasOwn(catalog(this.draft), this._button)
    )
      this._button = Object.keys(catalog(this.draft))[0];

    const scope = JSON.stringify([
      this._tab,
      this._tab === "buttons"
        ? this._button
        : this._global
          ? "global"
          : this._selected,
      this._screen,
    ]);
    this._sectionStates ??= new Map();
    if (this._renderedScope !== undefined) {
      const old = new Map();
      for (const d of root.querySelectorAll("details[data-section-key]"))
        old.set(d.dataset.sectionKey, d.open);
      this._sectionStates.set(this._renderedScope, old);
    }
    this._renderedScope = scope;
    const prior = this._sectionStates.get(scope);
    for (const popup of root.querySelectorAll(".popup:not([hidden])"))
      closePopup(popup);
    const tree = document.createDocumentFragment();
    const el = (tag, parent, txt, cls) => {
      const n = document.createElement(tag);
      if (txt !== undefined) n.textContent = txt;
      if (cls) n.className = cls;
      parent?.append(n);
      return n;
    };
    el(
      "style",
      tree,
      `:host{display:block;min-width:0;overflow-anchor:none;--line:var(--divider-color,#8884);--accent:var(--primary-color,#1376a5);--surface:var(--card-background-color,#fff);--quiet:var(--secondary-text-color,#687681);--nested:color-mix(in srgb,var(--surface) 94%,var(--quiet));--nested-deep:color-mix(in srgb,var(--surface) 89%,var(--quiet));--touch:36px;--icon-touch:32px}
*{box-sizing:border-box;min-width:0}
ha-card{display:block;container-type:inline-size;overflow:visible;padding:clamp(10px,2vw,22px);line-height:1.38;background:var(--surface);color:var(--primary-text-color,#202428)}
h2,h3,p{margin:0}h2{font-size:21px}h3{font-size:17px}
p,.muted,.status{color:var(--quiet);overflow-wrap:anywhere;font-size:13px}
p:not(:empty){margin:7px 0}.status{white-space:pre-wrap}
.row,.heading,summary,.bar-tools,.transport,.segments,.colors,.palette-row{display:flex;align-items:center;gap:8px}
.row{flex-wrap:wrap;margin:7px 0}.grow{flex:1;overflow-wrap:anywhere}
button,input,select,textarea{font:inherit;color:inherit;min-height:var(--touch);padding:5px 9px;background:var(--surface);border:1px solid var(--line);border-radius:9px;max-width:100%}
button,summary,select{cursor:pointer}button{background:var(--secondary-background-color,#8881);line-height:1.2}
button:hover{border-color:var(--accent)}button:disabled,input:disabled,select:disabled{opacity:.55;cursor:default}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.primary{background:var(--accent);color:var(--text-primary-color,#fff);border-color:transparent}
.danger{color:var(--error-color,#b32c30)}
.segments{gap:4px;overflow:auto;padding:3px 0;scrollbar-width:thin}
.segments button{border:0;background:none;white-space:nowrap;flex:none}
.segments .active,.soft{background:color-mix(in srgb,var(--accent) 11%,transparent);color:var(--accent)}
.segments.main{border-bottom:1px solid var(--line);padding-bottom:8px;margin-bottom:6px}
.segments.main button{font-weight:600}
.segments.sub{margin-bottom:6px}
.block{margin:6px 0;border:1px solid var(--line);border-radius:12px;padding:0 12px}
.block[open]{padding-bottom:9px}
.block .block{margin-inline-start:clamp(6px,1.4vw,14px);padding-inline-start:8px;border-inline-start:1px solid var(--line)}
.pattern-demo{padding:8px}.pattern-track{position:relative;height:14px;border-bottom:1px solid var(--line);margin:2px 0 8px}.pattern-track i{position:absolute;inset-inline-start:0;width:10px;height:10px;border-radius:100%;background:var(--accent)}
.block .block{border-radius:0;margin-block:4px 0;border-top:1px solid var(--line)}
summary{min-height:calc(var(--touch) + 4px);font-weight:600;list-style:none;line-height:1.3;padding:2px 0;overflow-wrap:anywhere;gap:5px}
summary::-webkit-details-marker{display:none}
summary:before{content:"";width:7px;height:7px;flex:none;border-right:2px solid var(--quiet);border-bottom:2px solid var(--quiet);transform:rotate(-45deg);margin:0 8px 0 2px}
details[open]>summary:before{transform:rotate(45deg) translateY(-2px)}
.heading{gap:3px;margin:0;line-height:1.25;min-height:29px;justify-content:flex-start}
.heading label{overflow-wrap:anywhere;font-weight:500}
.info{border:0;background:none;color:var(--quiet);font-size:16px;min-height:28px;min-width:28px;padding:0;flex:none}
.info:hover{color:var(--accent);background:var(--secondary-background-color,#8881)}
dialog{max-width:min(90vw,390px);color:var(--primary-text-color);background:var(--surface);border:none;border-radius:16px;padding:22px}dialog::backdrop{background:#0006}
.field{margin:2px 0 8px;max-width:560px}
.field input:not([type=checkbox]),.field select,textarea,ha-selector{width:100%;display:block;min-width:0}
.field input[type=checkbox]{width:22px;height:22px;margin:0;accent-color:var(--accent)}
.field:has(>input[type=checkbox]){display:flex;align-items:center;gap:10px;min-height:var(--touch);flex-wrap:wrap}
.field:has(.scope)> .heading{flex-basis:100%}
.field input[type=range]{accent-color:var(--accent);margin:0;padding:0;border:0}
.field input[type=range]+input[type=number]{width:96px}
.field input[type=number]{max-width:180px}
.field input[hidden],[hidden]{display:none!important}
.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr));column-gap:22px;row-gap:6px;align-items:start}
.fields>.field,.override>.field{max-width:none}
.override{padding:1px 0}
.scope{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:4px}
.scope button{color:var(--accent);border:0;background:transparent;padding:2px 4px;min-height:30px}
.scope:empty{display:none}
.color-choice,.color-preview{display:inline-flex;align-items:center;gap:8px}
.color-choice::after,.color-preview::before{content:"";width:16px;height:16px;border-radius:50%;border:1px solid var(--line);background:var(--swatch,transparent);flex:none}
.color-dialog label>input[type=color]{display:block;width:100%;cursor:pointer}
.color-dialog .named-colors{grid-template-columns:repeat(auto-fit,minmax(138px,1fr))}
@media(max-width:420px){.color-dialog .named-colors{grid-template-columns:1fr}}
.color-dialog .named-colors [aria-pressed=true]{border-color:var(--accent)}
.palette-row{width:100%;text-align:left;background:transparent}

.palette-row i{display:block;width:19px;height:19px;border-radius:50%;border:1px solid var(--line)}
.popup{margin:0;padding:6px;position:fixed;max-height:min(320px,45dvh);overflow-y:auto;overscroll-behavior:contain;background:var(--surface);color:var(--primary-text-color);border:1px solid var(--line);box-shadow:0 8px 24px #0002;border-radius:12px;z-index:40}
.popup button{display:flex;gap:8px;align-items:center;width:100%;border:0;text-align:left;background:none;overflow-wrap:anywhere}
.popup button:is(:hover,[aria-selected=true],:focus){background:color-mix(in srgb,var(--accent) 12%,transparent)}
.popup small{display:block;color:var(--quiet)}
.popup ha-icon{flex:none;--mdc-icon-size:20px}
.preview-dock{background:var(--surface);padding:4px 0;border-bottom:1px solid var(--line)}
.preview-dock:empty{display:none}
.preview-dock{position:relative;z-index:5;translate:0 var(--preview-shift,0px);max-height:var(--preview-limit,45dvh);overflow:auto;overscroll-behavior:contain}
.preview-dock[data-stuck]{box-shadow:0 4px 10px #0002}
ha-card :is(input,select,button,summary,textarea,ha-selector){scroll-margin-top:var(--preview-clearance,0px)}
.preview{display:flex;align-items:center;overflow:visible}
.preview-item{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:4px;overflow:hidden;font-size:11px}
.sample{display:flex;justify-content:space-evenly;gap:6px;padding:4px 2px}.sample>div{display:grid;justify-items:center;gap:5px;font-size:12px}
.bar-tools{gap:8px;flex-wrap:wrap;margin-bottom:5px}.bar-tools .field{flex:1 1 110px;margin:0}.bar-tools .field:first-child{flex-grow:2}
.quick{display:flex;align-items:end;flex-wrap:wrap;gap:5px 14px;margin:5px 0 12px}.quick>.field{flex:1 1 200px}.quick .row{align-items:end}.quick .row .field{margin:0}
.scope:has(button[hidden]):has(.muted:empty){display:none}
.row>select{flex:1}
@container(min-width:650px){.field input[type=range]+input[type=number]{width:100%}.quick>.field{max-width:360px}.quick .row:last-child{margin-left:auto}}
@container(max-width:530px){.quick{gap:2px 8px}.quick>.field{flex-basis:120px}}
@container(max-width:550px){.related-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch}.related-actions button{padding-inline:6px}.related-actions button:last-child:nth-child(odd){grid-column:1/-1}}


.transport{gap:4px;justify-content:flex-start;flex-wrap:wrap;margin:8px 0}
.transport button{padding:5px;min-width:36px;--mdc-icon-size:21px}
.transport button:nth-child(4){margin-left:8px}
.backup{border-top:1px solid var(--line);padding:12px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.backup h3{flex-basis:100%}
@container(min-width:650px){.paired{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:16px}.gestures{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));column-gap:16px;align-items:start}.gestures>.block{border-top:0}.backup h3{flex:1}.field:has(input[type=range]){display:grid;grid-template-columns:minmax(0,1fr) 76px;gap:4px 8px}.field:has(input[type=range])>:is(.heading,.scope,.muted){grid-column:1/-1}}
@container(max-width:530px){.block{padding-inline:9px}.segments{gap:2px}.segments button{padding-inline:7px}.segments.main button,.segments.sub button{flex:1;white-space:normal;align-self:stretch}.transport{display:grid;grid-template-columns:repeat(4,1fr)}.transport button:nth-child(4){margin:0}.row{gap:6px}.bar-tools{gap:5px}.preview-dock>.bar-tools{flex-wrap:wrap}.colors{gap:4px}}
@media(pointer:coarse){:host{--touch:44px;--icon-touch:44px}.info,.scope button{min-height:36px}.info{min-width:34px}}

button{border-radius:9999px;min-height:0;font-size:1rem;line-height:1.25;padding:4px 15px;white-space:normal;overflow-wrap:anywhere}
.row:has(>button),.preset-actions{column-gap:8px;row-gap:6px;text-wrap:balance}
.button-picker,.color-dialog{width:min(85vw,480px);max-height:78dvh;padding:14px}
.button-picker .picker-results,.color-dialog .picker-results{display:grid;gap:4px;max-height:min(35dvh,250px);overflow:auto;overscroll-behavior:contain;margin-block:6px}
.button-picker .picker-results button{display:flex;justify-content:flex-start;align-items:center;gap:8px;text-align:left}
.button-picker [aria-selected=true]{border-color:var(--accent)}

@media(pointer:coarse){
  button:not(.icon-action){position:relative;isolation:isolate;min-height:44px;padding-block:11px;border-color:transparent;background:transparent}
  button:not(.icon-action)::before{content:"";z-index:-1;position:absolute;inset:7px 0;border:1px solid var(--line);border-radius:inherit;background:var(--secondary-background-color,#8881)}
  button.primary:not(.icon-action)::before{background:var(--accent);border-color:transparent}
  button:not(.icon-action):hover::before, button:not(.icon-action):focus-visible::before{border-color:var(--accent)}
  .segments button:not(.icon-action)::before,.palette-row::before{border-color:transparent;background:transparent}
  .segments button.active:not(.icon-action){background:transparent}
  .segments .active:not(.icon-action)::before{background:color-mix(in srgb,var(--accent) 11%,transparent)}
}


.panel-navigation{padding-block:2px}
.preset-bar,.quick{align-items:end}
.preset-bar>.field,.quick>.field{margin-block-end:0}
.preset-bar button,.quick>button{margin-block-end:3px}
.field>input:not([type=checkbox]):not([type=range]),select,textarea{background:var(--secondary-background-color,var(--surface));border-radius:9px}
.block .block{border-radius:9px;padding-block:3px}
.related-actions{align-items:center}

.icon-action{width:var(--icon-touch);height:var(--icon-touch);min-width:var(--icon-touch);max-width:none;min-height:var(--icon-touch);padding:0;flex:0 0 var(--icon-touch);display:inline-grid;place-items:center;border-radius:50%}.info.icon-action{width:28px;height:28px;min-width:28px;min-height:28px;flex:0 0 28px}@media(pointer:coarse){.info.icon-action{width:36px;height:36px;min-width:36px;min-height:36px;flex-basis:36px}}
.transport .icon-action{flex:0 0 var(--icon-touch);min-width:var(--icon-touch);min-height:var(--icon-touch)}
@media(pointer:coarse){
  .icon-action:not(.info):not(.restore){position:relative;isolation:isolate;background:transparent;border:0}
  .icon-action:not(.info):not(.restore)::before{content:"";position:absolute;inset:6px;z-index:-1;background:var(--secondary-background-color,#8881);border:1px solid var(--line);border-radius:50%}
  .icon-action.primary:not(.info):not(.restore)::before{background:var(--accent);border-color:transparent}
}

.block .block{background:color-mix(in srgb,var(--surface) calc(100% - var(--nest-depth,1) * 6%),var(--quiet));border-inline-start:1px solid var(--line);padding-inline:8px}
.manual-positions .block{margin-block:4px}
.preset-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.preset-bar>.field{flex:1 1 220px;min-width:min(100%,180px)}
.preset-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));flex:1 1 250px;align-items:stretch}
.preset-actions button{padding-inline:6px;margin:0}
.library-picker{margin-block:6px;min-width:0}
.library-picker>button{display:block;width:min(100%,440px);min-width:min(100%,180px);text-align:left;word-break:normal;overflow-wrap:anywhere}
.fields:has([aria-label="Hide speed pattern"]){grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr))}
.field:has([aria-label="Fill button backgrounds"]),.field:has([aria-label="Keep all buttons transparent"]){grid-column:1/-1}
@media(prefers-reduced-motion:reduce){.preview{transition:none!important;transform:var(--base-transform)!important}}

.restore{margin-left:auto;flex:none;border:none;background:none;color:var(--accent);padding:4px;min-width:var(--icon-touch);--mdc-icon-size:20px}
.restore:disabled{color:var(--quiet);opacity:.37}
.heading:has(.restore){flex:1}
:is(ha-dialog,dialog) p{white-space:pre-line}:is(ha-dialog,dialog) input{width:100%}:is(ha-dialog,dialog) .row{justify-content:flex-end}
.preview-dock .transport{display:flex;flex-wrap:wrap;justify-content:center;margin:2px auto;gap:3px}
.preview-dock .transport button:nth-child(4){margin:0}
.preview-dock .transport .play-animation{flex:0 1 auto}
@container(max-width:430px){
  .preview-dock .transport{display:grid;grid-template-columns:repeat(7,var(--icon-touch))}
  .preview-dock .transport .play-animation{grid-column:1/-1;grid-row:2;justify-self:center}
}
@container(max-width:340px){
  .preview-dock .transport{grid-template-columns:repeat(4,var(--icon-touch))}
  .preview-dock .transport .play-animation{grid-row:3}
}
@media(max-height:490px) and (min-width:550px){.preview-dock:has(.transport){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:5px}}
@container(max-width:530px){.segments.main button{padding-inline:3px}}
`,
    );
    const card = el("ha-card", tree),
      head = el("div", card, undefined, "row");
    el("h2", head, "Floating Nav Bar");
    el("span", head, "v" + VERSION, "muted");
    const navigation = el("div", card, undefined, "panel-navigation");
    const tabs = el("nav", navigation, undefined, "segments main");
    tabs.setAttribute("aria-label", "Management center");
    const button = (p, t, fn, cls) => {
      const b = el("button", p, t, cls);
      b.type = "button";
      b.onclick = fn;
      return b;
    };
    const inBars = ["bars", "lab", "appearance"].includes(this._tab);
    const switchTab = (id) => {
      const snapshot = this.scrollSnapshot();
      this._tab = id;
      this.render();
      const heading = this.shadowRoot.querySelector(".panel-navigation");
      if (snapshot.length && heading?.getBoundingClientRect().top < 0)
        heading.scrollIntoView({ block: "start" });
    };
    const nav = (parent, id, text, active) => {
      const b = button(
        parent,
        text,
        () => switchTab(id),
        active ? "active" : "",
      );
      b.setAttribute("aria-pressed", String(active));
    };
    if (inBars) this._barPage = this._tab;
    nav(tabs, this._barPage || "bars", "Nav Bars", inBars);
    nav(tabs, "buttons", "Button Library", this._tab === "buttons");
    nav(tabs, "advanced", "Backup & Restore", this._tab === "advanced");
    if (inBars) {
      const sub = el("nav", navigation, undefined, "segments sub");
      sub.setAttribute("aria-label", "Nav Bars");
      for (const [key, label] of [
        ["bars", "Configure"],
        ["appearance", "Appearance"],
        ["lab", "Motion Lab"],
      ])
        nav(sub, key, label, this._tab === key);
    }
    const dockTools = !["advanced", "settings"].includes(this._tab)
      ? el("div", card, undefined, "bar-tools")
      : null;
    const dock = el("div", card, undefined, "preview-dock");
    const body = el("div", card);
    const footer = el("div", null, undefined, "row related-actions");
    const row = (p) => el("div", p, undefined, "row");

    const dismissOnBackdrop = (dialog) => {
      dialog.addEventListener("click", (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          dialog.close();
      });
    };
    const ask = (
      title,
      message,
      run,
      { name, danger = false, confirm = title } = {},
    ) => {
      const nativeDialog = !!customElements.get("ha-dialog");
      const dialog = el(nativeDialog ? "ha-dialog" : "dialog", root);
      const close = () => {
        if (nativeDialog) dialog.open = false;
        else dialog.close();
      };

      dialog.setAttribute("aria-label", title);
      if (nativeDialog)
        Object.assign(dialog, {
          type: "alert",
          width: "small",
          headerTitle: title,
        });
      else el("h3", dialog, title);
      el("p", dialog, message);
      let input;
      if (name !== undefined) {
        input = el("input", dialog);
        input.value = name;
        input.required = true;
        input.autofocus = true;
        input.setAttribute("aria-label", "Name");
      }
      const actions = row(dialog);
      if (nativeDialog) actions.slot = "footer";
      button(actions, "Cancel", close);
      const yes = button(
        actions,
        confirm,
        () => {
          if (input && !input.value.trim()) {
            input.value = "";
            input.reportValidity();
            return;
          }
          yes.disabled = true;
          close();
          run(input?.value.trim());
        },
        danger ? "danger" : "primary",
      );
      yes.dataset.confirm = "true";
      dialog.addEventListener(
        nativeDialog ? "closed" : "close",
        () => dialog.remove(),
        { once: true },
      );
      if (nativeDialog) dialog.open = true;
      else {
        dialog.showModal();
        input?.select();
      }
    };
    const menus = [];
    const actionMenu = (parent, title) => {
      const trigger = button(parent, title, () => {
        if (!menu.hidden) closePopup(menu);
        else {
          openPopup(trigger, menu);
          menu
            .querySelector("button:not(:disabled)")
            ?.focus({ preventScroll: true });
        }
      });
      iconButton(trigger, "mdi:dots-horizontal");
      trigger.setAttribute("aria-haspopup", "true");
      const menu = el("div", parent, undefined, "popup");
      menu.hidden = true;
      menu.setAttribute("popover", "auto");
      let direct;
      menu.refresh = () => {
        if (direct) {
          menu.append(direct);
          direct = null;
        }
        const available = [...menu.children].filter(
          (control) => !control.disabled && !control.hidden,
        );
        trigger.hidden = available.length < 2;
        if (available.length === 1) {
          closePopup(menu);
          direct = available[0];
          trigger.after(direct);
        }
      };
      menus.push(menu);
      return menu;
    };
    const changed = () => {
      this.dirty();
      this.render();
    };
    const dft = this.draft;
    const gear = button(head, "Application Settings", () =>
      switchTab(
        this._tab === "settings" ? this._barPage || "bars" : "settings",
      ),
    );
    gear.style.marginLeft = "auto";
    iconButton(gear, "mdi:cog-outline");
    const block = (p, title) => {
      const d = el("details", p, undefined, "block");
      const parent = p.closest?.("details[data-section-key]");
      const depth = parent ? Number(parent.dataset.depth || 0) + 1 : 0;
      d.dataset.depth = String(depth);
      d.style.setProperty("--nest-depth", Math.min(depth, 12));
      const prefix = (parent?.dataset.sectionKey || "root") + "/" + title;
      const count = [...p.children].filter((n) =>
        n.dataset?.sectionKey?.startsWith(prefix + "#"),
      ).length;
      d.dataset.sectionKey = prefix + "#" + count;
      el("summary", d, title);
      return d;
    };
    const info = (p, title, extra = "") => {
      const trigger = button(
        p,
        "ⓘ",
        () => {
          const dialog = el("dialog", root);
          el("h3", dialog, title);
          el("p", dialog, information(title));
          if (extra)
            el("p", dialog, typeof extra === "function" ? extra() : extra);
          button(dialog, "Close", () => dialog.close(), "primary");
          dialog.onclose = () => dialog.remove();
          dismissOnBackdrop(dialog);
          dialog.showModal();
        },
        "info icon-action",
      );
      trigger.setAttribute("aria-label", "About " + title);
      return trigger;
    };
    const native = (p, type, val, fn, title, definition = {}) => {
      if (!this._hass || !customElements.get("ha-selector")) return;
      try {
        const selector = el("ha-selector", p);
        Object.assign(selector, {
          hass: this._hass,
          selector: { [type]: definition },
          label: undefined,
          value: val,
          required: false,
          narrow: this.clientWidth < 600,
        });
        selector.setAttribute("aria-label", title);
        selector.addEventListener("value-changed", (e) => {
          e.stopPropagation();
          if (generation === this._renderGeneration && selector.isConnected &&
              !selector.disabled && e.detail) fn(e.detail.value);
        });
        return selector;
      } catch {
        return undefined;
      }
    };
    const field = (
      p,
      title,
      val,
      fn,
      choices,
      range,
      transient = false,
      source,
    ) => {
      const wrap = el("div", p, undefined, "field"),
        head = el("div", wrap, undefined, "heading"),
        label = el("label", head, title);
      info(head, title, source);
      const i = el(choices ? "select" : "input", wrap);
      label.htmlFor = i.id = newId();
      i.setAttribute("aria-label", title);
      const change = (v) => {
        if (generation !== this._renderGeneration || !i.isConnected) return;
        const position = this.scrollSnapshot();
        fn(v);
        if (!transient) this.dirty();
        if (i.isConnected) {
          this.drawPreview();
          this.restoreScroll(position);
        }
      };
      const color =
        title !== "Hex color value" &&
        /color|^(light|dark) background$/i.test(title);
      let picker, precise;
      if (color) {
        i.type = "hidden";
        const choose = button(
          wrap,
          "Choose color",
          () => {
            const dialog = el("dialog", root, undefined, "color-dialog");
            dialog.setAttribute("aria-label", "Choose color · " + title);
            dialog.onclose = () => dialog.remove();
            el("h3", dialog, "Choose color");
            el("p", dialog, title);
            const controls = el("div", dialog, undefined, "fields");
            const hex = field(
              controls,
              "Hex color value",
              "",
              () => {},
              null,
              null,
              true,
            );
            hex.spellcheck = false;
            hex.maxLength = 7;
            const spectrumLabel = el("label", controls, "Color spectrum");
            const spectrum = el("input", spectrumLabel);
            spectrum.type = "color";
            const preview = el("p", dialog, undefined, "color-preview");
            preview.setAttribute("role", "status");
            const search = el("input", dialog);
            search.type = "search";
            search.placeholder = "Search named colors";
            search.setAttribute("aria-label", "Search named colors");
            const results = el(
              "div",
              dialog,
              undefined,
              "picker-results named-colors",
            );
            const actions = row(dialog);
            let candidate;
            const apply = button(
              actions,
              "Use color",
              () => {
                if (!candidate) return;
                i.sync(candidate);
                change(candidate);
                dialog.close();
              },
              "primary",
            );
            button(actions, "Cancel", () => dialog.close());
            const update = (value, copy = true) => {
              candidate = normalizeColor(value, null);
              if (candidate) candidate = candidate.toLowerCase();
              if (copy) hex.value = candidate || value || "";
              apply.disabled = !candidate;
              hex.setAttribute(
                "aria-invalid",
                String(!candidate && !!hex.value),
              );
              if (candidate) spectrum.value = candidate;
              preview.style.setProperty("--swatch", candidate || "");
              preview.textContent =
                candidate ||
                (hex.value
                  ? "Enter a hex color such as #336699."
                  : i.value || "Inherited color");
              for (const option of results.children)
                option.setAttribute(
                  "aria-pressed",
                  String(option.dataset.color === candidate),
                );
            };
            const named = new Set(cssColorNames);
            for (const key of getComputedStyle(choose))
              if (/^--[a-z-]+-color$/.test(key)) named.add(key.slice(2, -6));
            const refresh = () => {
              results.replaceChildren();
              const query = search.value.toLowerCase().replace(/[^a-z]/g, "");
              for (const name of [...named].sort()) {
                if (!name.replaceAll("-", "").includes(query)) continue;
                const value = themeHex(choose, name);
                if (!value) continue;
                const option = button(
                  results,
                  name.replaceAll("-", " "),
                  () => update(value),
                  "palette-row",
                );
                option.dataset.color = value.toLowerCase();
                option.setAttribute(
                  "aria-pressed",
                  String(value.toLowerCase() === candidate),
                );
                el("i", option).style.background = value;
              }
            };
            hex.oninput = () => update(hex.value, false);
            spectrum.oninput = () => update(spectrum.value);
            search.oninput = refresh;
            update(normalizeColor(i.value, ""));
            if (!candidate) {
              spectrum.value = themeHex(choose, i.value) || "#607d8b";
              preview.style.setProperty("--swatch", i.value || "transparent");
            }
            refresh();
            dismissOnBackdrop(dialog);
            dialog.showModal();
          },
          "color-choice",
        );
        choose.setAttribute("aria-haspopup", "dialog");
        label.htmlFor = choose.id = newId();
        i.sync = (value, disabled = false) => {
          i.value = value ?? "";
          choose.disabled = disabled;
          const preview = normalizeColor(value, value || "transparent");
          choose.style.setProperty("--swatch", preview);
          choose.title = i.value || "Inherited color";
        };
        i.sync(val);
        i.onchange = () => {
          const color = normalizeColor(i.value, null);
          if (color) {
            i.sync(color);
            change(color);
          }
        };
        return i;
      }
      const type =
        /^icon( |$)/i.test(title) && !/size/i.test(title)
          ? "icon"
          : /^(condition entity|entity ID)$/i.test(title)
            ? "entity"
            : null;
      if (choices) {
        for (const [v, t] of choices.map((x) =>
          Array.isArray(x) ? x : [x, x],
        )) {
          const o = el("option", i, t);
          o.value = v;
        }
      } else {
        i.type =
          typeof val === "boolean"
            ? "checkbox"
            : range
              ? "range"
              : typeof val === "number"
                ? "number"
                : "text";
      }
      if (type) {
        picker = native(
          wrap,
          type,
          val,
          (value) => {
            const next = value || "";
            if (next !== i.value) {
              i.value = next;
              picker.value = next;
              change(next);
            }
          },
          title,
        );
        if (picker) {
          if (customElements.get("ha-selector-" + type)) i.hidden = true;
          else
            customElements.whenDefined("ha-selector-" + type).then(() => {
              if (i.isConnected) i.hidden = true;
            });
        }
        if (type === "entity") i.setAttribute("list", "fnb-entities");
      }
      if (range) {
        [i.min, i.max, i.step] = range;
        precise = el("input", wrap);
        precise.type = "number";
        [precise.min, precise.max, precise.step] = range;
        precise.setAttribute("aria-label", title + " exact");
        precise.onchange = () => {
          i.value = precise.value;
          precise.value = i.value;
          change(+i.value);
        };
        if (title.includes("Manual horizontal"))
          el("div", wrap, "0% left · 50% center · 100% right", "muted");
      }
      if (i.type === "number") i.step = "any";
      i.sync = (value, disabled = false) => {
        for (const n of [i, picker, precise]) if (n) n.disabled = disabled;
        if (i.type === "checkbox") i.checked = !!value;
        else i.value = value ?? "";
        if (precise) precise.value = i.value;
        if (picker) picker.value = value;
      };
      i.sync(val);
      const commit = () => {
        if (precise) precise.value = i.value;
        if (picker) picker.value = i.value;
        change(
          i.type === "checkbox"
            ? i.checked
            : i.type === "number" || range
              ? Number(i.value)
              : i.value,
        );
      };
      if (
        range ||
        ["Name", "Label", "Icon", "Active state", "Required state"].includes(
          title,
        )
      )
        i.oninput = commit;
      else i.onchange = commit;
      return i;
    };
    const choice = (k) =>
      k === "thresholdMode"
        ? [
            ["distance", "Add up small scroll movements"],
            ["event", "React to one large scroll movement"],
          ]
        : k === "reserveMode"
          ? [
              ["auto", "Automatic"],
              ["manual", "Manual"],
              ["none", "None"],
            ]
          : k === "slideDirection"
            ? ["auto", "up", "down"]
            : k === "align"
              ? ["left", "center", "right"]
              : ["hideEasing", "showEasing"].includes(k)
                ? speedPatterns
                : k === "position"
                  ? [
                      ["top", "Floating top"],
                      ["bottom", "Floating bottom"],
                      ["inline", "Inline with content"],
                    ]
                  : k === "widthMode"
                    ? ["fixed", "full", "content"]
                    : k === "distribution"
                      ? [
                          ["start", "Group at the start"],
                          ["center", "Group in the center"],
                          ["end", "Group at the end"],
                          ["space-evenly", "Equal gaps, including the edges"],
                          ["space-between", "Spread between the edges"],
                          ["space-around", "Equal space around each button"],
                          ["manual", "Manual percentage placement"],
                        ]
                      : k === "scrollMode"
                        ? [
                            ["always", "Always visible"],
                            ["idle", "Hide while scrolling"],
                            ["direction", "Hide down, show up"],
                          ]
                        : undefined;
    const range = (k) =>
      k === "buttonWeight"
        ? [0.2, 8, 0.1]
        : k === "blur"
          ? [0, 40, 1]
          : k === "scrollThreshold"
            ? [0, 100, 0.5]
            : /opacity/i.test(k)
              ? [0, 1, 0.01]
              : k === "hideMs" || k === "showMs"
                ? [0, 5000, 50]
                : k === "idleMs"
                  ? [100, 10000, 100]
                  : k === "slidePx"
                    ? [0, 300, 5]
                    : k === "gap"
                      ? [0, 40, 1]
                      : k === "radius"
                        ? [0, 80, 1]
                        : k === "padding"
                          ? [0, 32, 1]
                          : k === "iconSize"
                            ? [12, 64, 1]
                            : k === "anchorPercent"
                              ? [0, 100, 0.1]
                              : k === "offsetX"
                                ? [-100, 100, 1]
                                : k === "offsetY"
                                  ? [-50, 50, 1]
                                  : k === "spaceBefore" || k === "spaceAfter"
                                    ? [0, 160, 1]
                                    : undefined;
    const extraFields = [
      ["widthMode", "Width mode"],
      ["height", "Bar height (0 = automatic)"],
      ["edgeMargin", "Screen edge margin"],
      ["distribution", "Button distribution"],
      ["buttonPadding", "Button padding"],
      ["radiusTL", "Top left radius"],
      ["radiusTR", "Top right radius"],
      ["radiusBR", "Bottom right radius"],
      ["radiusBL", "Bottom left radius"],
      ["borderTop", "Top border"],
      ["borderRight", "Right border"],
      ["borderBottom", "Bottom border"],
      ["borderLeft", "Left border"],
      ["darkBorderColor", "Dark border color"],
      ["darkBackgroundOpacity", "Dark background opacity"],
    ];
    const visualFields = [
      ...FIELD_GROUPS.appearance,
      ...extraFields,
      ["borderWidth", "Border thickness (px)"],
      ["blur", "Background blur (px)"],
      ...FIELD_GROUPS.motion,
      ["scrollThreshold", "Scroll sensitivity threshold (px)"],
      ["thresholdMode", "What triggers the fade", "distance"],
    ];
    const baseFields = {
      slideDirection: "auto",
      ...DEFAULTS.appearance,
      ...DEFAULTS.motion,
      scrollMode: "idle",
      borderWidth: 1,
      blur: 0,
      scrollThreshold: 0,
      widthMode: "fixed",
      height: 0,
      edgeMargin: 6,
      distribution: "space-evenly",
      buttonPadding: 0,
    };

    const syncFields = [];
    const reset = (
      heading,
      title,
      local,
      key,
      source,
      value,
      context,
      onReset,
    ) => {
      const btn = button(
        heading,
        "Reset " + title + " to " + source,
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          ask(
            "Reset " + title,
            context +
              " · Restore " +
              source +
              " (" +
              JSON.stringify(typeof value === "function" ? value() : value) +
              "). Future changes to that default will apply. Other exceptions stay in place.",
            () => {
              delete local[key];
              if (onReset?.() === true) {
                this.dirty();
                this.drawPreview();
              } else changed();
            },
            { confirm: "Reset" },
          );
        },
        "restore",
      );
      iconButton(btn, "mdi:restore");
      const sync = () => {
        btn.disabled = !Object.hasOwn(local, key);
        btn.title =
          (btn.disabled ? "Inherits " : "Reset " + title + " to ") + source;
      };
      sync();
      return sync;
    };
    const groupReset = (p, title, message, fn) =>
      button(p, title, () =>
        ask(
          title,
          message,
          () => {
            fn();
            changed();
          },
          { confirm: "Reset", danger: true },
        ),
      );
    const fields = (
      p,
      title,
      local,
      inherited,
      list,
      source,
      context,
      attach = () => {},
      open = false,
    ) => {
      if (!list.length) return;
      const group = block(p, title);
      group.open = open;
      const grid = el("div", group, undefined, "fields");
      const refreshers = syncFields;
      const fallback = (k, v) => {
        const light = k.replace(/^dark([A-Z])/, (_, c) => c.toLowerCase());
        if (edges.includes(k) && local.borderWidth != null)
          return local.borderWidth;
        if (corners.includes(k) && local.radius != null) return local.radius;
        return (
          inherited[k] ??
          (light !== k ? (local[light] ?? inherited[light]) : undefined) ??
          v ??
          baseFields[k] ??
          0
        );
      };
      for (const [k, label, v] of list) {
        const get = () => fallback(k, v);
        const own = () => Object.hasOwn(local, k);
        const settingRange = range(k);
        let value = local[k] ?? get();
        if (
          settingRange &&
          (typeof value !== "number" || !Number.isFinite(value))
        )
          value = get();
        if (settingRange && typeof value !== "number") value = settingRange[0];
        const input = field(
          grid,
          label,
          value,
          (value) => {
            attach();
            local[k] = value;
            if (k === "scrollMode") delete local.hideOnScroll;
            if (k === "reserve") local.reserveMode = "manual";
            for (const refresh of refreshers) refresh(input, local, k);
          },
          choice(k),
          settingRange,
          false,
          () =>
            context +
            ". " +
            (own()
              ? "Local value. Reset to follow "
              : "Editing creates an exception to ") +
            source +
            ". Installed bars update after saving.",
        );
        const sync = reset(
          input.closest(".field").querySelector(".heading"),
          label,
          local,
          k,
          source,
          get,
          context,
          () => {
            if (k === "scrollMode") delete local.hideOnScroll;
            input.sync(get());
            input.dispatchEvent(new Event("setting-reset"));
            for (const refresh of refreshers) refresh(input, local, k);
            return true;
          },
        );
        refreshers.push((changedInput, target, editedKey) => {
          if (target !== local) return;
          sync();
          if (
            changedInput !== input &&
            !own() &&
            ((edges.includes(k) && editedKey === "borderWidth") ||
              (corners.includes(k) && editedKey === "radius") ||
              k === darkKey(editedKey))
          )
            input.sync(get());
          if (k === "reserveMode" && editedKey === "reserve")
            input.sync(local[k] ?? get());
        });
      }
      if (!["Motion settings", "Animation speed patterns"].includes(title))
        groupReset(
          group,
          "Reset " + title,
          context +
            " · Remove this section’s exceptions and follow " +
            source +
            ".",
          () => {
            replaceKeys(
              local,
              {},
              list.map(([k]) => k),
            );
            if (list.some(([k]) => k === "scrollMode"))
              delete local.hideOnScroll;
          },
        );
      return group;
    };
    const themes = (
      parent,
      local,
      base,
      source,
      context,
      attach,
      bar = false,
    ) => {
      const pair = el("div", parent, undefined, "paired");
      for (const dark of [false, true]) {
        const schema = themeKeys.slice(bar ? 0 : 3).map((k) => {
          const [key, title, value] = buttonFields.find(([id]) => id === k) || [
            k,
            {
              background: "Background color",
              backgroundOpacity: "Background opacity (0–1)",
              borderColor: "Border color",
            }[k],
            DEFAULTS.appearance[k],
          ];
          return [dark ? darkKey(key) : key, title, value];
        });
        fields(
          pair,
          dark ? "☾ Dark theme appearance" : "☀ Light theme appearance",
          local,
          base,
          schema,
          source,
          context,
          attach,
        );
      }
    };
    const basicStyles = buttonFields.filter(
      ([k]) => !themeKeys.includes(k) && !k.startsWith("dark"),
    );
    const highlightEditor = (basics, cur, write) => {
      const entity = this._hass?.states?.[cur.entity];
      if (cur.entity) {
        const domain = String(cur.entity).split(".")[0];
        const known = {
          binary_sensor: ["on", "off"],
          switch: ["on", "off"],
          light: ["on", "off"],
          lock: ["locked", "unlocked", "locking", "unlocking", "jammed"],
          cover: ["open", "closed", "opening", "closing"],
          media_player: ["off", "on", "idle", "playing", "paused", "standby"],
          person: ["home", "not_home"],
          climate: [
            "off",
            "heat",
            "cool",
            "heat_cool",
            "auto",
            "dry",
            "fan_only",
          ],
        };
        const value = cur.activeState || "on";
        const options = [
          ...new Set(
            [
              entity?.state,
              ...(entity?.attributes?.options || []),
              ...(entity?.attributes?.hvac_modes || []),
              ...(known[domain] || []),
              value,
            ].filter(Boolean),
          ),
        ];
        const custom = el("div", basics);
        custom.hidden = true;
        field(custom, "Custom highlight state", value, (v) =>
          write("activeState", v),
        );
        field(
          basics,
          "Highlight button when",
          value,
          (v) => {
            custom.hidden = v !== "";
            if (v) {
              write("activeState", v);
              this.dirty();
            }
          },
          [
            ...options.map((v) => [
              v,
              this._hass?.formatEntityState?.(
                entity || { entity_id: cur.entity, attributes: {} },
                v,
              ) || v,
            ]),
            ["", "Custom state…"],
          ],
          null,
          true,
        );
        basics.append(custom);
      } else
        el(
          "p",
          basics,
          "Choose an entity to set when the button uses its active appearance.",
        );
      field(basics, "Spin when active", cur.spinWhenActive ?? false, (v) =>
        write("spinWhenActive", v),
      );
    };
    const buttonEditor = (body, cur, local, store, id, inherited, context) => {
      const library = this._tab === "buttons";
      const resets = {};
      const write = (k, v) => {
        store(k, v);
        resets[k]?.();
      };
      const actionReset = (p, k, label, value) => {
        if (inherited && (!library || Object.hasOwn(DEFAULTS.buttons, id)))
          resets[k] = reset(
            p,
            label,
            local,
            k,
            library ? "factory defaults" : "Button Library or parent placement",
            inherited[k] ?? value,
            context,
          );
      };
      if (!library && cur.entity) {
        const highlighting = block(body, "Active highlighting");
        highlightEditor(highlighting, cur, write);
        const heading = highlighting.querySelector("summary");
        actionReset(heading, "activeState", "Highlight state", "on");
        actionReset(heading, "spinWhenActive", "Spin when active", false);
      }
      const vis = block(body, "Visibility condition");
      vis.open = library && !!cur.visibleWhen;
      el(
        "p",
        vis,
        "This only controls whether the button is displayed. It never triggers an action. Missing, unknown and unavailable readings hide conditional buttons.",
      );
      actionReset(
        vis.querySelector("summary"),
        "visibleWhen",
        "Visibility condition",
        "Always",
      );
      const condition = el("div", vis);
      const showCondition = () => {
        condition.replaceChildren();
        const c = Object.hasOwn(local, "visibleWhen")
          ? local.visibleWhen
          : cur.visibleWhen;
        if (!c) return;
        const description = el("p", condition);
        const describe = () => {
          const state = this._hass?.states?.[c.entity];
          const friendly =
            state?.attributes?.friendly_name ||
            c.entity ||
            "the selected entity";
          description.textContent =
            "This button will only appear when " +
            friendly +
            " reports " +
            ((state && this._hass.formatEntityState?.(state, c.state)) ||
              c.state) +
            ".";
        };
        field(condition, "Condition entity", c.entity || "", async (v) => {
          const next = {
            entity: v,
            state: c.state || "on",
            registryId: "unresolved",
          };
          write("visibleWhen", next);
          showCondition();
          if (!v || !this._hass) return;
          this._binding = (this._binding || 0) + 1;
          this.status();
          try {
            const match = (await registryEntries(this._hass)).find(
              (e) => e.entity_id === v && e.id,
            );
            if (local.visibleWhen === next) {
              if (match) {
                next.registryId = match.id;
                this.dirty();
              } else
                this._status =
                  "Condition is unresolved. The button stays hidden.";
            }
          } finally {
            this._binding--;
            this.status();
          }
        });
        const input = field(condition, "Required state", c.state || "", (v) => {
          c.state = v;
          write("visibleWhen", c);
          describe();
        });
        const list = el("datalist", condition);
        input.setAttribute("list", (list.id = newId()));
        const state = this._hass?.states?.[c.entity];
        for (const v of new Set(
          [
            state?.state,
            ...(state?.attributes?.options || []),
            "on",
            "off",
            "open",
            "closed",
            "home",
            "not_home",
          ].filter(Boolean),
        )) {
          const option = el(
            "option",
            list,
            (state && this._hass.formatEntityState?.(state, v)) || v,
          );
          option.value = v;
        }
        describe();
      };
      const policy = field(
        vis,
        "Show button when",
        cur.visibleWhen ? "when" : "always",
        (v) => {
          this._conditionCache ??= new Map();
          if (local.visibleWhen || cur.visibleWhen)
            this._conditionCache.set(id, local.visibleWhen || cur.visibleWhen);
          write(
            "visibleWhen",
            v === "always"
              ? null
              : (this._conditionCache.has(id)
                  ? clone(this._conditionCache.get(id))
                  : null) || {
                  entity: "",
                  registryId: "unresolved",
                  state: "on",
                },
          );
          showCondition();
        },
        [
          ["always", "Always show this button"],
          ["when", "Only when a condition is met"],
        ],
      );
      vis.insertBefore(policy.closest(".field"), condition);
      showCondition();
      const actions = block(body, "Tap, double tap & hold actions");
      actions.open = library;
      const gestures = el("div", actions, undefined, "gestures");
      let routes;
      for (const [k, label] of [
        ["tap_action", "Tap"],
        ["double_tap_action", "Double tap"],
        ["hold_action", "Hold"],
      ]) {
        let action = cur[k] || { action: "none" };
        const d = block(gestures, label);
        info(d.querySelector("summary"), label + " action");
        actionReset(d.querySelector("summary"), k, label + " action", {
          action: "none",
        });
        d.open = library;
        const controls = el("div", d),
          advanced = block(d, "Advanced action JSON"),
          t = el("textarea", advanced);
        t.rows = 4;
        t.value = JSON.stringify(action, null, 2);
        const save = (v) => {
          action = v;
          write(k, v);
          t.value = JSON.stringify(v, null, 2);
          this.dirty();
        };
        const isService = (type) =>
          ["perform-action", "call-service"].includes(type);
        const actionTypes = [
          ["none", "None"],
          ["navigate", "Navigate"],
          ["url", "Open URL"],
          ["more-info", "More info"],
          ["toggle", "Toggle"],
          ["perform-action", "Perform action"],
          ["call-service", "Call service"],
          ["assist", "Assist"],
        ];
        const select = field(
          controls,
          "Action type",
          action.action,
          (type) => {
            save({ action: type });
            paint();
          },
          actionTypes,
          null,
          true,
        );
        const picker = native(
          controls,
          "ui_action",
          action,
          (value) => {
            const next = { ...(value || { action: "none" }) };
            if (
              next.navigation_path === action.navigation_path &&
              action.dashboardId
            )
              next.dashboardId = action.dashboardId;
            const changed = next.action !== action.action;
            save(next);
            if (changed) paint();
            else if (next.action === "navigate") paint();
          },
          label + " action",
        );
        if (picker && cur.entity) picker.context = { entity_id: cur.entity };
        const extra = el("div", controls);
        const paint = () => {
          const controls = extra;
          controls.replaceChildren();
          const type = action.action;
          const serviceAction = isService(type);
          const nativeUI =
            picker && customElements.get("ha-selector-ui_action");
          if (picker) {
            picker.value = action;
            picker.hidden = serviceAction || type === "navigate";
          }
          select.value = type;
          select.closest(".field").hidden = !!nativeUI && !serviceAction && type !== "navigate";
          if (!nativeUI && type === "url")
            field(controls, "URL", action.url_path || "", (v) =>
              save({ ...action, url_path: v }),
            );
          if (serviceAction) {
            const key = type === "call-service" ? "service" : "perform_action";
            const value = action[key] || "";
            const services = this._hass?.services || {};
            const [domain, name] = value.split(".");
            const service = services[domain]?.[name];
            const targetKeys = [
              "entity_id",
              "device_id",
              "area_id",
              "floor_id",
              "label_id",
            ];
            const existingTarget = clone(action.target || {});
            for (const field of targetKeys) {
              const value =
                action.target?.[field] ??
                action.data?.[field] ??
                action.service_data?.[field];
              if (Array.isArray(value) ? value.length : !!value)
                existingTarget[field] = value;
            }
            const requiresTarget = !!(
              service?.target ||
              action.targetSource ||
              hasActionTarget(existingTarget) ||
              value === "homeassistant.toggle"
            );
            const changeService = (name) => {
              if (name === value) return;
              const [nextDomain, nextName] = name.split(".");
              const next = { ...action, [key]: name };
              if (
                !next.targetSource &&
                (services[nextDomain]?.[nextName]?.target ||
                  name === "homeassistant.toggle")
              )
                next.targetSource = hasActionTarget(existingTarget)
                  ? "independent"
                  : "associated";
              save(next);
              paint();
            };
            const entries = Object.entries(services).flatMap(
              ([domain, values]) =>
                Object.entries(values).map(([name, metadata]) => ({
                  value: domain + "." + name,
                  label: metadata.name
                    ? metadata.name + " · " + domain + "." + name
                    : domain + "." + name,
                })),
            );
            const servicePicker = native(
              controls,
              "select",
              value,
              changeService,
              "Action",
              {
                options: entries,
                custom_value: true,
                mode: "dropdown",
              },
            );
            if (!servicePicker || !customElements.get("ha-selector-select")) {
              const input = field(
                controls,
                "Action",
                value,
                changeService,
                null,
                null,
                true,
              );
              const list = el("datalist", controls);
              input.setAttribute("list", (list.id = newId()));
              for (const entry of entries)
                el("option", list, entry.label).value = entry.value;
              if (servicePicker)
                customElements
                  .whenDefined("ha-selector-select")
                  .then(() => input.closest(".field")?.remove());
            }
            if (service?.description) el("p", controls, service.description);
            const targetSource =
              action.targetSource ||
              (hasActionTarget(existingTarget) ? "independent" : "associated");
            if (requiresTarget) {
              field(
                controls,
                "Action target",
                targetSource,
                (targetSource) => {
                  save({ ...action, targetSource });
                  paint();
                },
                [
                  ["associated", "Button’s default entity"],
                  ["independent", "Independent entity"],
                ],
                null,
                true,
              );
              if (targetSource === "associated") {
                const compatible = compatibleActionEntity(cur.entity, service);
                if (!compatible)
                  el(
                    "p",
                    controls,
                    "Choose a compatible entity for this button, or set an independent target.",
                    "muted",
                  );
              } else {
                const saveTarget = (target) => {
                  const next = {
                    ...action,
                    target: clone(target || {}),
                    targetSource: "independent",
                  };
                  for (const dataKey of ["data", "service_data"])
                    if (next[dataKey]) {
                      next[dataKey] = { ...next[dataKey] };
                      for (const key of targetKeys) delete next[dataKey][key];
                    }
                  save(next);
                  if (targetPicker) targetPicker.value = clone(next.target);
                };
                const targetPicker = native(
                  controls,
                  "target",
                  existingTarget,
                  saveTarget,
                  "Independent action target",
                  service?.target || {},
                );
                if (
                  !targetPicker ||
                  !customElements.get("ha-selector-target")
                ) {
                  const fallback = el("div", controls);
                  const show = () => {
                    fallback.replaceChildren();
                    const current = action.target ?? existingTarget;
                    for (const targetKey of targetKeys) {
                      const values = [current[targetKey]]
                        .flat()
                        .filter(Boolean);
                      for (const [index, value] of values.entries()) {
                        const line = row(fallback);
                        el("span", line, value);
                        const remove = button(line, "Remove " + value, () => {
                          const after = {
                            ...current,
                            [targetKey]: values.filter((_, i) => i !== index),
                          };
                          saveTarget(after);
                          show();
                        });
                        iconButton(remove, "mdi:close");
                      }
                    }
                    button(fallback, "Add target", () => {
                      const input = field(
                        fallback,
                        "Target entity ID",
                        "",
                        (entity) => {
                          const id = entity.trim();
                          if (!id) return;
                          saveTarget({
                            ...current,
                            entity_id: [
                              ...new Set(
                                [current.entity_id, id].flat().filter(Boolean),
                              ),
                            ],
                          });
                          show();
                        },
                        null,
                        null,
                        true,
                      );
                      input.setAttribute("list", "fnb-entities");
                      input.focus({ preventScroll: true });
                    });
                  };
                  show();
                  if (targetPicker)
                    customElements
                      .whenDefined("ha-selector-target")
                      .then(() => fallback.remove());
                }
                if (!hasActionTarget(existingTarget))
                  el(
                    "p",
                    controls,
                    "Add a target to enable this action.",
                    "muted",
                  );
              }
            }
            for (const [key, metadata] of Object.entries(
              service?.fields || {},
            )) {
              if (requiresTarget && targetKeys.includes(key)) continue;
              const selector = Object.entries(metadata.selector || {})[0];
              if (!selector) continue;
              const dataKey = type === "call-service" ? "service_data" : "data";
              native(
                controls,
                selector[0],
                (action[dataKey] || action.data || action.service_data || {})[
                  key
                ],
                (value) => {
                  const data = {
                    ...(action[dataKey] ||
                      action.data ||
                      action.service_data ||
                      {}),
                  };
                  if (value == null) delete data[key];
                  else
                    Object.defineProperty(data, key, {
                      value,
                      enumerable: true,
                      configurable: true,
                    });
                  save({ ...action, [dataKey]: data });
                },
                metadata.name || key,
                selector[1],
              );
            }
          }
          if (type === "toggle")
            button(controls, "Choose another target", () => {
              save({
                action: "perform-action",
                perform_action: "homeassistant.toggle",
                targetSource: "independent",
              });
              paint();
            });
          if (type !== "navigate") return;
          // One path editor owns navigation selection. The HA ui_action
          // navigation input is hidden here so it cannot reset this selection.
          const CUSTOM = "__custom__", currentPath = action.navigation_path || "";
          let choices = [], explicitCustom = false;
          const setPath = (path, id) => {
            const next = { ...action, navigation_path: path };
            delete next.dashboardId;
            if (id) next.dashboardId = id;
            save(next);
            if (picker) picker.value = next;
          };
          const nav = field(controls, "Navigation path", CUSTOM, (value) => {
            explicitCustom = value === CUSTOM;
            if (!explicitCustom) {
              const item = choices.find((row) => row.path === value);
              if (item) { setPath(item.path, item.id); path.value = item.path; }
            }
            path.closest(".field").hidden = !explicitCustom;
          }, [[CUSTOM, "Custom navigation path"]], null, true);
          const path = field(controls, "Custom navigation path", currentPath,
            (v) => { explicitCustom = true; setPath(v); });
          const syncPaths = (rows) => {
            if (!nav.isConnected || generation !== this._renderGeneration) return;
            choices = rows;
            nav.replaceChildren(...rows.map((row) => new Option(
              row.title + " · " + row.path, row.path)),
              new Option("Custom navigation path", CUSTOM));
            const exact = rows.find((row) => row.path === action.navigation_path);
            const renamed = !exact && action.dashboardId && rows.find((row) =>
              row.id === action.dashboardId &&
              row.path.replace(/^\/[^/]+/, "") ===
                (action.navigation_path || "").replace(/^\/[^/]+/, ""));
            // Preserve the original durable association until the user selects
            // a destination; a temporarily missing route is displayed as custom.
            const selected = !explicitCustom && (exact || renamed);
            nav.value = selected ? selected.path : CUSTOM;
            path.closest(".field").hidden = !!selected;
          };
          path.closest(".field").hidden = false;
          if (this._hass) (routes ??= destinations(this._hass))
            .then(syncPaths).catch(() => syncPaths([]));
          const search = field(controls, "Search destinations", "", () => {},
            null, null, true);
          if (this._hass) destinationMenu(search, () => routes, (item) => {
            if (!nav.isConnected) return;
            explicitCustom = false;
            setPath(item.path, item.id);
            path.value = item.path;
            syncPaths(choices);
          });
        };
        paint();
        button(advanced, "Apply action JSON", () => {
          try {
            const v = JSON.parse(t.value);
            if (!v || typeof v.action !== "string")
              throw Error("Action object required");
            save(v);
            paint();
          } catch (e) {
            this._status = e.message;
            this.status();
          }
        });
      }

      if (!library || Object.hasOwn(DEFAULTS.buttons, id))
        groupReset(
          actions,
          library
            ? "Restore factory button actions"
            : "Reset all actions to Button Library defaults",
          context +
            (library
              ? " · All linked placements without exceptions will follow factory actions."
              : " · Tap, hold and double tap will follow the parent placement or Button Library."),
          () =>
            replaceKeys(local, {}, [
              "tap_action",
              "hold_action",
              "double_tap_action",
            ]),
        );
    };
    const catalogNow = () => catalog(this.draft);
    const barIds = Object.keys(this.draft.bars);
    if (!barIds.includes(this._selected)) this._selected = barIds[0];
    if (dockTools) {
      const globalKey = "";
      if (inBars) {
        if (!barIds.length) this._global = true;
        field(
          dockTools,
          "Select a bar",
          this._global ? globalKey : this._selected,
          (v) => {
            this._global = v === globalKey;
            if (v) this._selected = v;
            this.render();
          },
          [
            [globalKey, "Global Defaults"],
            ...barIds.map((k) => [k, dft.bars[k].name || k]),
          ],
          null,
          true,
        );
      }
      field(
        dockTools,
        "Preview theme",
        this._theme || "auto",
        (v) => {
          this._theme = v;
        },
        [
          ["auto", "HA theme"],
          ["light", "Light"],
          ["dark", "Dark"],
        ],
        null,
        true,
      );
    }

    const dashboardTools = (parent, barId) => {
      if (this.editorMode || !this._hass?.user?.is_admin) return;
      const section = block(
        parent,
        barId ? "Dashboard Installations" : "Dashboard Backup Library",
      );
      const message = el(
        "p",
        section,
        "Every dashboard change starts with a verified backup saved to your Home Assistant account.",
      );
      const area = el("div", section);
      const hass = this._hass;
      const run = async (task) => {
        if (this._working) return;
        this._working = true;
        try {
          await task();
        } catch (e) {
          message.textContent =
            e.message + " Check Dashboard Backup Library for pending backups.";
        } finally {
          this._working = false;
        }
      };
      const ready = () => {
        if (!this.isConnected || this._hass?.user?.id !== hass.user.id)
          throw Error("Reopen the dashboard manager.");
        if (this._dirty || this._saving || this._binding)
          throw Error("Save or discard the settings draft first.");
      };
      const execute = async (
        target,
        before,
        after,
        description,
        undoId,
        details,
      ) => {
        ready();
        if (barId && !undoId) {
          const cards = findSettingsCards(
            await hass.callWS(dashboardRequest(this.path)),
          );
          if (
            cards.length !== 1 ||
            !sameConfig(cards[0].settings || {}, this.baseline) ||
            !migrateSettings(this.baseline).bars[barId]
          )
            throw Error("Reload saved bars before installing.");
        }
        message.textContent = "Backing up and verifying…";
        const backupId = await changeDashboard(
          hass,
          target,
          before,
          after,
          description,
          undoId,
          details,
        );
        if (!area.isConnected) return;
        results.hidden = false;
        const result = row(results);
        el("span", result, target.title + " · Awaiting your verification");
        openDashboard(result, target);
        button(result, "Restore previous dashboard", () =>
          ask(
            "Restore previous dashboard",
            target.title +
              ". This restores the full pre-change dashboard after saving a new verified backup. If the dashboard has since changed, review a full restore in the backup library.",
            () =>
              run(async () => {
                await execute(
                  target,
                  after,
                  before,
                  "Restore previous dashboard",
                  backupId,
                );
                result.remove();
              }),
            { danger: true },
          ),
        );
        message.textContent =
          "Dashboard saved and verified. Open it to review and accept the result in Backup & Restore.";
      };
      const results = el("div", section);
      results.hidden = true;
      const openDashboard = (parent, target) => {
        const link = el("a", parent, "Open dashboard");
        link.href = "/" + encodeURIComponent(target.url_path);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      };
      const purge = async (ids, description) => {
        if (!ids.length) return;
        ask(
          "Purge dashboard backups",
          description +
            ". Deleted backups and their recovery options cannot be recovered.",
          () =>
            run(async () => {
              ready();
              await deleteRecovery(hass, ids);
              await load();
            }),
          {
            danger: true,
            confirm: ids.length === 1 ? "Delete backup" : "Delete backups",
          },
        );
      };
      const load = async () => {
        if (barId) ready();
        area.replaceChildren();
        const history = await dashboardHistory(hass);
        message.textContent =
          "A complete backup is verified before each write. Changes remain pending until you review them.";
        const targets = history.targets.filter(
          (t) => !barId || t.url_path !== this.path,
        );
        if (!barId) {
          if (history.legacy) {
            const legacy = block(area, "Import earlier dashboard backups");
            el(
              "p",
              legacy,
              "Backups made before version 0.5.0 still use their original recovery passphrase. Import copies into this Home Assistant account.",
            );
            const phrase = field(
              legacy,
              "Previous recovery passphrase",
              "",
              () => {},
              null,
              null,
              true,
            );
            phrase.type = "password";
            phrase.autocomplete = "off";
            button(legacy, "Import backups", () => {
              const secret = phrase.value;
              phrase.value = "";
              run(async () => {
                const earlier = await previousDashboardBackups(hass, secret);
                const current = await dashboardHistory(hass);
                const present = new Set(
                  current.records.map((record) => record.id),
                );
                for (const record of earlier) {
                  if (
                    !record?.id ||
                    !record.target?.id ||
                    !Array.isArray(record.before?.views) ||
                    !Array.isArray(record.after?.views)
                  )
                    throw Error("An earlier dashboard backup is invalid.");
                  if (!present.has(record.id)) {
                    current.records.push(record);
                    present.add(record.id);
                  }
                }
                await current.commit();
                await load();
              });
            });
          }
          if (!history.records.length) {
            el("p", area, "No dashboard backups yet.");
            return;
          }
          const choices = new Set();
          const eligible = history.records.filter((record) =>
            canDeleteRecovery(record, history.records),
          );
          const purgePanel = block(area, "Purge dashboard backups");
          el(
            "p",
            purgePanel,
            "Backups are kept until you delete them. Pending recovery and protected backups cannot be deleted.",
          );
          const purgeActions = row(purgePanel);
          const deleteSelected = button(
            purgeActions,
            "Delete selected",
            () =>
              purge(
                [...choices],
                history.records
                  .filter((record) => choices.has(record.id))
                  .map(
                    (record) =>
                      record.target.title +
                      " · " +
                      new Date(record.date).toLocaleString(),
                  )
                  .join("\n"),
              ),
            "danger",
          );
          deleteSelected.disabled = true;
          const deleteAll = button(
            purgeActions,
            "Delete all backups",
            () =>
              purge(
                eligible.map((record) => record.id),
                "Delete all " +
                  eligible.length +
                  " backups for " +
                  [...new Set(eligible.map((r) => r.target.title))].join(", "),
              ),
            "danger",
          );
          deleteAll.disabled = eligible.length !== history.records.length;
          if (deleteAll.disabled)
            el(
              "p",
              purgePanel,
              "Resolve pending recoveries or remove manual protection before deleting all backups.",
            );
          const purgeChoices = el("div", purgePanel);
          for (const record of eligible) {
            const label = el("label", purgeChoices, undefined, "row");
            const check = el("input", label);
            check.type = "checkbox";
            el(
              "span",
              label,
              record.target.title +
                " · " +
                new Date(record.date).toLocaleString(),
            );
            check.onchange = () => {
              if (check.checked) choices.add(record.id);
              else choices.delete(record.id);
              deleteSelected.disabled = choices.size === 0;
            };
          }

          const filter = field(
            area,
            "Filter dashboard backups",
            "",
            () => {},
            null,
            null,
            true,
          );
          filter.addEventListener("input", () => {
            for (const group of area.querySelectorAll("[data-backup]"))
              group.hidden = !group.dataset.backup
                .toLowerCase()
                .includes(filter.value.toLowerCase());
          });
          for (const record of history.records) {
            const target = targets.find((t) => t.id === record.target.id);
            const title =
              record.target.title +
              " · " +
              recoveryStatus(
                record,
                target
                  ? await history.read(target.url_path).catch(() => null)
                  : null,
              ) +
              " · " +
              new Date(record.date).toLocaleString();
            const group = block(area, title);
            group.dataset.backup =
              title + " " + record.description + " " + (record.barId || "");
            el("p", group, record.description);
            const menu = block(group, "Backup actions");
            const detail = block(
              menu,
              "Backup details and original configuration",
            );
            el(
              "p",
              detail,
              [
                record.id,
                record.version,
                record.operation,
                record.barId,
                record.views?.join(", "),
                record.beforeFingerprint,
                record.afterFingerprint,
              ]
                .filter(Boolean)
                .join(" · "),
            );
            el(
              "p",
              detail,
              record.protected || record.status === "pending"
                ? "Protected"
                : "Available for manual deletion",
            );
            const original = el("textarea", detail);
            original.readOnly = true;
            original.rows = 6;
            detail.addEventListener("toggle", () => {
              if (detail.open)
                original.value = JSON.stringify(record.before, null, 2);
            });
            for (const format of ["JSON", "YAML"])
              button(menu, "Download " + format, () => {
                // JSON is also valid YAML 1.2 and preserves all scalar types.
                const url = URL.createObjectURL(
                  new Blob([JSON.stringify(record.before, null, 2)], {
                    type: "text/plain",
                  }),
                );
                const link = el("a", null);
                link.href = url;
                link.download =
                  "dashboard-" + record.id + "." + format.toLowerCase();
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              });
            const manage = (title, message, update) =>
              button(menu, title, () =>
                ask(title, message, () =>
                  run(async () => {
                    ready();
                    await updateRecovery(hass, record.id, update);
                    await load();
                  }),
                ),
              );
            manage(
              record.protected ? "Remove protection" : "Protect backup",
              "Change manual protection for this backup. Unresolved transactions remain protected.",
              (entry) => {
                entry.protected = !entry.protected;
              },
            );
            if (record.status === "pending")
              manage(
                "Resolve without accepting",
                "Close this recovery record without accepting an installation. The backup may then be eligible for manual deletion.",
                (entry) => {
                  entry.status = "resolved";
                },
              );
            if (canDeleteRecovery(record, history.records))
              button(menu, "Delete backup", () => purge([record.id], title));
            if (!target) {
              el("p", group, "Original target unavailable.");
              continue;
            }
            openDashboard(group, target);
            if (record.status === "pending")
              button(menu, "Accept result", () =>
                ask(
                  "Accept dashboard",
                  title +
                    ". Confirm you reviewed the dashboard. The backup remains in your library.",
                  () =>
                    run(async () => {
                      ready();
                      await acceptDashboard(hass, record.id);
                      await load();
                    }),
                ),
              );
            for (const undo of [true, false])
              button(
                menu,
                undo ? "Undo change" : "Restore full dashboard",
                () =>
                  run(async () => {
                    const current = await history.read(target.url_path);
                    const restored = undo
                      ? surgicalUndo(record.before, record.after, current)
                      : record.before;
                    if (sameConfig(current, restored))
                      throw Error("This backup already matches the dashboard.");
                    ask(
                      undo ? "Undo change" : "Restore full dashboard",
                      title +
                        (undo
                          ? ". Reverse the recorded card changes after backing up the current dashboard."
                          : ". Back up the current dashboard and replace it with the complete earlier copy. Later edits will be removed."),
                      () =>
                        run(() =>
                          execute(
                            target,
                            current,
                            restored,
                            (undo ? "Undo " : "Restore ") + record.date,
                            record.id,
                          ),
                        ),
                      { danger: true },
                    );
                  }),
              );
          }
          return;
        }
        if (!targets.length) {
          el("p", area, "No eligible target dashboards found.");
          return;
        }
        const card = {
          type: "custom:floating-nav-bar",
          bar_id: barId,
          settings_dashboard: this.path,
        };
        const savedPath = (existing) =>
          existing.settings_dashboard || "floating-nav-settings";
        const selected = (existing) =>
          savedPath(existing) === this.path &&
          (existing.bar_id ?? existing.profile ?? "top") === barId;
        const position = barPlacement(dft, barId);
        const bulk = el("div", area);
        const groups = el("div", bulk);
        const inventory = block(area, "Existing installations");
        const candidates = [];
        const inspections = await Promise.all(
          targets.map(async (t) => {
            try {
              return [t, await history.read(t.url_path)];
            } catch {
              return [t, null];
            }
          }),
        );
        for (const t of history.rows.filter((t) => t.mode !== "storage"))
          el(
            "p",
            bulk,
            t.title + " · Use Copy YAML for YAML or read-only dashboards.",
          );
        for (const [target, before] of inspections) {
          if (
            !Array.isArray(before?.views) ||
            before.strategy ||
            findSettingsCards(before).length
          ) {
            el(
              "p",
              bulk,
              target.title + " · Unsupported or unavailable. Use Copy YAML.",
            );
            continue;
          }
          const panel = el("div", groups);
          panel.hidden = true;
          const entries = [];
          before.views.forEach((view, index) => {
            const name = view.title || view.path || "View " + (index + 1);
            const url =
              "/" +
              encodeURIComponent(target.url_path) +
              "/" +
              encodeURIComponent(view.path ?? index);
            const found = [];
            dashboardCards(view, (existing, path) =>
              found.push({ existing, path }),
            );
            if (found.length) {
              const list = block(inventory, target.title + " · " + name);
              el("a", list, "Open view").href = url;
              for (const { existing, path } of found) {
                const key = existing.bar_id ?? existing.profile ?? "top";
                const same = savedPath(existing) === this.path;
                const matching = history.records.find(
                  (r) => r.target.id === target.id && r.barId === key,
                );
                el(
                  "p",
                  list,
                  (same ? dft.bars[key]?.name || key : key) +
                    " · " +
                    (same
                      ? resolve(dft, existing, 390).position
                      : "another settings dashboard") +
                    " · " +
                    (matching
                      ? recoveryStatus(matching, before)
                      : "Found in saved configuration"),
                );
                if (!selected(existing)) continue;
                button(list, "Remove installation", () =>
                  ask(
                    "Remove installation",
                    target.title +
                      " · " +
                      name +
                      ". Save a complete backup and remove this card.",
                    () =>
                      run(() => {
                        const after = clone(before);
                        const parent = path
                          .slice(0, -1)
                          .reduce((value, k) => value[k], after.views[index]);
                        if (!Array.isArray(parent))
                          throw Error(
                            "This wrapper requires manual YAML editing.",
                          );
                        parent.splice(path.at(-1), 1);
                        return execute(
                          target,
                          before,
                          after,
                          "Remove · " + name,
                          null,
                          { barId },
                        );
                      }),
                    { danger: true },
                  ),
                );
              }
            }
            const available = cardGroups(view);
            if (!available.length) {
              el(
                "p",
                panel,
                name + " · Unsupported card layout. Use Copy YAML.",
              );
              return;
            }
            const layout = block(panel, name + " · " + position);
            layout.open = true;
            let choice;
            if (found.length) {
              choice = field(
                layout,
                "Operation",
                "skip",
                () => {},
                [
                  ["skip", "Skip"],
                  ["install", "Install another copy"],
                  ...(found.some(({ path }) => path.length)
                    ? [["replace", "Replace one existing bar"]]
                    : []),
                ],
                null,
                true,
              );
            } else {
              const check = field(
                layout,
                "Install in " + name,
                false,
                () => {},
                null,
                null,
                true,
              );
              choice = {
                get value() {
                  return check.checked ? "install" : "skip";
                },
                set value(value) {
                  check.checked = value === "install";
                },
              };
            }
            const existingPicker = found.length
              ? field(
                  layout,
                  "Existing card to replace",
                  "0",
                  () => {},
                  found.map(({ existing, path }, i) => [
                    String(i),
                    (existing.bar_id ?? existing.profile ?? "top") +
                      " · " +
                      path.join(" / "),
                  ]),
                  null,
                  true,
                )
              : null;
            const locations = available.flatMap(
              ({ cards, index: section }, groupIndex) => {
                const label =
                  section == null ? "View" : "Section " + (section + 1);
                return Array.from({ length: cards.length + 1 }, (_, i) => [
                  groupIndex + ":" + i,
                  label +
                    " · " +
                    (i === cards.length ? "Append" : "Before card " + (i + 1)),
                ]);
              },
            );
            const insert = field(
              layout,
              "Inline location",
              locations[0][0],
              () => {},
              locations,
              null,
              true,
            );
            insert.closest(".field").hidden = position !== "inline";
            const legacy = JSON.stringify(view).includes(
              '"custom:bubble-card"',
            );
            if (legacy)
              el(
                "p",
                layout,
                "Bubble Card content is present. Check for legacy navigation before installing.",
              );
            entries.push({
              index,
              name,
              url,
              choice,
              existingPicker,
              found,
              insert,
            });
          });
          if (entries.length)
            button(panel, "Select all eligible views", () => {
              for (const e of entries)
                e.choice.value = e.found.length ? "skip" : "install";
            });
          candidates.push({ target, before, entries, panel });
        }
        if (!candidates.some(({ entries }) => entries.length)) {
          el(
            "p",
            bulk,
            "No editable views. Use Copy card YAML to install manually.",
          );
          return;
        }
        const targetPicker = field(
          bulk,
          "Destination dashboard",
          "",
          (value) => {
            for (const candidate of candidates)
              candidate.panel.hidden =
                value !== candidate.target.id && value !== "*";
          },
          [
            ["", "Select a dashboard"],
            ...candidates.map(({ target }) => [target.id, target.title]),
            ["*", "Multiple dashboards"],
          ],
          null,
          true,
        );
        bulk.insertBefore(targetPicker.closest(".field"), groups);
        button(
          bulk,
          "Install",
          () =>
            run(async () => {
              ready();
              const changes = [];
              for (const { target, before, entries, panel } of candidates) {
                if (panel.hidden) continue;
                const after = clone(before),
                  summary = [],
                  views = [];
                for (const entry of entries) {
                  const { index, name, choice, found, existingPicker, insert } =
                    entry;
                  const view = after.views[index];
                  if (choice.value === "skip") continue;
                  if (choice.value === "replace") {
                    const match = found[Number(existingPicker?.value)];
                    if (!match?.path.length)
                      throw Error("Choose an eligible existing card.");
                    const parent = match.path
                      .slice(0, -1)
                      .reduce((value, key) => value[key], view);
                    const key = match.path.at(-1);
                    parent[key] = { ...parent[key], ...card };
                  } else {
                    const groups = cardGroups(view);
                    if (position === "inline") {
                      const [group, index] = insert.value
                        .split(":")
                        .map(Number);
                      groups[group].cards.splice(index, 0, card);
                    } else if (position === "top")
                      groups[0].cards.unshift(card);
                    else groups.at(-1).cards.push(card);
                  }
                  views.push(view.path ?? name);
                  summary.push(
                    name +
                      " · " +
                      (choice.value === "replace"
                        ? "Replace"
                        : found.length
                          ? "Install duplicate"
                          : "Install") +
                      " · " +
                      position,
                  );
                }
                if (summary.length)
                  changes.push({ target, before, after, summary, views });
              }
              if (!changes.length)
                throw Error("Select at least one view operation.");
              ask(
                "Install on dashboard",
                changes
                  .map((c) => c.target.title + "\n" + c.summary.join("\n"))
                  .join("\n\n") +
                  "\n\nEach dashboard gets its own verified backup.",
                () =>
                  run(async () => {
                    const results = [];
                    for (const c of changes) {
                      try {
                        await execute(
                          c.target,
                          c.before,
                          c.after,
                          "Install navigation bar",
                          null,
                          { barId, views: c.views },
                        );
                        results.push(
                          c.target.title + " · Awaiting your verification",
                        );
                      } catch (e) {
                        results.push(c.target.title + " · " + e.message);
                      }
                    }
                    message.textContent = results.join("\n");
                  }),
              );
            }),
          "primary",
        );
      };
      button(
        section,
        barId ? "Install on dashboard…" : "Load recovery history",
        () => run(load),
      );
    };

    let promotion;
    if (inBars) {
      const global = this._global,
        id = this._selected,
        b = global ? dft.configure : dft.bars[id],
        name = global ? "Global Defaults" : b.name || id;
      const category = {
        bars: "configure",
        appearance: "appearance",
        lab: "motion",
      }[this._tab];
      const screen = this._screen || undefined,
        context = name + " · " + (screen || "all screens") + " · " + category;
      const functionalPage = category === "configure";
      const quick = el("div", body, undefined, "quick");
      field(
        quick,
        "Settings for screen",
        screen || "all",
        (v) => {
          this._screen = v === "all" ? null : v;
          if (this._screen) this._previewScreen = v;
          this.render();
        },
        [["all", "All screens"], ...screens],
        null,
        true,
      );
      if (!screen)
        field(
          quick,
          "Preview screen",
          this._previewScreen || "mobile",
          (v) => (this._previewScreen = v),
          screens,
          null,
          true,
        );
      this.preview = el("div", dock);
      if (category === "motion")
        this.motionLab({ body, field, button, el, dock });
      const categoryLabel =
        category === "configure" ? "configuration" : category;
      const library = block(body, "Preset Library");
      library.open = true;
      const builtIns = builtInPresets(category);
      const savedPresets = Object.entries(dft.presets).filter(
        ([, preset]) => preset.category === category,
      );
      const choices = new Map([
        ...builtIns.map((preset) => [preset.id, preset]),
        ...savedPresets,
      ]);
      this._presetSelections ??= {};
      const initial = this._presetSelections[category];
      const presetBar = el("div", library, undefined, "preset-bar");
      const select = field(
        presetBar,
        "Select preset",
        choices.has(initial) ? initial : "",
        () => {
          this._presetSelections[category] = select.value;
          if (this._tryOriginal) {
            this._tryOriginal = null;
            sample.textContent = "Preview";
          }
          updatePresetActions();
        },
        [
          ["", "Choose a preset"],
          ...builtIns.map((preset) => [
            preset.id,
            "Original Collection · " + preset.name,
          ]),
          ...savedPresets.map(([key, preset]) => [key, preset.name]),
        ],
        null,
        true,
      );
      const current = () => choices.get(select.value);
      const custom = () => Object.hasOwn(dft.presets, select.value);
      const destination = global ? null : id;
      const summary = el("p", library, "", "muted");
      const presetMenu = actionMenu(presetBar, "Manage presets");
      const newPreset = (title, suggested, values) =>
        ask(
          title,
          "Save this reusable " +
            categoryLabel +
            " preset in the draft. Use Save changes to keep it.",
          (value) => {
            const newKey = newId();
            dft.presets[newKey] = { category, name: value, ...values() };
            this._presetSelections[category] = newKey;
            changed();
          },
          { name: suggested },
        );
      const presetActions = el("div", presetBar, undefined, "preset-actions");
      button(presetActions, "Save as preset", () =>
        newPreset("Save preset", name + " " + categoryLabel, () =>
          capturePreset(dft, global ? null : b, category, screen),
        ),
      );
      const duplicatePreset = button(presetMenu, "Duplicate preset", () => {
        const preset = current();
        if (preset)
          newPreset("Duplicate preset", preset.name + " copy", () => ({
            base: clone(preset.base),
            ...(preset.screens ? { screens: clone(preset.screens) } : {}),
          }));
      });
      const editPreset = (title, text, fn, options) => {
        const preset = current(),
          presetId = select.value;
        if (!preset || !custom()) return;
        ask(
          title,
          preset.name + " · " + text,
          (value) => {
            fn(preset, presetId, value);
            changed();
          },
          options,
        );
      };
      const editing = [
        button(presetMenu, "Rename preset", () =>
          editPreset(
            "Rename preset",
            "Change its name in the draft.",
            (p, id, value) => {
              p.name = value;
            },
            { name: current()?.name || "" },
          ),
        ),
        button(presetMenu, "Update preset", () =>
          editPreset(
            "Update preset",
            "Replace its saved values with this panel’s current values.",
            (p, key) => {
              dft.presets[key] = {
                category,
                name: p.name,
                ...capturePreset(dft, global ? null : b, category, screen),
              };
            },
          ),
        ),
        button(
          presetMenu,
          "Delete preset",
          () =>
            editPreset(
              "Delete preset",
              "Remove this preset from the draft. Applied settings stay in place.",
              (p, key) => {
                delete dft.presets[key];
              },
              { danger: true },
            ),
          "danger",
        ),
      ];
      const problem = (preset) =>
        category === "configure"
          ? missingPresetButtons(dft, preset, screen)
          : [];
      const sample = button(presetActions, "Preview", () => {
        const preset = current();
        if (!preset || problem(preset).length) return;
        this._tryOriginal = this._tryOriginal
          ? null
          : { id: destination, category, preset, screen };
        sample.textContent = this._tryOriginal ? "End preview" : "Preview";
        this.drawPreview();
      });
      this._endSample = sample;
      const apply = button(
        presetActions,
        "Apply preset",
        () => {
          const preset = current();
          if (!preset || problem(preset).length) return;
          ask(
            "Apply preset",
            preset.name +
              " → " +
              name +
              " · " +
              (screen || "all screens") +
              ". Replace " +
              categoryLabel +
              " settings in the draft. " +
              (global && !functionalPage
                ? "Inheriting bars will use these defaults after you save. "
                : "") +
              "Use Save changes to persist the result.",
            () => {
              applyPanelPreset(dft, destination, category, preset, screen);
              changed();
            },
          );
        },
        "primary",
      );
      function updatePresetActions() {
        const preset = current();
        const missing = preset ? problem(preset) : [];
        sample.disabled = apply.disabled = !preset || !!missing.length;
        duplicatePreset.disabled = !preset;
        for (const action of editing) action.disabled = !custom();
        presetMenu.refresh();
        summary.textContent = missing.length
          ? "Unavailable buttons · " + missing.join(", ")
          : preset && !custom()
            ? "Built-in definition. Apply to restore its original values, or duplicate to edit."
            : "Preview temporarily. Apply edits the draft.";
      }
      updatePresetActions();
      const parent = global && !functionalPage ? dft[category] : b;
      const layers = global && !functionalPage ? dft.screenDefaults : b.screens;
      const local = screen ? layers?.[screen] || {} : parent;
      const attach = () => {
        if (screen) (layers || (b.screens ??= {}))[screen] = local;
      };
      const source = screen
        ? global
          ? "all-screen defaults"
          : "bar and global defaults"
        : global
          ? "factory defaults"
          : "global defaults";
      const base = global
        ? scopeValues(
            screen ? { appearance: dft.appearance, motion: dft.motion } : {},
            functionalPage && screen ? b : null,
          )
        : scopeValues(dft, screen ? { ...b, screens: {} } : null, screen);
      const effective = scopeValues(dft, b, screen);
      const keys = functionalPage
        ? functional
        : category === "motion"
          ? motionKeys
          : visualKeys;
      if (!global && !this.editorMode)
        promotion = (footer) => {
          const title =
            "Save " +
            {
              configure: "configuration",
              appearance: "appearance",
              motion: "motion settings",
            }[category] +
            " as global default";
          const promoteButton = button(footer, title, () =>
            ask(
              title,
              context +
                ". " +
                (screen
                  ? "Replace only the " + screen + " defaults. "
                  : "Replace defaults for all screens. ") +
                (functionalPage
                  ? "Only new or explicitly reset bars receive this starting layout."
                  : "Bars inheriting these settings will update. Local exceptions stay in place.") +
                " This saves the entire draft once, including unsaved changes.",
              async () => {
                if (this._saving || this._binding) return;
                if (functionalPage && screen) {
                  const copy = configureCopy(dft, b),
                    dest = ((dft.configure.screens ??= {})[screen] ??= {});
                  replaceKeys(dest, {}, functional);
                  const merged = blend(copy, copy.screens[screen]);
                  replaceKeys(dest, merged, functional);
                  dest.exceptions = { ...copy.exceptions };
                  for (const [pid, props] of Object.entries(
                    copy.screens[screen].exceptions || {},
                  ))
                    dest.exceptions[pid] = {
                      ...dest.exceptions[pid],
                      ...props,
                    };
                } else promote(dft, b, category, screen);
                changed();
                await this.save();
              },
              { confirm: "Save as global default" },
            ),
          );
          this.promotionButton = promoteButton;
        };
      if (functionalPage) {
        const actions = row(body);
        button(
          actions,
          "+ Create bar",
          () =>
            ask(
              "Create bar",
              "Copy Global Defaults’ starting arrangement. Appearance and motion stay linked.",
              (name) => {
                this._selected = newId();
                this._global = false;
                dft.bars[this._selected] = {
                  ...configureCopy(dft, dft.configure),
                  name,
                };
                changed();
              },
              { name: "New bar" },
            ),
          "primary",
        );
        if (!global) {
          const menu = actionMenu(quick, "Manage selected bar");
          button(menu, "Rename", () =>
            ask(
              "Rename bar",
              name + " keeps its installed card references.",
              (value) => {
                b.name = value;
                changed();
              },
              { name },
            ),
          );
          button(menu, "Duplicate", () =>
            ask(
              "Duplicate bar",
              "Copy " +
                name +
                " and its screen layouts with independent placements and the same library links.",
              (value) => {
                this._selected = newId();
                dft.bars[this._selected] = { ...copyBar(b), name: value };
                changed();
              },
              { name: name + " copy" },
            ),
          );
          button(
            menu,
            "Delete",
            async () => {
              const hass = this._hass;
              const matches = await Promise.all(
                (hass?.user?.is_admin ? await listDashboards(hass) : [])
                  .filter(
                    (t) => t.mode === "storage" && t.url_path !== vaultPath,
                  )
                  .map(async (target) => {
                    try {
                      const config = await hass.callWS(
                        dashboardRequest(target.url_path),
                      );
                      const matches = [];
                      config.views?.forEach((view, i) =>
                        dashboardCards(view, (existing) => {
                          if (
                            (existing.settings_dashboard ||
                              "floating-nav-settings") === this.path &&
                            (existing.bar_id ?? existing.profile ?? "top") ===
                              id
                          )
                            matches.push(
                              target.title +
                                " / " +
                                (view.title || view.path || i + 1),
                            );
                        }),
                      );
                      return matches;
                    } catch {
                      return [];
                    }
                  }),
              );
              const references = [...new Set(matches.flat())];
              if (!menu.isConnected) return;
              ask(
                "Delete bar",
                name +
                  " will be removed after saving. Installed cards referencing it will stop resolving." +
                  (references.length
                    ? " Manage these cards under Dashboard Installations first: " +
                      references.join(", ")
                    : " No accessible matching installations were found."),
                () => {
                  delete dft.bars[id];
                  changed();
                },
                { danger: true },
              );
            },
            "danger",
          );
          const copy = async () => {
            if (this._dirty) await this.save();
            if (
              this._dirty ||
              !Object.hasOwn(migrateSettings(this.baseline).bars, id)
            )
              return;
            try {
              const saved = findSettingsCards(
                await this._hass.callWS(dashboardRequest(this.path)),
              );
              if (
                saved.length !== 1 ||
                JSON.stringify(saved[0].settings || {}) !==
                  JSON.stringify(this.baseline)
              )
                throw Error(
                  "Settings differ from this dashboard. Check the path and reload before copying.",
                );
            } catch (error) {
              this._status = "Copy failed: " + (error.message || error);
              this.status();
              return;
            }
            const yaml = cardYaml(id, this.path);
            try {
              await navigator.clipboard.writeText(yaml);
              this._status = "Saved card YAML copied";
            } catch {
              window.prompt("Copy this card YAML", yaml);
              this._status = "Card YAML shown";
            }
            this.status();
          };
          if (!this.editorMode)
            this.copyButton = button(actions, "Copy card YAML", () =>
              this._dirty
                ? ask(
                    "Save & Copy YAML",
                    "Save all draft changes and verify them before copying " +
                      name +
                      ".",
                    copy,
                  )
                : copy(),
            );
          this.notice = el("p", body);
          dashboardTools(body, id);
        }
        el(
          "p",
          body,
          global
            ? "New bars copy this layout. Existing bars keep their arrangement."
            : "Each placement follows its shared button until you edit it here. Use spacing to group adjacent buttons.",
        );
        const pair = el("div", body, undefined, "paired");
        const spacing = fields(
          pair,
          "Button spacing",
          local,
          {
            distribution: screen
              ? (b.distribution ?? base.distribution)
              : base.distribution,
          },
          [["distribution", "Button distribution"]],
          screen ? "all-screen arrangement" : "original distribution",
          context,
          attach,
          true,
        );
        const manualControls = el(
          "div",
          spacing,
          undefined,
          "manual-positions",
        );
        const order = block(pair, "Button Order");
        order.open = true;
        if (screen && local.placements)
          groupReset(
            order,
            "Inherit button order",
            context +
              " · Resume the all-screen button list and order. Matching placements keep their exceptions.",
            () => {
              delete local.buttons;
              delete local.placements;
            },
          );
        let positions = [...(local.placements ?? b.placements ?? [])];
        const arrange = (list) => {
          attach();
          local.placements = list;
          local.buttons = list.map((p) => p.key);
          changed();
        };
        const cats = catalogNow();
        const anchors = new Map(),
          orderRows = new Map(),
          placementPanels = new Map();
        const orderedButtons = el("div", order);
        const reorder = (pid, delta) => {
          const index = positions.findIndex((place) => place.id === pid);
          if (index + delta < 0 || index + delta >= positions.length) return;
          const next = positions.slice();
          const [place] = next.splice(index, 1);
          next.splice(index + delta, 0, place);
          attach();
          positions = local.placements = next;
          local.buttons = next.map((place) => place.key);
          // Move existing editors instead of rebuilding the dashboard or closing
          // their disclosures. Stable placement IDs keep all overrides attached.
          const active = root.activeElement;
          const scrolls = [];
          for (
            let layer = this.parentNode;
            layer;
            layer = layer.parentNode || layer.host
          )
            if (layer.scrollTop) scrolls.push([layer, layer.scrollTop]);
          next.forEach(({ id }, index) => {
            const entry = orderRows.get(id);
            orderedButtons.append(entry.row);
            anchors.get(id) && manualControls.append(anchors.get(id));
            placementPanels.get(id) && details.append(placementPanels.get(id));
            const input = anchors.get(id)?.querySelector('input[type="range"]');
            if (input) {
              const configured =
                local.exceptions?.[id]?.anchorPercent ??
                (screen ? b.exceptions?.[id]?.anchorPercent : undefined) ??
                cats[next[index].key]?.anchorPercent;
              input.sync(configured ?? (100 * (index + 0.5)) / next.length);
            }
            for (const [direction, control] of entry.moves) {
              const label =
                "Move " + (index + 1) + (direction < 0 ? " up" : " down");
              control.disabled = !next[index + direction];
              control.title = label;
              control.setAttribute("aria-label", label);
            }
          });
          this.dirty();
          this.drawPreview();
          active?.focus({ preventScroll: true });
          for (const [layer, top] of scrolls) layer.scrollTop = top;
        };
        const updateAnchors = () => {
          const active = distribution.value === "manual";
          for (const area of anchors.values()) area.hidden = !active;
        };
        const distribution = pair.querySelector(
          'select[aria-label="Button distribution"]',
        );
        for (const event of ["change", "setting-reset"])
          distribution.addEventListener(event, updateAnchors);
        positions.forEach(({ key, id: pid }, i) => {
          const r = row(orderedButtons);
          const moves = [];
          orderRows.set(pid, { row: r, moves });
          const icon = el("ha-icon", r);
          icon.icon = cats[key]?.icon;

          el("span", r, cats[key]?.name || key, "grow");
          for (const [delta, icon] of [
            [-1, "up"],
            [1, "down"],
          ]) {
            const move = button(r, "Move " + (i + 1) + " " + icon, () => {
              reorder(pid, delta);
            });
            moves.push([delta, move]);
            move.disabled = !positions[i + delta];
            iconButton(move, "mdi:arrow-" + icon);
          }
          const remove = button(r, "Remove placement " + (i + 1), () =>
            ask(
              "Remove placement",
              context +
                " · Remove " +
                (cats[key]?.name || key) +
                " at position " +
                (i + 1) +
                " only. The shared button stays available.",
              () => {
                arrange(positions.filter((p) => p.id !== pid));
              },
              { danger: true },
            ),
          );
          iconButton(remove, "mdi:minus-circle-outline");
          anchors.set(pid, el("div", manualControls));
        });
        const r = row(order),
          select = el("select", r);
        for (const [key, item] of Object.entries(cats))
          select.add(new Option(item.name || key, key));
        button(r, "Add button", () =>
          arrange([...positions, { key: select.value, id: newId() }]),
        ).disabled = !select.options.length;
        const details = block(
          body,
          "Individual button placement & settings overrides",
        );
        updateAnchors();
        positions.forEach(({ key, id: pid }, i) => {
          const shared = cats[key];
          if (!shared) return;
          const title = shared.name || key;
          const panel = block(details, title);
          placementPanels.set(pid, panel);
          panel.dataset.sectionKey = details.dataset.sectionKey + "/" + pid;
          const inherited = {
            ...buttonDefaults(effective),
            ...shared,
            ...(screen ? b.exceptions?.[pid] : {}),
          };
          const props = local.exceptions?.[pid] || {};
          const connect = () => {
            attach();
            (local.exceptions ??= {})[pid] = props;
          };
          const origin = screen
            ? "parent placement or Button Library"
            : "Button Library and bar defaults";
          const here = context + " · " + title;
          const heading = panel.querySelector("summary");
          const icon = el("ha-icon", heading);
          icon.icon = shared.icon;
          heading.insertBefore(icon, heading.firstChild);
          fields(
            anchors.get(pid),
            title,
            props,
            inherited,
            [
              [
                "anchorPercent",
                "Manual horizontal position (%)",
                (100 * (i + 0.5)) / positions.length,
              ],
            ],
            origin,
            here,
            connect,
            true,
          );
          fields(
            panel,
            "Placement",
            props,
            inherited,
            [
              ["buttonWeight", "Relative button width", 1],
              ["spaceBefore", "Space before (px)", 0],
              ["spaceAfter", "Space after (px)", 0],
              ["offsetX", "Horizontal adjustment (px)", 0],
              ["offsetY", "Vertical adjustment (px)", 0],
            ],
            origin,
            here,
            connect,
            true,
          );
          fields(
            panel,
            "Button appearance",
            props,
            inherited,
            [
              ["name", "Label", key],
              ["icon", "Icon", "mdi:gesture-tap"],
              ["show_name", "Show label", false],
              ...basicStyles,
            ],
            origin,
            here,
            connect,
          );
          themes(panel, props, inherited, origin, here, connect);
          buttonEditor(
            panel,
            clone({ ...inherited, ...props }),
            props,
            (k, v) => {
              connect();
              props[k] = v;
            },
            pid,
            inherited,
            here,
          );
          const advanced = block(panel, "Advanced placement JSON");
          const json = el("textarea", advanced);
          json.rows = 4;
          const protectedKeys = [
            "entity",
            "entityRegistryId",
            "doorEntity",
            "doorRegistryId",
            "visibleWhen",
            "tap_action",
            "hold_action",
            "double_tap_action",
          ];
          const editable = () =>
            Object.fromEntries(
              Object.entries(props).filter(([k]) => !protectedKeys.includes(k)),
            );
          const updateJson = () =>
            (json.value = JSON.stringify(editable(), null, 2));
          updateJson();
          panel.addEventListener("change", (e) => {
            if (!advanced.contains(e.target)) updateJson();
          });
          button(advanced, "Apply override JSON", () => {
            try {
              const value = JSON.parse(json.value);
              if (
                !value ||
                typeof value !== "object" ||
                Array.isArray(value) ||
                protectedKeys.some((k) => Object.hasOwn(value, k))
              )
                throw Error(
                  "Use the dedicated controls for entity bindings, conditions and actions.",
                );
              ask(
                "Apply override JSON",
                here + " · Replace placement styling and spacing in the draft.",
                () => {
                  connect();
                  local.exceptions[pid] = {
                    ...Object.fromEntries(
                      Object.entries(props).filter(([k]) =>
                        protectedKeys.includes(k),
                      ),
                    ),
                    ...value,
                  };
                  changed();
                },
              );
            } catch (error) {
              this._status = error.message;
              this.status();
            }
          });
        });
      } else {
        el(
          "p",
          body,
          context +
            " · Edit directly. A highlighted restore icon identifies a local value. Reset it to follow " +
            source +
            ".",
        );
        const renderFields = (title, list, open) =>
          fields(body, title, local, base, list, source, context, attach, open);
        if (category === "appearance") {
          button(quick, "Screen-size definitions", () => switchTab("settings"));
          renderFields(
            "Position & visibility",
            [
              ["position", "Position"],
              ["visible", "Visible"],
              ["align", "Horizontal alignment"],
              ["xOffset", "Horizontal offset (px)"],
              ["offset", "Vertical offset (px)"],
              ["edgeMargin", "Screen edge margin (px)"],
              ["reserveMode", "Reserve dashboard space"],
              ["reserve", "Manual reservation (px)"],
            ],
            true,
          );
          renderFields(
            "Dimensions & spacing",
            visualFields.filter(([k]) =>
              [
                "widthMode",
                "width",
                "height",
                "padding",
                "gap",
                "blur",
              ].includes(k),
            ),
            true,
          );
          renderFields("Borders & corners", [
            ["borderWidth", "Border thickness (px)"],
            ...extraFields.filter(([k]) => edges.includes(k)),
            ["radius", "Corner radius (px)"],
            ...extraFields.filter(([k]) => corners.includes(k)),
          ]);
          renderFields("Button defaults", [
            ["buttonWidth", "Button width (px, 0 = auto)", 0],
            ["showLabels", "Show labels"],
            ["buttonBackground", "Fill button backgrounds", false],
            ["transparentButtons", "Keep all buttons transparent", false],
            ...basicStyles.filter(([k]) => k !== "show_background"),
          ]);
          themes(body, local, base, source, context, attach, true);
        } else {
          const patterns = ["hideEasing", "showEasing"];
          renderFields(
            "Motion settings",
            visualFields.filter(
              ([key]) => motionKeys.includes(key) && !patterns.includes(key),
            ),
            true,
          );
          renderFields(
            "Animation speed patterns",
            visualFields.filter(([key]) => patterns.includes(key)),
            true,
          );
        }
      }

      if (screen) {
        const tools = block(body, "Screen tools");
        const from = field(
          tools,
          "Source screen",
          screens.find((s) => s !== screen),
          () => {},
          screens.filter((s) => s !== screen),
          null,
          true,
        );
        button(tools, "Copy screen settings", () =>
          ask(
            "Copy screen settings",
            context +
              " · Replace this screen’s " +
              category +
              " exceptions with those from " +
              from.value +
              ".",
            () => {
              attach();
              replaceKeys(local, layers?.[from.value] || {}, keys);
              changed();
            },
          ),
        );
        groupReset(
          tools,
          "Reset this screen",
          context +
            " · Remove this screen’s " +
            category +
            " exceptions and follow all-screen rules.",
          () => replaceKeys(local, {}, keys),
        );
      }
      groupReset(
        footer,
        "Reset " + category + " settings",
        name +
          " · All screens. " +
          (functionalPage
            ? global
              ? "Restore the starter button arrangement."
              : "Replace the arrangement and placement exceptions with a copy of Global Defaults."
            : "Clear " +
              category +
              " exceptions and follow " +
              (global ? "factory" : "global") +
              " defaults."),
        () => {
          const start = functionalPage
            ? global
              ? migrateSettings({ buttons: dft.buttons }).configure
              : configureCopy(dft, dft.configure)
            : {};
          replaceKeys(parent, start, keys);
          for (const s of screens) {
            if (layers?.[s] || start.screens?.[s])
              replaceKeys(
                ((global && !functionalPage
                  ? dft.screenDefaults
                  : (b.screens ??= {}))[s] ??= {}),
                start.screens?.[s] || {},
                keys,
              );
          }
        },
      );
    } else if (this._tab === "buttons") {
      const top = row(body);
      el("h3", top, "Shared buttons", "grow");
      button(
        top,
        "+ New button",

        () =>
          ask(
            "Create button",
            "Add a reusable definition to the Button Library.",
            (name) => {
              const id = newId();
              this.draft.buttons[id] = {
                name,
                icon: "mdi:gesture-tap",
                tap_action: { action: "none" },
              };
              this._button = id;
              this.dirty();
              this.render();
            },
            { name: "New button" },
          ),
        "primary",
      );
      const cats = catalogNow(),
        keys = Object.keys(cats);
      if (!keys.includes(this._button)) this._button = keys[0];
      if (keys.length) {
        const library = el("div", body, undefined, "library-picker");
        const id = this._button,
          cur = cats[id];
        const libraryActions = actionMenu(top, "Manage selected button");
        this.preview = el("div", dock);
        const pick = button(library, (cur.name || id) + " ▾", () => {
          const menu = el("dialog", root, undefined, "button-picker");
          menu.setAttribute("aria-label", "Select button");
          menu.onclose = () => menu.remove();
          el("h3", menu, "Select button");
          const search = field(
            menu,
            "Search buttons",
            "",
            () => {},
            null,
            null,
            true,
          );
          const results = el("div", menu, undefined, "picker-results");
          const filter = () => {
            results.replaceChildren();
            for (const k of keys) {
              const item = cats[k];
              if (
                ![item.name, item.icon, item.entity, k]
                  .join(" ")
                  .toLowerCase()
                  .includes(search.value.toLowerCase().trim())
              )
                continue;
              const opt = button(results, item.name || k, () => {
                menu.close();
                this._button = k;
                this.render();
              });
              const icon = el("ha-icon", opt);
              icon.icon = item.icon;
              opt.prepend(icon);
              opt.setAttribute("aria-selected", String(id === k));
            }
            if (!results.children.length)
              el("p", results, "No matching buttons");
          };
          search.oninput = filter;
          search.onkeydown = (e) => {
            if (e.key === "Enter") results.querySelector("button")?.click();
            if (e.key === "ArrowDown") {
              e.preventDefault();
              results.querySelector("button")?.focus();
            }
          };
          results.addEventListener("keydown", (event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const options = [...results.querySelectorAll("button")];
            const next =
              options.indexOf(event.target) +
              (event.key === "ArrowDown" ? 1 : -1);
            (options[next] || (next < 0 ? search : options.at(-1)))?.focus();
          });
          filter();
          button(menu, "Cancel", () => menu.close());
          dismissOnBackdrop(menu);
          menu.showModal();
          search.focus({ preventScroll: true });
        });
        pick.setAttribute("aria-label", "Select button");
        pick.setAttribute("aria-haspopup", "dialog");
        button(libraryActions, "Duplicate", () =>
          ask(
            "Duplicate button",
            "Copy " + (cur.name || id) + " as an independent library button.",
            (name) => {
              if (this._binding) return;
              const key = newId();
              this.draft.buttons[key] = {
                ...clone(catalogNow()[id]),
                name,
              };
              this._button = key;
              this.dirty();
              this.render();
            },
            { name: (cur.name || id) + " copy" },
          ),
        );
        el(
          "p",
          body,
          "Editing a shared button. Changes apply wherever this button is used. Set exceptions in Nav Bars → Configure.",
        );
        const basics = el("div", body, undefined, "fields");

        const local = this.draft.buttons[id] || {};
        const write = (k, v) => {
          this.draft.buttons[id] ??= local;
          this.draft.buttons[id][k] = v;
        };

        button(libraryActions, "Rename", () =>
          ask(
            "Rename button",
            "Update " + (cur.name || id) + " wherever its label is inherited.",
            (name) => {
              write("name", name);
              changed();
            },
            { name: cur.name || id },
          ),
        );
        field(basics, "Icon", cur.icon || "", (v) => write("icon", v));
        field(basics, "Entity ID", cur.entity || "", async (v) => {
          write("entity", v);
          write("entityRegistryId", v ? "unresolved" : "");
          if (v && this._hass) {
            this._binding = (this._binding || 0) + 1;
            this.status();
            const draft = this.draft;
            try {
              const entries = await registryEntries(this._hass);
              const match = entries.find((e) => e.entity_id === v && e.id);
              if (this.draft === draft && draft.buttons[id]?.entity === v) {
                if (match) {
                  write("entityRegistryId", match.id);
                  this.dirty();
                } else {
                  this._status =
                    "Entity registry binding unavailable; device actions disabled until resolved.";
                  this.status();
                }
              }
            } finally {
              this._binding--;
              this.status();
            }
          }
        });
        const dl = el("datalist", body);
        dl.id = "fnb-entities";
        if (!customElements.get("ha-selector"))
          for (const [key, state] of Object.entries(this._hass?.states || {})) {
            const o = el("option", dl, state.attributes?.friendly_name);
            o.value = key;
          }
        el(
          "p",
          body,
          "Registry association · " + (cur.entityRegistryId || "None"),
          "muted",
        );
        highlightEditor(basics, cur, write);

        const base = {
          ...buttonDefaults(scopeValues(dft)),
          ...DEFAULTS.buttons[id],
        };
        const attach = () => (dft.buttons[id] ??= local);
        fields(
          body,
          "Button appearance",
          local,
          base,
          [
            ["show_name", "Show label", false],
            ...basicStyles,
            ["buttonWeight", "Relative button width", 1],
          ],
          "bar or factory defaults",
          cur.name || id,
          attach,
        );
        themes(
          body,
          local,
          base,
          "bar or factory defaults",
          cur.name || id,
          attach,
        );
        buttonEditor(
          body,
          clone(cur),
          local,
          write,
          id,
          DEFAULTS.buttons[id] || {},
          cur.name || id,
        );
        this.drawPreview();
        button(
          libraryActions,
          "Delete button",
          () => {
            const used = [
              ["Global Defaults", dft.configure],
              ...Object.entries(dft.bars),
            ]
              .filter(([, b]) =>
                [b, ...Object.values(b.screens || {})].some(
                  (s) =>
                    s.buttons?.includes(id) ||
                    Object.hasOwn(s.buttonOverrides || {}, id),
                ),
              )
              .map(([k, b]) => b.name || k);

            ask(
              "Delete button",
              "Remove " +
                (cur.name || id) +
                " from the Button Library and delete its placements and exceptions. " +
                (used.length
                  ? "Affected layouts — " + used.join(", ")
                  : "No layouts reference it."),
              () => {
                dft.buttons[id] = null;
                for (const b of [dft.configure, ...Object.values(dft.bars)]) {
                  const layers = [b, ...Object.values(b.screens || {})];
                  const ids = layers
                    .flatMap((layer) => layer.placements || [])
                    .filter((p) => p.key === id)
                    .map((p) => p.id);
                  for (const layer of layers) {
                    if (layer.placements)
                      layer.placements = layer.placements.filter(
                        (p) => p.key !== id,
                      );
                    if (layer.exceptions)
                      for (const pid of ids) delete layer.exceptions[pid];
                    if (Array.isArray(layer.buttons))
                      layer.buttons = layer.buttons.filter((k) => k !== id);
                    if (layer.buttonOverrides) delete layer.buttonOverrides[id];
                  }
                }
                this._conditionCache?.delete(id);
                this._button = null;
                this.dirty();
                this.render();
              },
              { danger: true },
            );
          },
          "danger",
        );
      }
    } else if (this._tab === "settings") {
      dock.remove();
      el("h3", body, "Application Settings");
      el(
        "p",
        body,
        "Screen widths use the browser viewport in CSS pixels. These limits apply to all bars, previews and visibility rules after saving.",
      );
      const bp = dft.breakpoints;
      const grid = el("div", body, undefined, "fields");
      const note = el("p", body);
      const explain = () =>
        (note.textContent =
          "Mobile through " +
          bp.mobileMax +
          " px · Tablet " +
          (+bp.mobileMax + 1) +
          "–" +
          bp.tabletMax +
          " px · Desktop from " +
          (+bp.tabletMax + 1) +
          " px");
      for (const [k, label] of [
        ["mobileMax", "Mobile maximum (px)"],
        ["tabletMax", "Tablet maximum (px)"],
      ]) {
        const input = field(
          grid,
          label,
          +bp[k],
          (v) => {
            const next = { ...bp, [k]: v };
            if (
              !Number.isInteger(v) ||
              next.mobileMax < 240 ||
              next.mobileMax > 3000 ||
              next.tabletMax > 6000 ||
              +next.tabletMax <= +next.mobileMax
            ) {
              input.value = bp[k];
              note.textContent =
                "Enter whole pixels. Mobile must be 240–3000 and tablet must be higher, up to 6000.";
              return;
            }
            bp[k] = v;
            explain();
            this.dirty();
          },
          null,
          null,
          true,
        );
      }
      explain();
      groupReset(
        body,
        "Restore screen defaults",
        "All bars will use mobile through 767 px, tablet through 1023 px and desktop above that.",
        () => (dft.breakpoints = { mobileMax: 767, tabletMax: 1023 }),
      );
    } else {
      el(
        "p",
        body,
        "Back up your bars and buttons, transfer them to another installation, or restore a previous design. Merge adds new designs without replacing existing ones. Draft actions wait for Save changes. Save actions write immediately and verify by reading back.",
      );
      const t = el("textarea", body);
      t.rows = 16;
      t.value = JSON.stringify(this.draft, null, 2);
      const upload = el("input", body);
      upload.type = "file";
      upload.accept = ".json,application/json";
      upload.setAttribute("aria-label", "Load preset or backup JSON file");
      upload.onchange = async () => {
        try {
          const file = upload.files?.[0];
          if (!file) return;
          const parsed = JSON.parse(await file.text());
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            throw Error("Settings object required");
          t.value = JSON.stringify(parsed, null, 2);
          this._status = "File loaded. Choose Merge or Restore.";
          this.status();
        } catch (e) {
          this._status = "Could not load file: " + e.message;
          this.status();
        }
      };
      const importSettings = async (merge, persist) => {
        try {
          if (this._saving || this._binding) return;
          const parsed = JSON.parse(t.value);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            throw Error("Settings object required");

          const candidate = migrateSettings(
            merge ? mergePresetSettings(this.draft, parsed) : parsed,
          );
          const { mobileMax, tabletMax } = candidate.breakpoints;
          if (
            !Number.isInteger(+mobileMax) ||
            !Number.isInteger(+tabletMax) ||
            mobileMax < 240 ||
            mobileMax > 3000 ||
            +tabletMax <= +mobileMax ||
            tabletMax > 6000
          )
            throw Error("Check the screen limits in this backup.");
          const title =
            (merge ? "Merge" : "Restore") + (persist ? " & Save" : " to draft");
          ask(
            title,
            (merge
              ? "Add missing bars and shared buttons. Existing IDs stay unchanged."
              : "Replace all bars, shared buttons and defaults. Installed references may stop resolving.") +
              (persist
                ? " Save the full result immediately and verify it."
                : " Only the draft will change."),
            async () => {
              this.draft = candidate;
              this._conditionCache?.clear();
              changed();
              if (persist) await this.save();
            },
            { danger: !merge },
          );
        } catch (e) {
          this._status = e.message;
          this.status();
        }
      };
      const section = (title) => {
        const group = el("div", body, undefined, "backup");
        el("h3", group, title);
        return group;
      };
      dashboardTools(body);
      const backup = section("Backup and export"),
        merge = section("Merge existing designs"),
        restore = section("Restore complete configuration");
      button(
        restore,
        "Restore to draft",
        () => importSettings(false, false),
        "danger",
      );
      if (!this.editorMode)
        button(
          restore,
          "Restore & Save",
          () => importSettings(false, true),
          "danger",
        );
      button(merge, "Merge into draft", () => importSettings(true, false));
      if (!this.editorMode)
        button(
          merge,
          "Merge & Save",
          () => importSettings(true, true),
          "primary",
        );
      button(backup, "Download backup", () => {
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(this.draft, null, 2)], {
            type: "application/json",
          }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = "floating-nav-settings.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      if (this.config.button_fill_recovery)
        button(
          backup,
          "Download settings before button background migration",
          () => {
            const settings = {
              ...this.config.button_fill_recovery,
              buttonFillMigration: 1,
            };
            const url = URL.createObjectURL(
              new Blob([JSON.stringify(settings, null, 2)], {
                type: "application/json",
              }),
            );
            const link = document.createElement("a");
            link.href = url;
            link.download = "floating-nav-before-backgrounds.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          },
        );
      button(backup, "Copy configuration", async () => {
        try {
          await navigator.clipboard.writeText(
            JSON.stringify(this.draft, null, 2),
          );
          this._status = "Copied settings";
        } catch {
          t.select();
          this._status = "Select and copy settings manually";
        }
        this.status();
      });
    }
    card.append(footer);
    if (!this.editorMode) {
      this.saveBtn = button(
        footer,
        "Save changes",

        () =>
          ask(
            "Save changes",
            "Save the entire draft for all bars, shared buttons and defaults. Installed cards will update.",
            () => this.save(),
          ),
        "primary",
      );
      promotion?.(footer);
      button(footer, "Reload / discard", () =>
        this._dirty
          ? ask(
              "Discard changes",
              "Discard all unsaved edits and reload saved settings.",
              () => this.reload(),
              { danger: true },
            )
          : this.reload(),
      );
    } else
      el(
        "p",
        footer,
        "Use the dashboard editor’s Save button to apply these changes.",
      );
    this.statusEl = el("div", card, undefined, "status");
    for (const d of tree.querySelectorAll("details[data-section-key]"))
      if (prior?.has(d.dataset.sectionKey))
        d.open = prior.get(d.dataset.sectionKey);
    for (const n of tree.querySelectorAll(
      "textarea,input[type=file],select:not([aria-label])",
    )) {
      const title =
        n.tagName === "SELECT"
          ? this._tab === "appearance"
            ? "Source screen"
            : "Add button"
          : "Configuration JSON or backup file";
      n.setAttribute("aria-label", title);
      const parent = n.closest("details");
      if (n.tagName === "TEXTAREA" && parent) {
        if (parent.querySelector("summary").textContent.includes("JSON"))
          info(parent.querySelector("summary"), "Configuration JSON");
        else {
          const heading = el("div", null, undefined, "heading");
          n.before(heading);
          const label = el("label", heading, "Override JSON");
          label.htmlFor = n.id ||= newId();
          info(heading, "Override JSON");
        }
        continue;
      }
      const group = el("div", null, undefined, "heading");
      n.before(group);
      const l = el(
        "label",
        group,
        n.tagName === "TEXTAREA"
          ? "Configuration JSON"
          : n.type === "file"
            ? "Load backup"
            : title,
      );
      l.htmlFor = n.id ||= newId();
      info(group, title);
    }
    // Construct disconnected, then swap once. A partial tree temporarily shrinks the
    // dashboard and lets the browser clamp its scroll offset.
    for (const menu of menus) menu.refresh();
    root.replaceChildren(tree);
    this.drawPreview(true);
    this.bindPreviewDock();
    if (prior && focused) {
      const next = root.querySelectorAll(
        "input,button,select,textarea,ha-selector",
      )[focusIndex];
      if (next?.textContent === focused.textContent)
        next.focus({ preventScroll: true });
    }
    this.restoreScroll(scrolls);
    this.restoreSessionScroll();
    this._updateDock?.();
    this.status();
    this.rememberSession();
  }
  restoreSessionScroll() {
    if (!this._restorePositions || !this.isConnected) return;
    const positions = new Map(this._restorePositions);
    this._restorePositions = null;
    for (const [layer, key] of editorScrollKeys(this))
      if (positions.has(key)) layer.scrollTop = positions.get(key);
  }
  unbindPreviewDock() {
    cancelAnimationFrame(this._dockFrame);
    cancelAnimationFrame(this._sessionFrame);
    this._dockAbort?.abort();
    this._dockAbort = null;
    this._previewObserver?.disconnect();
    this._previewObserver = null;
    this._updateDock = null;
  }
  bindPreviewDock() {
    this.unbindPreviewDock();
    const dock = this.shadowRoot.querySelector(".preview-dock"),
      card = this.shadowRoot.querySelector("ha-card");
    if (!this.isConnected || !card) return;
    const abort = this._dockAbort = new AbortController();
    const options = { signal: abort.signal, passive: true };
    const ancestors = editorAncestors(this);
    let shift = 0;
    dock?.style.removeProperty("--preview-shift");
    // Translate the in-flow preview within its card. Unlike CSS sticky it
    // doesn't choose a non-scrolling overflow:hidden HA wrapper as its root.
    const update = this._updateDock = () => {
      if (!dock?.isConnected || !dock.children.length) return;
      let top = 0, bottom = window.visualViewport?.height || innerHeight;
      for (const layer of ancestors) {
        if (layer === document.body || layer === document.documentElement) continue;
        if (/auto|scroll|overlay|hidden|clip/.test(getComputedStyle(layer).overflowY)) {
          const r = layer.getBoundingClientRect();
          top = Math.max(top, r.top + layer.clientTop);
          bottom = Math.min(bottom, r.top + layer.clientTop + layer.clientHeight);
        }
        // HA headers can overlay the dashboard rather than its scroll owner.
        const header = layer.shadowRoot?.querySelector("app-header,ha-top-app-bar-fixed");
        if (header) {
          const r = header.getBoundingClientRect();
          if (r.top <= top + 1 && r.bottom > top) top = r.bottom;
        }
      }
      dock.style.setProperty("--preview-limit", Math.max(0, (bottom-top)*.45) + "px");
      const rect = dock.getBoundingClientRect();
      const naturalTop = rect.top - shift;
      shift = Math.max(0, Math.min(top - naturalTop, card.getBoundingClientRect().bottom -
        naturalTop - rect.height));
      dock.style.setProperty("--preview-shift", shift + "px");
      dock.toggleAttribute("data-stuck", shift > 0);
      card.style.setProperty("--preview-clearance", shift > 0 ? rect.height + 8 + "px" : "0px");
    };
    const checkpoint = () => {
      update();
      // Coalesce scroll/disclosure checkpoints to one write per frame.
      cancelAnimationFrame(this._sessionFrame);
      this._sessionFrame = requestAnimationFrame(() => this.rememberSession());
    };
    for (const layer of editorScrollOwners(this))
      layer.addEventListener("scroll", checkpoint, options);
    window.addEventListener("scroll", checkpoint, options);
    window.addEventListener("resize", update, options);
    window.visualViewport?.addEventListener("resize", update, options);
    window.visualViewport?.addEventListener("scroll", update, options);
    this.shadowRoot.addEventListener("toggle", checkpoint, {...options, capture:true});
    this.shadowRoot.addEventListener("change", checkpoint, options);
    if (typeof ResizeObserver !== "undefined") {
      this._previewObserver = new ResizeObserver(() => {
        cancelAnimationFrame(this._dockFrame);
        this._dockFrame = requestAnimationFrame(update);
      });
      this._previewObserver.observe(card);
      if (dock) this._previewObserver.observe(dock);
      for (const layer of editorScrollOwners(this))
        if (layer !== document.scrollingElement) this._previewObserver.observe(layer);
    }
    update();
  }
  syncRepeat() {
    if (!this.repeatButton) return;
    const label = this._repeat
      ? "Stop repeating animation"
      : "Repeat animation";
    this.repeatButton.setAttribute("aria-pressed", String(!!this._repeat));
    this.repeatButton.setAttribute("aria-label", label);
    this.repeatButton.title = label;
    this.repeatButton.querySelector("ha-icon").icon = this._repeat
      ? "mdi:stop"
      : "mdi:repeat";
  }
  stopLab() {
    this._cycleToken = null;
    clearTimeout(this._cycleTimer);
    clearTimeout(this._repeatTimer);
    this._repeat = false;
    this.syncRepeat();
    this.lab?.dispose();
    this.lab = null;
    for (const animation of this._comparison || []) animation.cancel();
    this._comparison = [];
  }
  cycle() {
    const o = this.labOptions, lab = this.lab;
    if (!lab || scrollMode(o) === "always") return;
    clearTimeout(this._cycleTimer);
    clearTimeout(this._repeatTimer);
    lab.reset();
    const bar = this.preview?.querySelector(".preview");
    if (bar) {
      bar.style.transition = "none";
      // Flush the visible initial state. The shared paint function restores
      // the configured hide/return transition on the next state change.
      bar.getBoundingClientRect();
    }
    // Draw the visible start frame before changing CSS transition targets.
    // A frame boundary (not a guessed delay) ensures repeated play works.
    const cycle = this._cycleToken = Symbol();
    const current = () => this.lab === lab && this._cycleToken === cycle;
    requestAnimationFrame(() => {
      if (!current()) return;
      requestAnimationFrame(() => {
        if (!current()) return;
        lab.show(true);
        this._cycleTimer = setTimeout(() => {
          if (!current()) return;
          lab.show(false);
          if (this._repeat)
            this._repeatTimer = setTimeout(() => {
              if (current()) this.cycle();
            }, o.showMs);
        }, o.hideMs + o.idleMs);
      });
    });
  }

  motionLab({ body, field, button, el, dock }) {
    const demo = el("details", body);
    el("summary", demo, "Compare animation speed patterns");
    demo.className = "pattern-demo";
    const markers = speedPatterns.map(([pattern, label]) => {
      const line = el("div", demo);
      el("span", line, label);
      const track = el("div", line, undefined, "pattern-track");
      const marker = el("i", track);
      return [marker, pattern];
    });
    el(
      "p",
      demo,
      "Each dot uses the draft’s hide duration, return delay and return duration. Compare how the speed patterns move over the same distance.",
    );
    const comparison = el("p", demo);
    comparison.setAttribute("role", "status");
    button(demo, "Play comparison", () => {
      for (const animation of this._comparison) animation.cancel();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        comparison.textContent =
          "Movement is disabled by your reduced-motion preference.";
        return;
      }
      const { hideMs, idleMs, showMs } = this.labOptions || {};
      const total = hideMs + idleMs + showMs;
      if (!total || (!hideMs && !showMs)) {
        comparison.textContent =
          "Set a hide or return duration above zero to compare movement.";
        return;
      }
      comparison.textContent = "";
      const start = document.timeline.currentTime;
      this._comparison = markers.map(([marker, easing]) => {
        const end =
          "translateX(" +
          Math.max(0, marker.parentElement.clientWidth - marker.offsetWidth) +
          "px)";
        const frames = [
          { transform: "translateX(0)", offset: 0, easing },
          { transform: end, offset: hideMs / total },
          { transform: end, offset: (hideMs + idleMs) / total, easing },
          { transform: "translateX(0)", offset: 1 },
        ];
        const animation = marker.animate(frames, { duration: total });
        animation.startTime = start;
        return animation;
      });
    });
    const controls = body.querySelector(".quick");
    field(
      controls,
      "Preview position",
      this._labPosition || "saved",
      (v) => {
        this._labPosition = v;
      },
      ["saved", "top", "bottom", "inline"],
      null,
      true,
    );
    el(
      "p",
      body,
      "Position only affects this simulation. Motion changes below edit the selected draft scope. Inline and always-visible bars remain visible.",
    );

    const tools = el("div", dock, undefined, "transport");
    tools.setAttribute("role", "group");
    tools.setAttribute("aria-label", "Simulation only");
    const symbols = [
      "eye-off-outline",
      "eye-outline",
      "play",
      "arrow-down",
      "arrow-up",
      "stop",
      "repeat",
      "restore",
    ];
    for (const [label, fn] of [
      [
        "Test hide",
        () => {
          this.lab.reset();
          this.lab.show(true);
        },
      ],
      ["Test return", () => this.lab.reset()],
      ["Play animation", () => this.cycle()],
      ["Scroll down", () => this.lab.scroll(101)],
      ["Scroll up", () => this.lab.scroll(-101)],
      [
        "Stop scrolling",
        () => {
          if (this.lab.hidden && this.lab.options.mode === "idle")
            this.lab.scroll(1);
        },
      ],
      [
        "Repeat animation",
        () => {
          if (this._repeat) {
            this.drawPreview(true);
            return;
          }
          this._repeat = true;
          this.syncRepeat();
          this.cycle();
        },
      ],
      ["Reset to visible", () => this.drawPreview(true)],
    ]) {
      const control = button(tools, label, () => {
        if (this.lab && this.lab.options.mode !== "always") {
          if (label !== "Repeat animation") {
            this._cycleToken = null;
            clearTimeout(this._repeatTimer);
            clearTimeout(this._cycleTimer);
            this._repeat = false;
            this.syncRepeat();
          }
          fn();
        }
      });
      const symbol = symbols.shift();
      if (label === "Play animation") {
        control.classList.add("primary", "play-animation");
      } else iconButton(control, "mdi:" + symbol);
      if (label === "Repeat animation") {
        this.repeatButton = control;
        this.syncRepeat();
      }

    }
    const simulator = el("div", body);
    simulator.style.cssText =
      "height:128px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--line);border-radius:12px;padding:12px";
    for (let i = 1; i <= 15; i++)
      el("p", simulator, "Simulated dashboard · " + i);
    let y = 0;
    simulator.onscroll = () => {
      this._cycleToken = null;
      clearTimeout(this._cycleTimer);
      clearTimeout(this._repeatTimer);
      this._repeat = false;
      this.syncRepeat();
      this.lab?.scroll(simulator.scrollTop - y);
      y = simulator.scrollTop;
    };
  }
  drawPreview(force = false) {
    if (!this.preview?.isConnected || !this.draft) return;
    const trial = this._tryOriginal,
      draft = trial ? clone(this.draft) : this.draft;
    if (trial)
      applyPanelPreset(
        draft,
        trial.id,
        trial.category,
        trial.preset,
        trial.screen,
      );
    const bp = draft.breakpoints || {},
      screen = this._previewScreen || "mobile";

    const w = screenWidth(bp, screen);
    const o =
        this._tab === "buttons"
          ? resolve(
              {
                ...draft,
                screenDefaults: {},
                bars: { library: { buttons: [], position: "inline" } },
              },
              { bar_id: "library" },
              w,
            )
          : resolve(
              this._global
                ? { ...draft, bars: { template: draft.configure } }
                : draft,
              { bar_id: this._global ? "template" : this._selected },
              w,
            ),
      dark = isDark(this._hass, this._theme);
    if (
      this._tab === "lab" &&
      this._labPosition &&
      this._labPosition !== "saved"
    ) {
      o.position = this._labPosition;
      o.scrollMode = scopeValues(
        draft,
        this._global ? draft.configure : draft.bars[this._selected],
        screen,
      ).scrollMode;
    }
    const box = this.preview;
    const libraryButton = this._tab === "buttons" ? catalog(draft)[this._button] : null;
    this._previewEntities = [...new Set([...o.items, ...(libraryButton ? [libraryButton] : [])]
      .flatMap((b) => [b.entity, b.doorEntity]).filter(Boolean))];
    const signature = JSON.stringify([o, dark, this._tab, !!trial, libraryButton,
      libraryButton?.doorEntity && this._hass?.states?.[libraryButton.doorEntity]?.state,
      o.items.map((b) => [buttonState(b, this._hass?.states || {}),
        b.doorEntity && this._hass?.states?.[b.doorEntity]?.state])]);
    if (!force && this._paintedPreview === box && this._previewSignature === signature) return;
    this._paintedPreview = box;
    this._previewSignature = signature;
    this.stopLab();
    // Keep a stable stylesheet node rather than remove/reinsert it during
    // mobile foregrounding. CSSOM and icon nodes stay attached to this preview.
    let style = box.querySelector(":scope > style");
    if (!style) { style = document.createElement("style"); box.append(style); }
    for (const child of [...box.children]) if (child !== style) child.remove();
    box.style.cssText =
      "overflow:hidden;padding:8px 0;border-radius:10px;background:" +
      (dark ? "#202429;color:white" : "#eef2f6;color:#223344");
    const make = (p, tag, cls, text) => {
      const el = document.createElement(tag);
      el.className = cls;
      if (text) el.textContent = text;
      p.append(el);
      return el;
    };
    let css =
      "@keyframes fnb-spin{to{transform:rotate(360deg)}}" +
      "@media(prefers-reduced-motion:reduce){.preview-item ha-icon{animation:none!important}}";
    const item = (parent, b, state, i) => {
      const node = make(parent, "div", "preview-item item-" + i);
      node.inert = true;
      css += buttonStyle(
        b,
        o,
        dark,
        state,
        ".preview-item.item-" + i,
        this._hass?.states,
      );
      make(node, "ha-icon", "").icon = b.icon || "mdi:gesture-tap";
      if (b.show_name ?? o.showLabels) make(node, "span", "", b.name || b.key);
    };
    if (this._tab === "buttons") {
      const sample = make(box, "div", "sample"),
        b = libraryButton;
      if (!b) return;
      ["inactive", "active", "unavailable"].forEach((state, i) => {
        const col = make(sample, "div", "", state);
        item(
          col,
          {
            ...buttonDefaults(o),
            ...b,
            offsetX: 0,
            offsetY: 0,
            anchorPercent: null,
            spaceBefore: 0,
            spaceAfter: 0,
          },
          state,
          i,
        );
      });
      style.textContent = css;
      this._updateDock?.();
      return;
    }
    const note = make(
      box,
      "div",
      "",
      o.visible === false
        ? "Hidden on this screen"
        : [
            trial ? "Preset preview" : "Draft",
            screen,
            o.position,
            scrollMode(o),
          ].join(" · "),
    );
    if (o.visible === false) {
      style.textContent = css;
      this.labOptions = o;
      for (const control of this.shadowRoot.querySelectorAll(".transport button"))
        control.disabled = true;
      this._updateDock?.();
      return;
    }
    const bar = make(box, "div", "preview");
    const paint = (hidden) => {
      styleBar(bar, o, dark, false, hidden);
      bar.inert = true;
      bar.style.pointerEvents = "none";
    };
    paint(false);
    bar.style.justifyContent =
      o.distribution === "manual" ? "start" : o.distribution;
    bar.style.gap = o.gap + "px";
    bar.style.minHeight = o.height
      ? "0"
      : o.buttonHeight + 2 * o.padding + o.borderTop + o.borderBottom + "px";
    o.items.forEach((b, i) =>
      item(bar, b, buttonState(b, this._hass?.states || {}), i),
    );
    style.textContent = css;
    const rects = [...bar.children]
      .map((n) => n.getBoundingClientRect())
      .sort((a, b) => a.left - b.left);
    if (
      rects.some((r, i) => i && r.left < rects[i - 1].right - 1) ||
      (o.height &&
        o.height <
          o.buttonHeight + o.padding * 2 + o.borderTop + o.borderBottom)
    )
      note.textContent += " · Check button overlap or height";
    this.labOptions = o;
    this.lab = new VisibilityController(paint);
    this.lab.configure(o);
    for (const control of this.shadowRoot.querySelectorAll(".transport button"))
      control.disabled = scrollMode(o) === "always";
    this._updateDock?.();
  }
}
class FloatingNavSettingsEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.panel = document.createElement("floating-nav-settings");
    this.panel.editorMode = true;
    this.panel.emitDraft = () => {
      rememberButtonFillRecovery(
        this.config,
        this.config.settings,
        this.panel.draft,
      );
      this.config.settings = clone(this.panel.draft);
      this.dispatchEvent(
        new CustomEvent("config-changed", {
          detail: { config: clone(this.config) },
          bubbles: true,
          composed: true,
        }),
      );
    };
    this.shadowRoot.append(this.panel);
  }
  setConfig(c) {
    this.config = clone(c);
    if (
      !this.panel.draft ||
      JSON.stringify(this.panel.draft) !== JSON.stringify(c.settings)
    ) {
      this.panel._dirty = false;
      this.panel.setConfig(c);
    }
  }
  set hass(h) {
    this.panel.hass = h;
  }
}
for (const [tag, cls] of [
  ["floating-nav-bar", FloatingNavBar],
  ["floating-nav-settings", FloatingNavSettings],
  ["floating-nav-settings-editor", FloatingNavSettingsEditor],
])
  if (!customElements.get(tag)) customElements.define(tag, cls);
window.customCards = window.customCards || [];
for (const [type, name, description] of [
  [
    "floating-nav-bar",
    "Floating Nav Bar",
    "Reusable Bubble Card navigation toolbar",
  ],
  [
    "floating-nav-settings",
    "Floating Nav Bar Settings",
    "Global shared configuration editor",
  ],
])
  if (!window.customCards.some((c) => c.type === type))
    window.customCards.push({ type, name, description });
console.info("Floating Nav Bar " + VERSION);
