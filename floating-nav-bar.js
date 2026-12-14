/* Floating Nav Bar 0.2.6 — Navigation Management Center */
const VERSION = "0.2.6";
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
    buttonBackground: true,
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

function migrateSettings(input = {}) {
  const out = JSON.parse(JSON.stringify(input || {}));
  out.schemaVersion = 2;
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
  return out;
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
  const migrated = migrateSettings(settings);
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
  cards[0].settings = JSON.parse(JSON.stringify(draft));
  return next;
}
function mergePresetSettings(current, incoming) {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming))
    throw Error("Settings object required");
  const result = JSON.parse(JSON.stringify(current)),
    source = incoming.bars ? incoming : migrateSettings(incoming);
  for (const group of ["buttons", "bars"]) {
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
function previewClearance(height, pinned) {
  return pinned ? Math.max(0, Math.ceil(Number(height) || 0)) + 32 : 0;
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
    if (this.distance < threshold && !this.hidden) return;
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
        p.anchor +
        "%!important;top:50%!important;translate:-50% -50%;"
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
  const p = chooseBar(settings, config, width);
  const layers = [
    DEFAULTS.appearance,
    DEFAULTS.motion,
    settings.appearance,
    settings.motion,
    settings.screenDefaults?.[p.screen],
    p,
    config.overrides,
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
  const color = normalizeColor;
  for (const k of ["background", "darkBackground", "borderColor"])
    x[k] = color(x[k], DEFAULTS.appearance[k]);
  x.darkBorderColor = color(x.darkBorderColor, x.borderColor);
  n("darkBackgroundOpacity", 0, 1, x.backgroundOpacity);
  const buttons = catalog(settings);
  for (const overrides of [p.buttonOverrides, config.button_overrides])
    for (const [k, v] of Object.entries(overrides || {}))
      if (buttons[k]) buttons[k] = { ...buttons[k], ...v };
  x.items = (Array.isArray(x.buttons) ? x.buttons : [])
    .filter((k) => typeof k === "string" && buttons[k])
    .map((k) => ({ ...buttons[k], key: k }));
  if (x.distribution === "manual")
    x.items = x.items.map((b, i, a) => ({
      ...b,
      anchorPercent:
        typeof b.anchorPercent === "number"
          ? b.anchorPercent
          : (100 * (i + 0.5)) / a.length,
    }));
  return x;
}
function safeButton(b, states, opts, i) {
  const {
    key,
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
    css_class: "fnb-item-" + i,
    fill_width: false,
  };
  const exists =
    typeof raw.entity === "string" &&
    !!states[raw.entity] &&
    !["unknown", "unavailable"].includes(states[raw.entity].state);
  if (!exists && (raw.entity || entityRegistryId)) {
    delete out.entity;
    for (const k of ["tap_action", "hold_action", "double_tap_action"])
      if (out[k] && !["navigate", "url", "none"].includes(out[k].action))
        out[k] = { action: "none" };
    out.icon = out.icon || "mdi:alert-circle-outline";
  }
  return out;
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
  const timing = (hidden ? o.hideMs : o.showMs) + "ms " + o.easing;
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
  const icon = normalizeColor(
    theme(state + "Color"),
    normalizeColor(theme("iconColor"), dark ? "#eceff1" : "#283441"),
  );
  const bg =
    b.doorEntity && states[b.doorEntity]?.state === "on"
      ? "#efc340"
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
  return `${sel}{${placementCSS(b, manual)}box-sizing:border-box!important;display:flex;align-items:center;justify-content:center;
 width:${manual ? Math.max(32, height * weight) + "px" : "auto"}!important;min-width:${manual ? 32 : Math.min(36, height)}px!important;max-width:none!important;flex:${flex}!important;height:${height}px!important;min-height:0!important;
 padding:0 ${clamp(b.buttonPadding, 0, 30, o.buttonPadding)}px!important;
 background:${bg}!important;color:${icon}!important;opacity:${state === "unavailable" ? 0.5 : 1}!important;
 border:${clamp(b.outlineWidth, 0, 12, 0)}px solid ${normalizeColor(theme("outlineColor"), icon)}!important;border-radius:${clamp(b.buttonRadius, 0, 100, 50)}px!important}
 ${sel} ha-icon{color:${icon}!important;--mdc-icon-size:${size}px!important;width:${size}px!important;height:${size}px!important;${state === "active" && b.spinWhenActive ? "animation:fnb-spin 3s linear infinite;" : ""}}`;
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
    this._resize = () => this.update();
    window.addEventListener("resize", this._resize, { passive: true });
    this.update();
  }
  disconnectedCallback() {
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
    this.style.minHeight = fixed ? o.reserve + "px" : "0";
  }
  async update() {
    if (!this.config || !this._hass || !this.isConnected) return;
    const id = this.config.bar_id ?? this.config.profile ?? "top";
    const problem =
      this._error ||
      (!this._settings
        ? "Loading saved settings…"
        : !Object.hasOwn(migrateSettings(this._settings).bars, id) ||
            !String(id)
          ? "Bar not found. Save the bar and copy its YAML again."
          : "");
    if (problem) {
      this._run = (this._run || 0) + 1;
      this._serial = (this._serial || 0) + 1;
      this.opts = null;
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
      const button = safeButton(x, states, o, i);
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
    ["easing", "Easing"],
    ["slideDirection", "Slide direction"],
  ],
};

const buttonFields = [
  ["iconSize", "Icon size (px)", 23],
  ["show_background", "Button background", true],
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
const visualKeys = new Set([
  ...FIELD_GROUPS.appearance.map(([k]) => k),
  ...edges,
  ...corners,
  "widthMode",
  "height",
  "edgeMargin",
  "distribution",
  "buttonPadding",
  "darkBorderColor",
  "darkBackgroundOpacity",
  "borderWidth",
  "blur",
]);
function restoreAppearance(scope, all = false) {
  for (const k of visualKeys) delete scope[k];
  for (const local of Object.values(scope.buttonOverrides || {}))
    for (const [k] of [...buttonFields, ["show_name"]]) delete local[k];
  if (all)
    for (const screen of Object.values(scope.screens || {}))
      restoreAppearance(screen);
}
const help = [
  [
    /Vertical offset/,
    "Distance in pixels from the top or bottom edge of a floating bar. Increase the top offset to clear the dashboard header.",
  ],
  [
    /Reserved/,
    "Leaves layout space in the dashboard so a floating bar does not cover the first or last card. Start with the bar height in pixels.",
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
    "Select a shared shortcut or enter its catalog ID in display order. Changes to shared shortcuts affect every bar using them.",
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
  menu.addEventListener("click", () => closePopup(menu), options);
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
function showPalette(anchor, apply) {
  const menu = document.createElement("div");
  menu.className = "popup";
  menu.hidden = true;
  menu.setAttribute("popover", "auto");
  anchor.parentNode.querySelector(".popup")?.remove();
  anchor.after(menu);
  // Older clients can expose theme variables without registering the UI selector.
  const names = new Set([
    "primary",
    "accent",
    "red",
    "orange",
    "yellow",
    "green",
    "blue",
    "purple",
    "black",
    "white",
  ]);
  for (const key of getComputedStyle(anchor))
    if (/^--[a-z-]+-color$/.test(key)) names.add(key.slice(2, -6));
  for (const name of names) {
    const value = themeHex(anchor, name);
    if (!value) continue;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "palette-row";
    const swatch = document.createElement("i");
    swatch.style.background = value;
    b.append(swatch, name.replaceAll("-", " "));
    b.onclick = () => apply(name);
    menu.append(b);
  }
  openPopup(anchor, menu);
  menu.querySelector("button")?.focus();
}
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

class FloatingNavSettings extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = "bars";
    this._status = "";
  }
  setConfig(c) {
    this.config = clone(c);
    if (!this._dirty) {
      this.baseline = clone(c.settings || {});
      this.draft = migrateSettings(this.baseline);
      this.render();
    }
  }
  set hass(h) {
    const first = !this._hass;
    this._hass = h;
    if (first && this.config) this.render();
    else {
      for (const picker of this.shadowRoot.querySelectorAll("ha-selector"))
        picker.hass = h;
      if (
        this._dark !== h.themes?.darkMode &&
        this._theme !== "light" &&
        this._theme !== "dark"
      )
        this.drawPreview();
      this.status();
    }
    this._dark = h.themes?.darkMode;
    if (first) this.fitSection();
  }
  connectedCallback() {
    this.fitSection();
    if (this.config) this.render();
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
          if (
            this.isConnected &&
            customElements.get("ha-selector") &&
            !this.shadowRoot.querySelector("ha-selector")
          )
            this.render();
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
    for (const popup of this.shadowRoot.querySelectorAll(
      ".popup:not([hidden])",
    ))
      popup.cleanup?.();
    this._layoutEpoch = null;
    this._sectionCleanup?.();
    this._sectionCleanup = null;
    this.stopLab();
    this._previewObserver?.disconnect();
    this._previewObserver = null;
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
    return { settings: {} };
  }
  static getConfigElement() {
    return document.createElement("floating-nav-settings-editor");
  }
  dirty() {
    this._dirty = true;
    this._status = "Unsaved changes";
    this.status();
    if (this.editorMode) this.emitDraft?.();
  }
  status() {
    if (this.copyButton) {
      this.copyButton.textContent = this._dirty
        ? "Save & Copy YAML"
        : "Copy card YAML";
      this.copyButton.disabled =
        !!this._saving || !!this._binding || !this._hass;
      this.notice.textContent = this._dirty
        ? "Unsaved changes. Installed cards use the last saved design. " +
          this._status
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
      await hass.callWS({
        ...dashboardRequest(path, "lovelace/config/save"),
        config: next,
      });
      const verified = await hass.callWS(dashboardRequest(path));
      if (
        findSettingsCards(verified).length !== 1 ||
        JSON.stringify(findSettingsCards(verified)[0]?.settings) !==
          JSON.stringify(draft)
      )
        throw Error("Save could not be verified; reload before retrying.");
      this.baseline = draft;
      this.config.settings = clone(draft);
      this._dirty = JSON.stringify(this.draft) !== JSON.stringify(draft);
      this._status = this._dirty
        ? "Saved previous changes; newer edits unsaved"
        : "Saved and verified";
      registry.get(path)?.refresh();
    } catch (e) {
      this._status = "Save failed: " + (e.message || e);
    } finally {
      this._saving = false;
      this.status();
    }
  }
  async reload() {
    if (this._dirty && !window.confirm("Discard unsaved changes?")) return;
    try {
      const d = await this._hass.callWS(dashboardRequest(this.path));
      const cards = findSettingsCards(d);
      if (cards.length !== 1) throw Error("Expected exactly one settings card");
      this.baseline = clone(cards[0].settings || {});
      this.draft = migrateSettings(this.baseline);
      this.config.settings = clone(this.baseline);
      this._dirty = false;
      this._status = "Reloaded saved settings";
      this.render();
    } catch (e) {
      this._status = "Reload failed: " + (e.message || e);
      this.status();
    }
  }
  render() {
    if (!this.draft) return;
    this.stopLab();
    this.preview = null;
    this.copyButton = null;
    const scrolls = [];
    for (let n = this.parentNode; n; n = n.parentNode || n.host)
      if (n.scrollTop) scrolls.push([n, n.scrollTop]);
    const focused = this.shadowRoot.activeElement,
      focusIndex = [
        ...this.shadowRoot.querySelectorAll(
          "input,button,select,textarea,ha-selector",
        ),
      ].indexOf(focused);

    const root = this.shadowRoot;
    this._previewObserver?.disconnect();
    this._previewObserver = null;
    this._selected = Object.hasOwn(this.draft.bars, this._selected)
      ? this._selected
      : Object.keys(this.draft.bars)[0];
    if (
      this._tab === "buttons" &&
      !Object.hasOwn(catalog(this.draft), this._button)
    )
      this._button = Object.keys(catalog(this.draft))[0];
    const scope =
      this._tab +
      ":" +
      (this._tab === "bars"
        ? this._selected || ""
        : this._tab === "buttons"
          ? this._button || ""
          : this._globalScope || "");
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
    root.replaceChildren();
    const el = (tag, parent, txt, cls) => {
      const n = document.createElement(tag);
      if (txt !== undefined) n.textContent = txt;
      if (cls) n.className = cls;
      parent?.append(n);
      return n;
    };
    el(
      "style",
      root,
      `:host{display:block;min-width:0;--line:var(--divider-color,#8884);--accent:var(--primary-color,#1376a5);--surface:var(--card-background-color,#fff);--quiet:var(--secondary-text-color,#687681);--touch:36px}
*{box-sizing:border-box;min-width:0}
ha-card{display:block;container-type:inline-size;overflow:visible;padding:clamp(10px,2vw,22px);line-height:1.38;background:var(--surface)}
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
.block .block{border:0;border-top:1px solid var(--line);border-radius:0;margin:4px 0 0;padding:0}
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
.colors{display:grid;grid-template-columns:minmax(80px,1fr) auto auto;gap:6px}
.colors input[type=color]{width:50px;padding:2px}
.colors ha-selector{width:76px}.colors:has(input[type=color]) ha-selector[aria-label]:not([aria-label$="named colors"]){display:none}.colors.named .fallback{grid-column:1/3;grid-row:1}.colors.named:has(.fallback) ha-selector{display:none}.colors.named ha-selector{width:auto;grid-column:1/3}
.palette-row{width:100%;text-align:left;border:0;background:transparent}
.palette-row i{display:block;width:19px;height:19px;border-radius:50%;border:1px solid var(--line)}
.popup{margin:0;padding:6px;position:fixed;max-height:min(320px,45dvh);overflow-y:auto;overscroll-behavior:contain;background:var(--surface);color:var(--primary-text-color);border:1px solid var(--line);box-shadow:0 8px 24px #0002;border-radius:12px;z-index:40}
.popup button{display:flex;gap:8px;align-items:center;width:100%;border:0;text-align:left;background:none;overflow-wrap:anywhere}
.popup button:is(:hover,[aria-selected=true],:focus){background:color-mix(in srgb,var(--accent) 12%,transparent)}
.popup small{display:block;color:var(--quiet)}
.popup ha-icon{flex:none;--mdc-icon-size:20px}
.preview-dock{position:sticky;top:var(--header-height,0px);z-index:5;background:var(--surface);padding:5px 0;max-height:43dvh;overflow:auto;border-bottom:1px solid var(--line)}
.preview-dock:empty{display:none}
.preview-dock.pinned{position:fixed;top:auto;bottom:calc(8px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);width:min(94vw,860px);padding:8px;border:1px solid var(--line);border-radius:12px;box-shadow:0 4px 20px #0004;z-index:20}
.preview{display:flex;align-items:center;overflow:visible}
.preview-item{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:4px;overflow:hidden;font-size:11px}
.sample{display:flex;justify-content:space-evenly;gap:6px;padding:4px 2px}.sample>div{display:grid;justify-items:center;gap:5px;font-size:12px}
.bar-tools{gap:8px;flex-wrap:wrap}.bar-tools .field{flex:1 1 130px;margin:0}.bar-tools .field:first-child{flex-grow:2}
.preview-dock>.bar-tools{flex-wrap:nowrap;margin-bottom:5px}
.preview-dock .field{max-width:none}
.preview-dock .field{display:flex;align-items:center;gap:2px}
.preview-dock .heading{order:1}.preview-dock .heading label{position:absolute;clip-path:inset(100%);height:1px;width:1px;overflow:hidden}
.preview-dock .heading .info{min-width:28px}
.preview-dock>.bar-tools{justify-content:center}
.preview-dock .field:first-child{max-width:480px}
.preview-dock .field:nth-child(2),.preview-dock .field:only-of-type{max-width:285px}
.preview-dock>div:not(.bar-tools)>div:first-of-type:not(.sample){font-size:13px;padding:0 10px 5px}
.quick{display:flex;align-items:end;flex-wrap:wrap;gap:5px 14px;margin:5px 0 12px}.quick>.field{flex:1 1 200px}.quick .row{align-items:end}.quick .row .field{margin:0}
.scope:has(button[hidden]):has(.muted:empty){display:none}
.row>select{flex:1}
@container(min-width:650px){.field input[type=range]+input[type=number]{width:100%}.quick>.field{max-width:360px}.quick .row:last-child{margin-left:auto}}
@container(max-width:530px){.preview-dock .field:first-child:only-of-type{flex-basis:120px}.preview-dock .field:first-child:not(:only-of-type){flex:1.4 1 115px}.preview-dock .field:nth-child(2){flex:1 1 95px}.preview-dock select{padding-inline:3px}.quick{gap:2px 8px}.quick>.field{flex-basis:120px}.quick .row:last-child{width:100%;justify-content:space-between}}

.transport{gap:4px;justify-content:flex-start;flex-wrap:wrap;margin:8px 0}
.transport button{padding:5px;min-width:36px;--mdc-icon-size:21px}
.transport button:nth-child(4){margin-left:8px}
.backup{border-top:1px solid var(--line);padding:12px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.backup h3{flex-basis:100%}
@container(min-width:650px){.paired{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:16px}.gestures{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));column-gap:16px;align-items:start}.gestures>.block{border-top:0}.backup h3{flex:1}.field:has(input[type=range]){display:grid;grid-template-columns:minmax(0,1fr) 76px;gap:4px 8px}.field:has(input[type=range])>:is(.heading,.scope,.muted){grid-column:1/-1}}
@container(max-width:530px){.block{padding-inline:9px}.segments{gap:2px}.segments button{padding-inline:7px}.segments.main button,.segments.sub button{flex:1;white-space:normal;align-self:stretch}.transport{display:grid;grid-template-columns:repeat(4,1fr)}.transport button:nth-child(4){margin:0}.row{gap:6px}.bar-tools{gap:5px}.preview-dock>.bar-tools{flex-wrap:wrap}.colors{gap:4px}}
@media(pointer:coarse){:host{--touch:44px}.info,.scope button{min-height:36px}.info{min-width:34px}}
@media(prefers-reduced-motion:reduce){.preview{transition:none!important;transform:var(--base-transform)!important}}
`,
    );
    const card = el("ha-card", root),
      head = el("div", card, undefined, "row");
    el("h2", head, "Floating Nav Bar");
    el("span", head, "v" + VERSION, "muted");
    const tabs = el("nav", card, undefined, "segments main");
    tabs.setAttribute("aria-label", "Management center");
    const button = (p, t, fn, cls) => {
      const b = el("button", p, t, cls);
      b.type = "button";
      b.onclick = fn;
      return b;
    };
    const inBars = ["bars", "lab", "global"].includes(this._tab);
    const switchTab = (id) => {
      this._tab = id;
      this.render();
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
    nav(tabs, this._barPage || "bars", "Navigation Bars", inBars);
    nav(tabs, "buttons", "Button Library", this._tab === "buttons");
    nav(tabs, "advanced", "Backup & Restore", this._tab === "advanced");
    if (inBars) {
      const sub = el("nav", card, undefined, "segments sub");
      sub.setAttribute("aria-label", "Navigation Bars");
      for (const [key, label] of [
        ["bars", "Configure"],
        ["global", "Global Defaults"],
        ["lab", "Motion Laboratory"],
      ])
        nav(sub, key, label, this._tab === key);
    }
    const dock = el("div", card, undefined, "preview-dock");
    const dockTools =
      this._tab === "advanced" ? null : el("div", dock, undefined, "bar-tools");
    if (dockTools) {
      const pin = el(
        "button",
        dockTools,
        this._pinned ? "Unpin preview" : "Pin floating preview",
      );
      pin.type = "button";
      iconButton(pin, this._pinned ? "mdi:pin-off-outline" : "mdi:pin-outline");
      pin.onclick = () => {
        this._pinned = !this._pinned;
        this.render();
      };
      if (this._pinned) dock.classList.add("pinned");
    }
    const body = el("div", card);
    const row = (p) => el("div", p, undefined, "row");
    const block = (p, title) => {
      const d = el("details", p, undefined, "block");
      const parent = p.closest?.("details[data-section-key]");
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
          dialog.showModal();
        },
        "info",
      );
      trigger.setAttribute("aria-label", "About " + title);
      return trigger;
    };
    const native = (p, type, val, fn, title) => {
      if (!this._hass || !customElements.get("ha-selector")) return;
      try {
        const selector = el("ha-selector", p);
        Object.assign(selector, {
          hass: this._hass,
          selector: { [type]: {} },
          label: undefined,
          value: val,
          required: false,
          narrow: this.clientWidth < 600,
        });
        selector.setAttribute("aria-label", title);
        selector.addEventListener("value-changed", (e) => {
          e.stopPropagation();
          if (!selector.disabled && e.detail) fn(e.detail.value);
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
        fn(v);
        if (!transient) this.dirty();
        this.drawPreview();
      };
      const color = /color|^(light|dark) background$/i.test(title),
        type = color
          ? "color_rgb"
          : /^icon( |$)/i.test(title) && !/size/i.test(title)
            ? "icon"
            : /^(condition entity|entity ID)$/i.test(title)
              ? "entity"
              : null;
      const convert = (v) =>
        color
          ? normalizeColor(v, "#607d8b")
              .slice(1)
              .match(/../g)
              .map((x) => parseInt(x, 16))
          : v;
      let picker, precise, swatch, palette;
      if (choices) {
        for (const [v, t] of choices.map((x) =>
          Array.isArray(x) ? x : [x, x],
        )) {
          const o = el("option", i, t);
          o.value = v;
        }
      } else
        i.type =
          typeof val === "boolean"
            ? "checkbox"
            : range
              ? "range"
              : typeof val === "number"
                ? "number"
                : "text";
      if (type) {
        picker = native(
          wrap,
          type,
          convert(val),
          (value) => {
            const next = color ? normalizeColor(value, "") : value || "";
            if (next !== i.value) {
              i.value = next;
              if (swatch) swatch.value = next;
              change(next);
            }
          },
          title,
        );
        if (picker && color && !customElements.get("ha-selector-color_rgb")) {
          const pending = picker;
          customElements.whenDefined("ha-selector-color_rgb").then(() => {
            if (pending.isConnected) swatch?.remove();
          });
        }
        if (picker && !color) {
          if (customElements.get("ha-selector-" + type)) i.hidden = true;
          else
            customElements.whenDefined("ha-selector-" + type).then(() => {
              if (i.isConnected) i.hidden = true;
            });
        }
        if (
          color &&
          (!picker || !customElements.get("ha-selector-color_rgb"))
        ) {
          swatch = el("input", wrap);
          swatch.type = "color";
          swatch.setAttribute("aria-label", title + " picker");
          swatch.oninput = () => {
            i.value = swatch.value;
            change(i.value);
          };
        }
        if (color) {
          const colors = el("div", wrap, undefined, "colors");
          colors.append(i);
          if (picker) colors.append(picker);
          if (swatch) colors.append(swatch);
          const applyNamed = (name) => {
            const hex = themeHex(colors, name);
            if (!hex) {
              this._status =
                "Unavailable theme color. Choose a swatch or enter a hex value.";
              this.status();
              return;
            }
            i.value = hex;
            i.setCustomValidity("");
            if (picker) picker.value = convert(hex);
            if (swatch) swatch.value = hex;
            if (palette) palette.value = name;
            change(hex);
          };
          const toggle = button(colors, "Named", () => {
            const active = colors.classList.toggle("named");
            if (!palette) {
              palette = native(
                colors,
                "ui_color",
                i.value,
                applyNamed,
                title + " named colors",
              );
              if (!palette || !customElements.get("ha-selector-ui_color")) {
                const fallback = el("button", colors, "Colors");
                fallback.type = "button";
                fallback.onclick = () => showPalette(fallback, applyNamed);
                if (palette)
                  customElements
                    .whenDefined("ha-selector-ui_color")
                    .then(() => fallback.remove());
                else palette = fallback;
                fallback.className = "fallback";
              }
              colors.insertBefore(palette, toggle);
              if (colors.querySelector(".fallback"))
                colors.insertBefore(colors.querySelector(".fallback"), toggle);
            }
            for (const child of [i, picker, swatch])
              if (child) child.hidden = active;
            palette.hidden = !active;
            palette.value = i.value;
            const fallback = colors.querySelector(".fallback");
            if (fallback) fallback.hidden = !active;
            toggle.textContent = active ? "Spectrum" : "Named";
            toggle.setAttribute("aria-pressed", String(active));
          });
          toggle.title =
            "Switch between the Home Assistant palette and spectrum";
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
        for (const n of [
          i,
          picker,
          precise,
          swatch,
          palette,
          ...wrap.querySelectorAll(".colors button"),
        ])
          if (n) n.disabled = disabled;
        if (i.type === "checkbox") i.checked = !!value;
        else i.value = value ?? "";
        if (precise) precise.value = i.value;
        if (picker) picker.value = convert(value);
        if (palette) palette.value = value;
        if (swatch) swatch.value = normalizeColor(value, "#607d8b");
      };
      i.sync(val);
      const commit = () => {
        if (precise) precise.value = i.value;
        if (color && !normalizeColor(i.value, null)) {
          i.setCustomValidity("Use #RRGGBB");
          i.reportValidity();
          return;
        }
        i.setCustomValidity("");
        if (picker) picker.value = convert(i.value);
        if (swatch) swatch.value = i.value;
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
      k === "slideDirection"
        ? ["auto", "up", "down"]
        : k === "align"
          ? ["left", "center", "right"]
          : k === "easing"
            ? ["linear", "ease", "ease-in", "ease-out", "ease-in-out"]
            : k === "position"
              ? ["top", "bottom", "inline"]
              : k === "widthMode"
                ? ["fixed", "full", "content"]
                : k === "distribution"
                  ? [
                      "start",
                      "center",
                      "end",
                      "space-evenly",
                      "space-between",
                      "space-around",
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
            ? [0, 100, 1]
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
                              ? [0, 100, 1]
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
    const overrideFields = (
      p,
      target,
      inherited,
      fields,
      scope = "bar",
      attach = () => {},
    ) => {
      const groups = new Map(),
        updates = [];
      const group = (name) => {
        if (!groups.has(name)) {
          const container =
            scope === "global" && name === "Motion" ? p : block(p, name);
          groups.set(name, el("div", container, undefined, "fields"));
        }
        return groups.get(name);
      };
      const direct = scope === "global" || scope === "catalog",
        screenDefault = scope === "screen" && this._tab === "global";
      const effective = () => blend(baseFields, inherited, target);
      const refresh = () => updates.forEach((f) => f());
      if (fields.some(([k]) => k === "borderWidth")) {
        const parent = group("Shared appearance"),
          mode = edges.some((k) => Object.hasOwn(target, k))
            ? "Independent edges"
            : "Uniform";
        field(
          parent,
          "Border style",
          mode,
          (v) => {
            attach();
            if (v === "Uniform") {
              target.borderWidth = effective().borderWidth;
              for (const k of edges) delete target[k];
            } else {
              const values = effective();
              for (const k of edges) target[k] = values[k];
            }
            this.render();
          },
          ["Uniform", "Independent edges"],
        );
      }
      for (const [k, label, fallback] of fields) {
        const independent = edges.some((key) => Object.hasOwn(target, key));
        if (
          (independent && k === "borderWidth") ||
          (!independent && edges.includes(k))
        )
          continue;
        const category = k.startsWith("dark")
          ? "☾ Dark theme appearance"
          : /Color$|^background$|^backgroundOpacity$|^buttonOpacity$/.test(k)
            ? "☀ Light theme appearance"
            : FIELD_GROUPS.motion.some(([key]) => key === k) ||
                k === "scrollThreshold"
              ? "Motion"
              : "Shared appearance";
        const r = el("div", group(category), undefined, "override");
        const custom = () =>
          Object.hasOwn(target, k) ||
          (k === "scrollMode" && Object.hasOwn(target, "hideOnScroll"));
        const source = () =>
          scope === "global"
            ? "Installation-wide default"
            : scope === "catalog"
              ? custom()
                ? "Shared button value"
                : [
                      "show_name",
                      "show_background",
                      "iconSize",
                      "buttonHeight",
                      "buttonPadding",
                    ].includes(k)
                  ? "Uses bar or global default"
                  : "Default button styling"
              : screenDefault
                ? custom()
                  ? this._globalScope + " override"
                  : "All-screen default"
                : custom()
                  ? "Customized for this " + scope
                  : scope === "button"
                    ? "Inherited from the catalog or bar"
                    : scope === "screen" &&
                        Object.hasOwn(
                          this.draft.bars[this._selected] || {},
                          k,
                        ) &&
                        this._tab !== "global"
                      ? "Inherited from bar"
                      : scope === "screen" &&
                          this.draft.screenDefaults?.[p.dataset.screen]?.[k] !=
                            null
                        ? "Inherited from screen defaults"
                        : this.draft.appearance[k] != null ||
                            this.draft.motion[k] != null
                          ? "Inherited from global defaults"
                          : "Factory default";
        const value = () => {
          const x = effective();
          return (
            x[k] ??
            (k === "darkBorderColor"
              ? x.borderColor
              : k === "darkBackgroundOpacity"
                ? x.backgroundOpacity
                : k.startsWith("dark")
                  ? x[k[4].toLowerCase() + k.slice(5)]
                  : null) ??
            fallback
          );
        };
        const caption = el("span", r, "", "muted");
        const toggle = button(r, "", () => {
          attach();
          if (custom()) {
            delete target[k];
            if (k === "scrollMode") delete target.hideOnScroll;
          } else target[k] = value();
          this.dirty();
          refresh();
          this.drawPreview();
          if (
            edges.includes(k) &&
            !edges.some((key) => Object.hasOwn(target, key))
          )
            this.render();
        });
        const input = field(
          r,
          label,
          value(),
          (v) => {
            attach();
            if (scope === "catalog") this.draft.buttons[this._button] = target;
            target[k] = v;
            if (k === "scrollMode") delete target.hideOnScroll;
            if (
              [
                "borderWidth",
                "radius",
                "backgroundOpacity",
                "borderColor",
              ].includes(k)
            )
              refresh();
          },
          choice(k),
          range(k),
          false,
          () =>
            source() +
            (direct
              ? ". Edit directly here. More specific overrides still apply."
              : ". Reset to inherit a broader default. More specific overrides still apply."),
        );
        const wrap = input.closest(".field"),
          meta = el("div", wrap, undefined, "scope");
        wrap.querySelector(".heading").after(meta);
        meta.append(caption, toggle);
        const sync = () => {
          caption.textContent = scope === "global" ? "" : source();
          toggle.hidden = direct && (scope === "global" || !custom());
          toggle.textContent =
            scope === "catalog"
              ? "Reset"
              : screenDefault
                ? custom()
                  ? "Use all-screen default"
                  : "Set a " + this._globalScope + "-specific default"
                : custom()
                  ? "Use shared setting"
                  : "Customize for this " + scope;
          input.sync(value(), !direct && !custom());
        };
        if (direct) {
          const syncMeta = () => {
            caption.textContent = scope === "global" ? "" : source();
            toggle.hidden = scope === "global" || !custom();
          };
          wrap.addEventListener("input", syncMeta);
          wrap.addEventListener("change", syncMeta);
          wrap.addEventListener(
            "value-changed",
            () => queueMicrotask(syncMeta),
            true,
          );
        }
        updates.push(sync);
      }
      refresh();
    };
    const reset = (p, target, all = false) => {
      const keys = visualFields
        .filter(([key]) => visualKeys.has(key) && Object.hasOwn(target, key))
        .map(([, title]) => title);
      el(
        "p",
        p,
        "Local appearance overrides · " +
          (keys.join(", ") || "None") +
          ". Button and screen overrides are listed in their own sections.",
        "muted",
      );
      button(
        p,
        all ? "Reset Appearance to Shared Defaults" : "Reset screen appearance",
        () => {
          if (
            !confirm(
              "Clear local appearance" +
                (all ? " across all screens" : " for this screen") +
                " and local button styling? Actions, order, positioning adjustments and visibility are retained.",
            )
          )
            return;
          restoreAppearance(target, all);
          this.dirty();
          this.render();
        },
      );
    };
    const catalogNow = () => catalog(this.draft);
    const barIds = Object.keys(this.draft.bars);
    if (!barIds.includes(this._selected)) this._selected = barIds[0];
    if (dockTools) {
      const pin = dockTools.firstChild;
      if (inBars && barIds.length) {
        const barSelect = field(
          dockTools,
          "Select a bar",
          this._selected,
          (v) => {
            this._selected = v;
            this.render();
          },
          barIds.map((k) => [k, this.draft.bars[k].name || k]),
          null,
          true,
        );
        barSelect.title =
          this._tab === "global" ? "Preview bar" : "Selected bar";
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
      dockTools.append(pin);
    }
    if (this._tab === "lab") {
      this.preview = el("div", dock);
      this.motionLab({
        body,
        field,
        button,
        row,
        el,
        overrideFields,
        visualFields,
        barIds,
      });
    } else if (this._tab === "bars") {
      const top = row(body);
      el("h3", top, "Navigation bars", "grow");
      button(
        top,
        "+ Create bar",
        () => {
          const id = newId();
          this.draft.bars[id] = {
            name: "New navigation bar",
            position: "inline",
            reserve: 0,
            buttons: [],
            screens: {},
          };
          this._selected = id;
          this.dirty();
          this.render();
        },
        "primary",
      );
      const b = this.draft.bars[this._selected];
      if (b) {
        const id = this._selected;
        const quick = el("div", body, undefined, "quick");
        field(quick, "Name", b.name || id, (v) => {
          b.name = v;
          dockTools.querySelector("select").selectedOptions[0].textContent =
            v || id;
        });
        const actions = row(quick);
        const more = button(actions, "More", () => {
          openPopup(more, menu);
          menu.querySelector("button")?.focus();
        });
        const menu = el("div", actions, undefined, "popup");
        menu.hidden = true;
        menu.setAttribute("popover", "auto");
        more.setAttribute("aria-haspopup", "true");

        button(menu, "Duplicate", () => {
          const key = newId();
          this.draft.bars[key] = {
            ...clone(b),
            name: (b.name || id) + " copy",
          };
          this._selected = key;
          this.dirty();
          this.render();
        });
        if (!this.editorMode)
          this.copyButton = button(actions, "Copy card YAML", async () => {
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
          });
        this.notice = el("p", body);
        button(
          menu,
          "Delete",
          () => {
            if (
              !window.confirm(
                "Delete this bar? Existing cards referencing it will no longer render.",
              )
            )
              return;
            delete this.draft.bars[id];
            this._selected = null;
            this.dirty();
            this.render();
          },
          "danger",
        );
        if (this.copyButton) actions.prepend(this.copyButton);
        const preview = row(quick);
        field(
          preview,
          "Preview screen",
          this._previewScreen || "mobile",
          (v) => {
            this._previewScreen = v;
            this.drawPreview();
          },
          ["mobile", "tablet", "desktop"],
          undefined,
          true,
        );
        button(preview, "Test hide / return", () => {
          this.cycle();
        });
        this.preview = el("div", dock);
        const p = block(body, "Position & layout");
        p.open = true;
        const layout = el("div", p, undefined, "fields");
        for (const [key, label] of [
          ["position", "Position"],
          ["offset", "Vertical offset (px)"],
          ["reserve", "Reserved space (px)"],
        ])
          field(
            layout,
            label,
            b[key] ?? (key === "position" ? "inline" : 0),
            (v) => (b[key] = v),
            choice(key),
          );
        field(layout, "Visible", b.visible !== false, (v) => (b.visible = v));
        const buttons = block(body, "Buttons & order");
        buttons.open = true;
        const pair = el("div", body, undefined, "paired");
        pair.append(p, buttons);
        b.buttons ??= [];
        for (let i = 0; i < b.buttons.length; i++) {
          const key = b.buttons[i],
            r = row(buttons);
          el("span", r, catalogNow()[key]?.name || key, "grow");
          button(r, "↑", () => {
            if (i) {
              [b.buttons[i - 1], b.buttons[i]] = [
                b.buttons[i],
                b.buttons[i - 1],
              ];
              this.dirty();
              this.render();
            }
          }).disabled = i === 0;
          button(r, "↓", () => {
            if (i < b.buttons.length - 1) {
              [b.buttons[i + 1], b.buttons[i]] = [
                b.buttons[i],
                b.buttons[i + 1],
              ];
              this.dirty();
              this.render();
            }
          }).disabled = i === b.buttons.length - 1;
          button(r, "Remove", () => {
            b.buttons.splice(i, 1);
            this.dirty();
            this.render();
          });
        }
        const add = row(buttons),
          sel = el("select", add);
        for (const [key, value] of Object.entries(catalogNow())) {
          const opt = el("option", sel, value.name || key);
          opt.value = key;
        }
        button(add, "Add button", () => {
          if (sel.value) {
            b.buttons.push(sel.value);
            this.dirty();
            this.render();
          }
        }).disabled = !sel.options.length;
        const perButton = block(
          body,
          "Individual button placement & appearance",
        );
        el(
          "p",
          perButton,
          "These exceptions apply only to this bar. Edit shared buttons in the Button Library. For exact positions, choose Manual percentage placement in Appearance.",
        );
        for (const key of new Set(b.buttons)) {
          const shared = catalogNow()[key];
          if (!shared) continue;
          const d = block(perButton, shared.name || key);
          const o = b.buttonOverrides?.[key] || {};
          overrideFields(
            d,
            o,
            {
              ...this.draft.appearance,
              ...b,
              ...shared,
              icon: shared.icon || "mdi:gesture-tap",
              name: shared.name || key,
              show_name:
                shared.show_name ??
                b.showLabels ??
                this.draft.appearance.showLabels ??
                false,
              iconSize:
                shared.iconSize ??
                b.iconSize ??
                this.draft.appearance.iconSize ??
                23,
              iconColor: shared.iconColor || "",
              show_background:
                shared.show_background ??
                b.buttonBackground ??
                this.draft.appearance.buttonBackground ??
                true,
              buttonWeight: shared.buttonWeight ?? 1,
              spaceBefore: shared.spaceBefore ?? 0,
              spaceAfter: shared.spaceAfter ?? 0,
              offsetX: shared.offsetX ?? 0,
              offsetY: shared.offsetY ?? 0,
              anchorPercent:
                shared.anchorPercent ??
                (100 * (b.buttons.indexOf(key) + 0.5)) / b.buttons.length,
            },
            [
              ["name", "Label"],
              ["icon", "Icon"],
              ["show_name", "Show label"],
              ...buttonFields,
              ["buttonWeight", "Relative button width"],
              ["spaceBefore", "Space before (px)"],
              ["spaceAfter", "Space after (px)"],
              ["offsetX", "Horizontal adjustment (px)"],
              ["offsetY", "Vertical adjustment (px)"],
              ["anchorPercent", "Manual horizontal position (%)"],
            ],
            "button",
            () => {
              (b.buttonOverrides ??= {})[key] = o;
            },
          );
          const t = el("textarea", d);
          t.rows = 3;
          t.value = JSON.stringify(o, null, 2);
          d.addEventListener("change", (event) => {
            if (event.target !== t) t.value = JSON.stringify(o, null, 2);
          });
          button(d, "Apply override JSON", () => {
            try {
              const v = JSON.parse(t.value);
              if (!v || typeof v !== "object" || Array.isArray(v))
                throw Error("Override object required");
              if (
                [
                  "entity",
                  "entityRegistryId",
                  "doorEntity",
                  "doorRegistryId",
                  "tap_action",
                  "hold_action",
                  "double_tap_action",
                ].some((k) => Object.hasOwn(v, k))
              )
                throw Error(
                  "Entity bindings and actions belong in the shared catalog.",
                );
              (b.buttonOverrides ??= {})[key] = v;
              this.dirty();
              this.render();
            } catch (e) {
              this._status = e.message;
              this.status();
            }
          });
        }
        const visual = block(body, "Appearance & animation overrides");
        visual.dataset.appearance = "";
        reset(visual, b, true);
        overrideFields(
          visual,
          b,
          blend(this.draft.appearance, this.draft.motion),
          visualFields,
        );
        const screens = block(body, "Screen-specific visibility and behavior");
        screens.open = true;

        for (const screen of ["mobile", "tablet", "desktop"]) {
          const d = block(screens, screen[0].toUpperCase() + screen.slice(1));
          const t = b.screens?.[screen] || {};
          const attach = () => {
            (b.screens ??= {})[screen] = t;
          };
          d.dataset.screen = screen;
          reset(d, t);
          const order = field(
            d,
            "Button IDs (comma separated)",
            (t.buttons || b.buttons || []).join(", "),
            (v) => (
              attach(),
              (t.buttons = v
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean))
            ),
          );
          order.title = Object.keys(catalogNow()).join(", ");
          button(d, "Inherit button order", () => {
            delete t.buttons;
            this.dirty();
            this.render();
          });
          overrideFields(
            d,
            t,
            blend(
              { position: "inline", offset: 0, reserve: 0, visible: true },
              this.draft.appearance,
              this.draft.motion,
              this.draft.screenDefaults?.[screen],
              b,
            ),
            [
              ["visible", "Visible"],
              ["position", "Position"],
              ["offset", "Vertical offset (px)"],
              ["reserve", "Reserved space (px)"],
              ...visualFields,
            ],
            "screen",
            attach,
          );
          button(d, "Reset screen overrides", () => {
            delete b.screens?.[screen];
            this.dirty();
            this.render();
          });
        }
        this.drawPreview();
      } else el("p", body, "Create a navigation bar to begin.");
    } else if (this._tab === "buttons") {
      const top = row(body);
      el("h3", top, "Shared buttons", "grow");
      button(
        top,
        "+ New button",
        () => {
          const id = newId();
          this.draft.buttons[id] = {
            name: "New button",
            icon: "mdi:gesture-tap",
            tap_action: { action: "none" },
          };
          this._button = id;
          this.dirty();
          this.render();
        },
        "primary",
      );
      const cats = catalogNow(),
        keys = Object.keys(cats);
      if (!keys.includes(this._button)) this._button = keys[0];
      if (keys.length) {
        const library = el("div", body, undefined, "fields");
        const search = field(
          library,
          "Search buttons",
          "",
          () => {},
          null,
          null,
          true,
        );
        const choose = field(
          library,
          "Select button",
          this._button,
          (v) => {
            this._button = v;
            this.render();
          },
          keys.map((k) => [k, cats[k].name || k]),
          undefined,
          true,
        );
        this.preview = el("div", dock);
        const id = this._button,
          cur = cats[id];
        search.oninput = () => {
          const term = search.value.toLowerCase().trim();
          const matches = keys.filter((k) =>
            [cats[k].name, cats[k].icon, cats[k].entity, k]
              .join(" ")
              .toLowerCase()
              .includes(term),
          );
          choose.replaceChildren();
          for (const k of matches) choose.add(new Option(cats[k].name || k, k));
          choose.value = id;
          choose.disabled = !matches.length;
          if (!matches.length)
            choose.add(new Option("No matching buttons", ""));
        };
        search.onkeydown = (e) => {
          if (e.key === "Enter" && !choose.disabled) {
            choose.selectedIndex = 0;
            choose.onchange();
          }
        };
        button(top, "Duplicate", () => {
          if (this._binding) return;
          const key = newId();
          this.draft.buttons[key] = {
            ...clone(catalogNow()[id]),
            name: (catalogNow()[id].name || id) + " copy",
          };
          this._button = key;
          this.dirty();
          this.render();
        });
        el(
          "p",
          body,
          "Editing a shared button. Changes apply wherever this button is used. Set exceptions in Navigation Bars.",
        );
        const basics = el("div", body, undefined, "fields");

        const local = this.draft.buttons[id] || {};
        const write = (k, v) => {
          this.draft.buttons[id] ??= local;
          this.draft.buttons[id][k] = v;
        };
        field(basics, "Label", cur.name || "", (v) => {
          write("name", v);
          const o = [...choose.options].find((o) => o.value === id);
          if (o) o.textContent = v || id;
        });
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
        field(basics, "Active state", cur.activeState || "on", (v) =>
          write("activeState", v),
        );
        field(basics, "Spin when active", cur.spinWhenActive ?? false, (v) =>
          write("spinWhenActive", v),
        );

        overrideFields(
          body,
          local,
          {
            ...this.draft.appearance,
            ...DEFAULTS.buttons[id],
            show_name: this.draft.appearance.showLabels ?? false,
            show_background: this.draft.appearance.buttonBackground ?? true,
          },
          [
            ["show_name", "Show label"],
            ...buttonFields,
            ["buttonWeight", "Relative button width", 1],
          ],
          "catalog",
        );
        const vis = block(body, "Visibility condition");
        vis.open = !!cur.visibleWhen;
        el(
          "p",
          vis,
          "This only controls whether the button is displayed. It never triggers an action. Missing, unknown and unavailable readings hide conditional buttons.",
        );
        const condition = el("div", vis);
        const showCondition = () => {
          condition.replaceChildren();
          const c = local.visibleWhen;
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
          const input = field(
            condition,
            "Required state",
            c.state || "",
            (v) => {
              c.state = v;
              describe();
            },
          );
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
          "Show this button",
          cur.visibleWhen ? "when" : "always",
          (v) => {
            this._conditionCache ??= new Map();
            if (local.visibleWhen)
              this._conditionCache.set(id, local.visibleWhen);
            write(
              "visibleWhen",
              v === "always"
                ? null
                : this._conditionCache.get(id) || {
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
        const actions = block(body, "Tap, hold & double-tap actions");
        actions.open = true;
        const gestures = el("div", actions, undefined, "gestures");
        let routes;
        for (const [k, label] of [
          ["tap_action", "Tap"],
          ["hold_action", "Hold"],
          ["double_tap_action", "Double tap"],
        ]) {
          let action = cur[k] || { action: "none" };
          const d = block(gestures, label);
          info(d.querySelector("summary"), label + " action");
          d.open = true;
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
          const picker = native(
            controls,
            "ui_action",
            action,
            (v) => {
              const next = { ...(v || { action: "none" }) };
              if (
                next.navigation_path === action.navigation_path &&
                action.dashboardId
              )
                next.dashboardId = action.dashboardId;
              else delete next.dashboardId;
              const changed = next.action !== action.action;
              save(next);
              if (changed) paint();
              else if (next.action === "navigate")
                extra.querySelector("input").value = next.navigation_path || "";
            },
            label + " action",
          );

          let select;
          if (!picker || !customElements.get("ha-selector-ui_action")) {
            const fallback = el("div", controls);
            if (picker)
              customElements
                .whenDefined("ha-selector-ui_action")
                .then(() => fallback.remove());
            select = field(
              fallback,
              "Action",
              action.action,
              (v) => {
                save({ action: v });
                paint();
              },
              [
                "none",
                "navigate",
                "url",
                "more-info",
                "toggle",
                "perform-action",
                "call-service",
                "assist",
              ],
            );
          }
          const extra = el("div", controls);
          const paint = () => {
            const controls = extra;
            controls.replaceChildren();
            const type = action.action;
            if (picker) picker.value = action;
            if (select) select.value = type;
            if (!picker || !customElements.get("ha-selector-ui_action")) {
              const fallback = el("div", controls);
              if (picker)
                customElements
                  .whenDefined("ha-selector-ui_action")
                  .then(() => fallback.remove());
              if (type === "url")
                field(fallback, "URL", action.url_path || "", (v) =>
                  save({ ...action, url_path: v }),
                );
              if (["perform-action", "call-service"].includes(type)) {
                const key =
                  type === "call-service" ? "service" : "perform_action";
                const input = field(
                  fallback,
                  "Action name",
                  action[key] || "",
                  (v) => save({ ...action, [key]: v }),
                );
                const list = el("datalist", controls);
                input.setAttribute("list", (list.id = newId()));
                for (const [domain, services] of Object.entries(
                  this._hass?.services || {},
                ))
                  for (const name of Object.keys(services))
                    el("option", list).value = domain + "." + name;
              }
            }
            if (type !== "navigate") return;
            const setPath = (path, id) => {
              const next = { ...action, navigation_path: path };
              delete next.dashboardId;
              if (id) next.dashboardId = id;
              save(next);
              if (picker) picker.value = next;
            };
            const path = field(
              controls,
              "Custom navigation path",
              action.navigation_path || "",
              (v) => setPath(v),
            );
            // ui_action already supplies a navigation picker. Supplement it with accessible panel and view results.
            if (!picker || !customElements.get("ha-selector-ui_action")) {
              const nav = native(
                controls,
                "navigation",
                path.value,
                (v) => {
                  path.value = v;
                  setPath(v);
                },
                "Navigation path",
              );
              if (nav && picker)
                customElements
                  .whenDefined("ha-selector-ui_action")
                  .then(() => nav.remove());
            }
            const search = field(
              controls,
              "Search destinations",
              "",
              () => {},
              null,
              null,
              true,
            );
            destinationMenu(
              search,
              () => (routes ??= destinations(this._hass)),
              (item) => {
                path.value = item.path;
                setPath(item.path, item.id);
              },
            );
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
        this.drawPreview();
        button(
          body,
          "Delete button",
          () => {
            const used = Object.entries(this.draft.bars)
              .filter(([, b]) =>
                [b, ...Object.values(b.screens || {})].some(
                  (s) =>
                    s.buttons?.includes(id) ||
                    Object.hasOwn(s.buttonOverrides || {}, id),
                ),
              )
              .map(([k, b]) => b.name || k);
            if (
              !window.confirm(
                "Delete " +
                  (catalogNow()[id].name || id) +
                  " from the Button Library? " +
                  (used.length
                    ? "This also removes it and its local exceptions from " +
                      used.length +
                      " bar(s) including screen layouts.\n" +
                      used.join("\n")
                    : "No bars currently use it."),
              )
            )
              return;
            this.draft.buttons[id] = null;
            for (const b of Object.values(this.draft.bars)) {
              for (const layer of [b, ...Object.values(b.screens || {})]) {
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
          "danger",
        );
      }
    } else if (this._tab === "global") {
      this.preview = el("div", dock);
      const screens = ["all", "mobile", "tablet", "desktop"];
      const scope = this._globalScope || "all";
      const targetBar = this.draft.bars[this._selected];
      el(
        "h3",
        body,
        "Editing global defaults · " +
          (scope === "all" ? "all screens" : scope),
      );
      if (targetBar) {
        const screen = this._previewScreen || "mobile";
        el(
          "p",
          body,
          "Previewing " +
            (targetBar.name || this._selected) +
            " on " +
            screen +
            ". Selecting a bar only changes the preview.",
        );
        if (
          [targetBar, targetBar.screens?.[screen]].some(
            (t) =>
              t &&
              (Object.keys(t).some((k) =>
                visualFields.some(([key]) => k === key),
              ) ||
                Object.values(t.buttonOverrides || {}).some(
                  (x) => Object.keys(x).length,
                )),
          )
        ) {
          const msg = row(body);
          el(
            "span",
            msg,
            "Local settings may override these defaults.",
            "muted",
          );
          button(msg, "Review bar overrides", () => {
            switchTab("bars");
            const control = this.shadowRoot.querySelector("[data-appearance]");
            if (control) {
              control.open = true;
              control.scrollIntoView({ block: "center" });
            }
          });
        }
      }

      field(
        body,
        "Settings for screen",
        scope,
        (v) => {
          this._globalScope = v;
          if (v !== "all") this._previewScreen = v;
          this.render();
        },
        screens,
        undefined,
        true,
      );
      if (scope !== "all") {
        const target = this.draft.screenDefaults[scope] || {};
        const copy = row(body);
        const select = el("select", copy);
        for (const k of screens.filter((k) => k !== scope)) {
          const o = el("option", select, k);
          o.value = k;
        }
        button(copy, "Copy settings from selected screen", () => {
          const source = select.value;
          const effective = blend(
            baseFields,
            this.draft.appearance,
            this.draft.motion,
            this.draft.screenDefaults[source],
          );
          this.draft.screenDefaults[scope] = clone(effective);
          this.dirty();
          this.render();
        });
        const section = block(
          body,
          "Screen defaults (all bars inherit these unless customized)",
        );
        section.open = true;
        reset(section, target);
        overrideFields(
          section,
          target,
          blend(this.draft.appearance, this.draft.motion),
          visualFields,
          "screen",
          () => {
            this.draft.screenDefaults[scope] = target;
          },
        );
        this.drawPreview();
      } else {
        for (const section of ["appearance", "motion"]) {
          const d = block(
            body,
            section === "appearance" ? "Global appearance" : "Global motion",
          );
          d.open = true;
          overrideFields(
            d,
            this.draft[section],
            {},
            visualFields.filter(
              ([k]) => visualKeys.has(k) === (section === "appearance"),
            ),
            "global",
          );
          button(d, "Reset " + section + " to factory defaults", () => {
            this.draft[section] = {};
            this.dirty();
            this.render();
          });
        }
        this.drawPreview();
      }
      const bp = block(body, "Screen breakpoints");
      bp.open = true;
      field(
        bp,
        "Mobile maximum (px)",
        this.draft.breakpoints.mobileMax,
        (v) => (this.draft.breakpoints.mobileMax = v),
      );
      field(
        bp,
        "Tablet maximum (px)",
        this.draft.breakpoints.tabletMax,
        (v) => (this.draft.breakpoints.tabletMax = v),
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
          if (
            !merge &&
            !window.confirm(
              "Replace all current bars and settings" +
                (persist ? " and save immediately" : " in the draft") +
                "? Merge is safer if you want to keep existing bars.",
            )
          )
            return;
          if (merge) this.draft = mergePresetSettings(this.draft, parsed);
          else this.draft = migrateSettings(parsed);
          this.dirty();
          this.render();
          if (persist) await this.save();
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
    const footer = row(card);
    if (!this.editorMode) {
      this.saveBtn = button(
        footer,
        "Save changes",
        () => this.save(),
        "primary",
      );
      button(footer, "Reload / discard", () => this.reload());
    } else
      el(
        "p",
        footer,
        "Use the dashboard editor’s Save button to apply these changes.",
      );
    this.statusEl = el("div", card, undefined, "status");
    for (const d of root.querySelectorAll("details[data-section-key]"))
      if (prior?.has(d.dataset.sectionKey))
        d.open = prior.get(d.dataset.sectionKey);
    const clearance = el("div", card);
    clearance.setAttribute("aria-hidden", "true");
    const resize = () => {
      clearance.style.height =
        previewClearance(
          dock.getBoundingClientRect().height,
          this._pinned && dock.classList.contains("pinned"),
        ) + "px";
    };
    resize();
    if (typeof ResizeObserver !== "undefined") {
      this._previewObserver = new ResizeObserver(resize);
      this._previewObserver.observe(dock);
    }
    for (const n of root.querySelectorAll(
      "textarea,input[type=file],select:not([aria-label])",
    )) {
      const title =
        n.tagName === "SELECT"
          ? this._tab === "global"
            ? "Source screen"
            : "Add shared button"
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
    if (prior && focused) {
      const next = root.querySelectorAll(
        "input,button,select,textarea,ha-selector",
      )[focusIndex];
      if (next?.textContent === focused.textContent)
        next.focus({ preventScroll: true });
    }
    for (const [n, y] of scrolls) n.scrollTop = y;
    this.status();
  }
  stopLab() {
    clearTimeout(this._cycleTimer);
    clearTimeout(this._repeatTimer);
    this._repeat = false;
    this.lab?.dispose();
    this.lab = null;
  }
  cycle() {
    const o = this.labOptions;
    if (!this.lab || scrollMode(o) === "always") return;
    clearTimeout(this._cycleTimer);
    clearTimeout(this._repeatTimer);
    this.lab.reset();
    this.lab.show(true);
    this._cycleTimer = setTimeout(() => {
      this.lab.scroll(scrollMode(o) === "direction" ? -101 : 101);
      if (this._repeat)
        this._repeatTimer = setTimeout(
          () => this.cycle(),
          o.idleMs + o.showMs + 400,
        );
    }, o.hideMs);
  }
  motionLab({
    body,
    field,
    button,
    row,
    el,
    overrideFields,
    visualFields,
    barIds,
  }) {
    if (!barIds.length) {
      el("p", body, "Create a bar before testing motion.");
      return;
    }
    const current = this.draft.bars[this._selected];
    el(
      "h3",
      body,
      "Editing " +
        (current.name || this._selected) +
        " · " +
        (this._previewScreen || "mobile") +
        " motion",
    );
    const controls = el("div", body, undefined, "fields");
    field(
      controls,
      "Preview screen",
      this._previewScreen || "mobile",
      (v) => {
        this._previewScreen = v;
        this.render();
      },
      ["mobile", "tablet", "desktop"],
      null,
      true,
    );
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
      "Position only affects this simulation. Motion changes below edit this screen’s draft. Inline and always-visible bars remain visible.",
    );
    const tools = el("div", body, undefined, "transport");
    controls.before(tools);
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
      ["Test complete cycle", () => this.cycle()],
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
          this._repeat = true;
          this.cycle();
        },
      ],
      ["Reset to visible", () => this.drawPreview()],
    ]) {
      const control = button(tools, label, () => {
        if (this.lab && this.lab.options.mode !== "always") fn();
      });
      iconButton(control, "mdi:" + symbols.shift());
      if (label === "Test complete cycle") control.className = "primary";
    }
    const simulator = el("div", body);
    simulator.style.cssText =
      "height:128px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--line);border-radius:12px;padding:12px";
    for (let i = 1; i <= 15; i++)
      el("p", simulator, "Simulated dashboard · " + i);
    let y = 0;
    simulator.onscroll = () => {
      this.lab?.scroll(simulator.scrollTop - y);
      y = simulator.scrollTop;
    };
    const bar = this.draft.bars[this._selected],
      screen = this._previewScreen || "mobile";
    const local = bar.screens?.[screen] || {};
    body.dataset.screen = screen;
    overrideFields(
      body,
      local,
      blend(
        this.draft.appearance,
        this.draft.motion,
        this.draft.screenDefaults[screen],
        bar,
      ),
      visualFields.filter(
        ([k]) => !visualKeys.has(k) || ["opacity", "hiddenOpacity"].includes(k),
      ),
      "screen",
      () => {
        (bar.screens ??= {})[screen] = local;
      },
    );
    this.drawPreview();
  }
  drawPreview() {
    if (!this.preview?.isConnected) return;
    this.stopLab();
    const bp = this.draft.breakpoints || {},
      screen = this._previewScreen || "mobile";
    const w =
      screen === "mobile"
        ? 240
        : screen === "tablet"
          ? (Number(bp.mobileMax) || 767) + 1
          : Math.max(
              (Number(bp.tabletMax) || 1023) + 1,
              (Number(bp.mobileMax) || 767) + 2,
            );
    const o =
        this._tab === "buttons"
          ? resolve(
              {
                ...this.draft,
                screenDefaults: {},
                bars: { library: { buttons: [], position: "inline" } },
              },
              { bar_id: "library" },
              w,
            )
          : resolve(this.draft, { bar_id: this._selected }, w),
      dark = isDark(this._hass, this._theme);
    if (
      this._tab === "lab" &&
      this._labPosition &&
      this._labPosition !== "saved"
    )
      o.position = this._labPosition;
    const box = this.preview;
    box.replaceChildren();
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
    const style = make(box, "style", "");
    style.textContent =
      "@keyframes fnb-spin{to{transform:rotate(360deg)}}" +
      "@media(prefers-reduced-motion:reduce){.preview-item ha-icon{animation:none!important}}";
    const item = (parent, b, state, i) => {
      const node = make(parent, "div", "preview-item item-" + i);
      node.inert = true;
      style.textContent += buttonStyle(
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
        b = catalog(this.draft)[this._button];
      if (!b) return;
      ["inactive", "active", "unavailable"].forEach((state, i) => {
        const col = make(sample, "div", "", state);
        item(
          col,
          {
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
      return;
    }
    const note = make(
      box,
      "div",
      "",
      o.visible === false
        ? "Hidden on this screen"
        : [screen, o.position, scrollMode(o)].join(" · "),
    );
    if (o.visible === false) return;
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
  }
}
class FloatingNavSettingsEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.panel = document.createElement("floating-nav-settings");
    this.panel.editorMode = true;
    this.panel.emitDraft = () => {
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
