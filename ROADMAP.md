# Development roadmap

## 0.1.2 — Marketplace packaging
- Root hacs.json and single-file Dashboard plugin distribution.
- Verify custom repository installation, version, resource registration, settings retention and numbered release update in Home Assistant.

## 0.1.1 — neutral defaults and installation candidate
- Neutral navigation shortcuts; no installation-specific entity IDs or dashboard names in distributable defaults.
- MIT license; retain explicit saved settings and per-instance overrides.
- Optional stable entity registry bindings, fail closed when unavailable; verify against live Home Assistant.
- Test upgrade from 0.1.0 with explicitly saved former defaults, then test fresh installs and renamed/reused entity IDs.

## 0.1.x — rendering and behavior
- Verify mobile/desktop, safe areas, theme, scroll behavior, touch, modal stacking, navigation, actions and global settings propagation.
- Refine button distribution, temperature coloring and diagnostics.
- Verify independent behavior across devices; add browser lifecycle tests.

## 0.2 — expanded settings
- Dedicated control panel, live preview, profile editor, drag/reorder, icon/entity/action selectors, responsive presets and import/export.
- Improve identity migration and validation.

## 0.3 — migration and stability
- Document targeted rollback, preserve existing settings, verify clean installation and upgrade continuity.
- Complete manual distribution validation.

## 1.0 — public-ready
- Cross-browser, accessibility and regression checks; versioned GitHub releases and Marketplace packaging after verification.
