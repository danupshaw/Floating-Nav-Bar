import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const src = readFileSync(
  new URL("../floating-nav-bar.js", import.meta.url),
  "utf8",
);
const context = vm.createContext({});
vm.runInContext(
  src.split("const clone")[0] +
    src.slice(
      src.indexOf("function bindIdentity"),
      src.indexOf("async function registryEntries"),
    ) +
    "\nglobalThis.api={resolve,safeButton,DEFAULTS,bindIdentity,migrateSettings,screenClass,applySettingsSave,VisibilityController,buttonPlacement,scrollDelta,placementCSS,mergePresetSettings,previewClearance};",
  context,
);
const {
  resolve,
  safeButton,
  DEFAULTS,
  bindIdentity,
  migrateSettings,
  screenClass,
  applySettingsSave,
  VisibilityController,
  buttonPlacement,
  scrollDelta,
  placementCSS,
  mergePresetSettings,
  previewClearance,
} = context.api;
assert.equal(resolve().items.length, 3);
assert.equal(resolve({ profiles: { top: { offset: 72 } } }).offset, 72);
assert.equal(
  resolve({ appearance: { width: 650 } }, { overrides: { width: 400 } }).width,
  400,
);
assert.equal(resolve({}, { overrides: { opacity: 9, width: -1 } }).opacity, 1);
assert.equal(resolve({}, { profile: "desktop_top" }).position, "inline");
assert.ok(
  Object.values(DEFAULTS.buttons).every(
    (b) => !b.entity && !b.entityRegistryId,
  ),
);
const saved = {
  appearance: { width: 680 },
  profiles: { top: { buttons: ["custom"] } },
  buttons: {
    custom: {
      name: "Custom",
      icon: "mdi:lightbulb",
      entity: "light.example",
      entityRegistryId: "stable-a",
      tap_action: { action: "more-info" },
    },
  },
};
const snapshot = JSON.stringify(saved);
const b = resolve(saved).items[0];
assert.equal(b.name, "Custom");
assert.equal(resolve(saved).width, 680);
assert.equal(
  bindIdentity(b, [
    { id: "stable-a", entity_id: "light.renamed" },
    { id: "stable-b", entity_id: "light.example" },
  ]).entity,
  "light.renamed",
);
const gone = bindIdentity(b, [{ id: "stable-b", entity_id: "light.example" }]);
assert.equal(gone.entity, undefined);
assert.equal(
  safeButton(gone, { "light.example": { state: "on" } }, resolve(saved), 0)
    .tap_action.action,
  "none",
);
assert.equal(
  safeButton(
    {
      entity: "light.example",
      tap_action: { action: "navigate", navigation_path: "/lovelace" },
    },
    {},
    resolve(),
    0,
  ).tap_action.action,
  "navigate",
);
assert.equal(
  safeButton(
    { entity: "light.example", hold_action: { action: "toggle" } },
    {},
    resolve(),
    0,
  ).hold_action.action,
  "none",
);
assert.equal(JSON.stringify(saved), snapshot);
assert.equal(
  resolve({
    ...saved,
    buttons: {
      ...saved.buttons,
      newDevice: { name: "New", entity: "light.new" },
    },
  }).items.length,
  1,
);

const legacy = {
  appearance: { width: 640 },
  profiles: { custom: { buttons: ["custom"], position: "bottom" } },
  buttons: {
    custom: { name: "Custom", entity: "light.example", entityRegistryId: "a" },
  },
};
const legacySnapshot = JSON.stringify(legacy),
  migrated = migrateSettings(legacy);
assert.equal(JSON.stringify(legacy), legacySnapshot);
assert.equal(resolve(legacy, { profile: "custom" }).items[0].name, "Custom");
assert.equal(resolve(migrated, { bar_id: "custom" }).width, 640);
migrated.bars.custom.name = "Renamed";
assert.equal(resolve(migrated, { bar_id: "custom" }).name, "Renamed");
migrated.bars.custom.screens = {
  mobile: { visible: false },
  desktop: {
    position: "inline",
    buttonOverrides: { custom: { icon: "mdi:star" } },
  },
};
assert.equal(resolve(migrated, { bar_id: "custom" }, 390).visible, false);
assert.equal(resolve(migrated, { bar_id: "custom" }, 1280).position, "inline");
assert.equal(resolve(migrated, { bar_id: "custom" }, 800).position, "bottom");
assert.equal(
  resolve(migrated, { bar_id: "custom", overrides: { width: 400 } }, 390).width,
  400,
);
assert.equal(
  screenClass({ breakpoints: { mobileMax: 600, tabletMax: 1100 } }, 800),
  "tablet",
);
assert.equal(
  resolve(migrated, { bar_id: "custom" }, 1280).items[0].icon,
  "mdi:star",
);
assert.equal(resolve({ buttons: { overview: null } }, {}).items.length, 2);
const dashboard = {
  views: [
    {
      cards: [
        { type: "custom:floating-nav-settings", settings: legacy },
        { type: "markdown", content: "keep" },
      ],
    },
  ],
};
assert.equal(
  applySettingsSave(dashboard, legacy, migrated).views[0].cards[1].content,
  "keep",
);
assert.equal(
  JSON.stringify(dashboard.views[0].cards[0].settings),
  legacySnapshot,
);
assert.throws(() => applySettingsSave(dashboard, {}, migrated));
assert.throws(() => applySettingsSave({ views: [] }, legacy, migrated));
assert.equal(
  bindIdentity(
    {
      visibleWhen: {
        entity: "binary_sensor.old",
        registryId: "id",
        state: "on",
      },
    },
    [{ id: "id", entity_id: "binary_sensor.new" }],
  ).visibleWhen.entity,
  "binary_sensor.new",
);
delete migrated.bars.custom;
assert.equal(resolve(migrated, { bar_id: "custom" }).visible, false);

assert.equal(
  resolve(
    { screenDefaults: { mobile: { width: 350 }, desktop: { width: 900 } } },
    {},
    390,
  ).width,
  350,
);
assert.equal(
  resolve(
    { screenDefaults: { mobile: { width: 350 } } },
    { overrides: { width: 450 } },
    390,
  ).width,
  450,
);
assert.equal(resolve({ appearance: { radius: 10 } }, {}, 390).radiusTL, 10);
assert.equal(
  resolve({ appearance: { borderWidth: 0, borderTop: 1 } }, {}, 390)
    .borderBottom,
  0,
);
assert.equal(
  resolve({ appearance: { widthMode: "full" } }, {}, 390).widthMode,
  "full",
);
assert.equal(
  resolve(
    { profiles: { old: { buttons: ["overview"] } } },
    { profile: "old" },
    390,
  ).items.length,
  1,
);
assert.equal(
  bindIdentity(
    {
      entity: "light.old",
      entityRegistryId: "id",
      hold_action: {
        action: "perform-action",
        target: { entity_id: "light.old" },
      },
    },
    [{ id: "id", entity_id: "light.new" }],
  ).hold_action.target.entity_id,
  "light.new",
);

const callbacks = new Map();
let serial = 0;
const clock = {
  set(fn) {
    callbacks.set(++serial, fn);
    return serial;
  },
  clear(id) {
    callbacks.delete(id);
  },
};
const flush = () => {
  for (const [id, fn] of [...callbacks]) {
    callbacks.delete(id);
    fn();
  }
};
const top = new VisibilityController(() => {}, clock),
  bottom = new VisibilityController(() => {}, clock);
top.configure({ position: "top", scrollMode: "idle", idleMs: 1500 });
bottom.configure({ position: "bottom", scrollMode: "idle", idleMs: 1500 });
top.scroll(20);
bottom.scroll(20);
assert.equal(top.hidden, true);
assert.equal(bottom.hidden, true);
flush();
assert.equal(top.hidden, false);
assert.equal(bottom.hidden, false);
top.configure({ position: "top", scrollMode: "always" });
top.scroll(20);
bottom.scroll(20);
assert.equal(top.hidden, false);
assert.equal(bottom.hidden, true);
bottom.dispose();
assert.equal(bottom.hidden, false);
assert.equal(callbacks.size, 0);
top.configure({ position: "top", scrollMode: "direction", idleMs: 100 });
top.scroll(30);
assert.equal(top.hidden, true);
flush();
assert.equal(top.hidden, true);
top.scroll(-5);
flush();
assert.equal(top.hidden, false);
top.scroll(30);
top.scroll(-5);
top.scroll(5);
flush();
assert.equal(top.hidden, true);
top.configure({ position: "top", scrollMode: "always" });
assert.equal(top.hidden, false);
assert.equal(callbacks.size, 0);
top.configure({ position: "top", scrollMode: "idle", scrollThreshold: 10 });
top.scroll(4);
assert.equal(top.hidden, false);
top.scroll(6);
assert.equal(top.hidden, true);
top.configure({ position: "top", scrollMode: "idle", scrollThreshold: 10 });
assert.equal(top.hidden, true);
flush();
assert.equal(top.hidden, false);
assert.equal(scrollDelta(40, 60), 20);
assert.equal(scrollDelta(60, 40), -20);
assert.equal(scrollDelta(40, 40), 0);
assert.equal(
  resolve(
    {
      motion: { scrollMode: "direction" },
      bars: {
        top: { position: "top", screens: { mobile: { hideOnScroll: false } } },
      },
    },
    {},
    390,
  ).scrollMode,
  "always",
);
assert.equal(
  resolve({ motion: { hideOnScroll: false } }, {}, 390).scrollMode,
  "always",
);
assert.equal(
  resolve(
    { motion: { scrollMode: "direction" } },
    { profile: "desktop_top" },
    1280,
  ).scrollMode,
  "always",
);
assert.equal(
  buttonPlacement({ spaceBefore: 12, offsetX: -8, anchorPercent: 80 }).before,
  12,
);
assert.equal(buttonPlacement({ offsetX: 500, anchorPercent: 150 }).anchor, 100);
assert.equal(
  placementCSS({ anchorPercent: 25 }, true).includes("left:25%"),
  true,
);
assert.equal(
  placementCSS({ anchorPercent: 25 }, false).includes("position:absolute"),
  false,
);
assert.equal(
  resolve({ appearance: { distribution: "manual" } }, {}, 390).items[1]
    .anchorPercent,
  50,
);

const original = {
  bars: { a: { name: "Keep" } },
  buttons: { b: { name: "Keep" } },
  appearance: { width: 444 },
};
const merged = mergePresetSettings(original, {
  bars: { a: { name: "Replace" }, c: { name: "New" } },
  buttons: { b: { name: "Replace" }, d: { name: "New" } },
});
assert.equal(merged.bars.a.name, "Keep");
assert.equal(merged.bars.c.name, "New");
assert.equal(merged.buttons.b.name, "Keep");
assert.equal(merged.buttons.d.name, "New");
assert.equal(merged.appearance.width, 444);
assert.equal(Object.keys(original.bars).length, 1);
assert.throws(() => mergePresetSettings(original, []));
assert.equal(previewClearance(95, true), 127);
assert.equal(previewClearance(95, false), 0);

const originalBar = {
  buttons: ["energy", "energy"],
  position: "bottom",
  reserve: 67,
  buttonOverrides: {
    energy: { offsetX: 9, hold_action: { action: "more-info" } },
  },
  screens: {
    mobile: {
      buttons: ["energy", "energy"],
      buttonOverrides: { energy: { iconSize: 29 } },
    },
  },
};
const legacyData = {
  bars: { sample: originalBar },
  appearance: { opacity: 0.7 },
  motion: { hideMs: 500 },
};
const draft = migrateSettings(legacyData);
const sample = draft.bars.sample;
const [one, two] = sample.placements;
assert.notEqual(one.id, two.id);
assert.equal(sample.reserveMode, "manual");
assert.equal(draft.motion.opacity, 0.7);
assert.equal(draft.motion.hideMs, 500);
assert.equal(sample.screens.mobile.placements[1].id, two.id);
assert.equal(sample.exceptions[one.id].offsetX, 9);
assert.equal(originalBar.placements, undefined);
assert.equal(JSON.stringify(migrateSettings(draft)), JSON.stringify(draft));
sample.exceptions[one.id].hold_action.action = "none";
const read = () => resolve(draft, { bar_id: "sample" }, 390).items;
assert.equal(read()[1].hold_action.action, "more-info");
assert.equal(read()[0].iconSize, 29);
assert.equal(read()[0].hold_action.action, "none");
assert.equal(
  resolve(
    draft,
    { bar_id: "sample", button_overrides: { energy: { iconSize: 34 } } },
    390,
  ).items[1].iconSize,
  34,
);
assert.equal(
  resolve(draft, { bar_id: "sample", overrides: { reserve: 50 } }).reserveMode,
  "manual",
);
assert.equal(
  resolve(draft, { bar_id: "sample", overrides: { reserveMode: "none" } })
    .reserveMode,
  "none",
);
console.log("Configuration, migration and visibility assertions passed");

const starter = { starter: "original" };
const originalTop = resolve(starter, { bar_id: "top" }, 390);
const originalBottom = resolve(starter, { bar_id: "bottom" }, 390);
assert.equal(originalTop.backgroundOpacity, 0.875);
assert.equal(originalTop.darkBackgroundOpacity, 0.875);
assert.equal(originalTop.darkBackground, "#000000");
assert.equal(originalTop.borderBottom, 1);
assert.equal(originalTop.borderTop, 0);
assert.equal(originalTop.radiusTL, 0);
assert.equal(originalTop.offset, 56);
assert.equal(originalBottom.backgroundOpacity, 0.925);
assert.equal(originalBottom.darkBackgroundOpacity, 0.925);
assert.equal(originalBottom.radiusBR, 0);
assert.equal(originalBottom.radiusTL, 25);
assert.equal(originalBottom.borderTop, 1);
assert.equal(originalBottom.hideMs, 1000);
assert.equal(originalBottom.showMs, 1000);
assert.equal(originalBottom.idleMs, 1500);
assert.equal(originalBottom.slidePx, 0);
assert.equal(originalBottom.scrollThreshold, 8.5);
assert.equal(originalBottom.easing, "ease-in-out");
assert.equal(resolve(starter, { bar_id: "bottom" }, 768).position, "inline");
assert.equal(resolve({}, { bar_id: "bottom" }, 390).hideMs, 250);
assert.ok(
  !/entity|registry|dashboardId|credential/i.test(
    JSON.stringify(migrateSettings(starter)),
  ),
);
assert.equal(
  resolve(migrateSettings(starter), { bar_id: "top" }, 390).items.length,
  7,
);
console.log("Original Collection checks passed");

const legacyEasing = resolve({ motion: { easing: "linear" } });
assert.equal(legacyEasing.hideEasing, "linear");
assert.equal(legacyEasing.showEasing, "linear");
const splitEasing = resolve({
  motion: { easing: "ease", hideEasing: "ease-in", showEasing: "ease-out" },
});
assert.equal(splitEasing.hideEasing, "ease-in");
assert.equal(splitEasing.showEasing, "ease-out");
assert.ok(
  placementCSS({ anchorPercent: 0 }, true).includes("--fnb-half-button"),
);
assert.ok(placementCSS({ anchorPercent: 100 }, true).includes("100% - var"));

const legacyFills = {
  appearance: { buttonBackground: true },
  buttons: {
    x: {
      show_background: true,
      state_background: true,
      icon: "mdi:star",
      tap_action: { action: "toggle" },
    },
  },
  bars: { top: { buttons: ["x"] } },
};
const migratedFills = migrateSettings(legacyFills);
assert.equal(migratedFills.appearance.buttonBackground, false);
assert.equal(migratedFills.buttons.x.show_background, false);
assert.equal(migratedFills.buttons.x.icon, "mdi:star");
assert.equal(migratedFills.buttons.x.tap_action.action, "toggle");
assert.equal(legacyFills.buttons.x.show_background, true);
migratedFills.buttons.x.show_background = true;
assert.equal(migrateSettings(migratedFills).buttons.x.show_background, true);
const preMigrationDashboard = {
  views: [
    {
      cards: [{ type: "custom:floating-nav-settings", settings: legacyFills }],
    },
  ],
};
const migratedDashboard = applySettingsSave(
  preMigrationDashboard,
  legacyFills,
  migratedFills,
);
assert.equal(
  migratedDashboard.views[0].cards[0].button_fill_recovery.buttons.x
    .show_background,
  true,
);

const gestureButton = {
  entity: "light.display",
  tap_action: {
    action: "perform-action",
    perform_action: "light.turn_on",
    targetSource: "associated",
    data: { brightness_pct: 40 },
  },
  double_tap_action: {
    action: "perform-action",
    perform_action: "light.turn_on",
    targetSource: "independent",
    target: { area_id: "test" },
    data: { transition: 2 },
  },
  hold_action: { action: "toggle" },
};
const activeDisplay = safeButton(
  gestureButton,
  { "light.display": { state: "on" } },
  resolve(),
  0,
);
assert.equal(activeDisplay.tap_action.target.entity_id, "light.display");
assert.equal(activeDisplay.tap_action.data.brightness_pct, 40);
assert.equal(activeDisplay.tap_action.targetSource, undefined);
const missingDisplay = safeButton(gestureButton, {}, resolve(), 0);
assert.equal(missingDisplay.tap_action.action, "none");
assert.equal(missingDisplay.double_tap_action.target.area_id, "test");
assert.equal(missingDisplay.double_tap_action.data.transition, 2);
assert.equal(missingDisplay.hold_action.action, "none");
