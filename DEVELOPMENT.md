# Development and release checks

- No scheduled or ordinary push-triggered validation during unfinished development. Documentation-only changes do not trigger functional checks.
- Run focused tests locally as needed. Run the complete GitHub Actions validation deliberately at each completed version or before publishing a release, if a workflow exists. Do not publish stable releases with known failed checks; record results and pending live tests honestly.
- Cancel superseded validation runs for the same ref; consolidate commits and validation where practical.
- Do not create recurring testing/notification automations without owner approval. Warn Dan Upshaw before initiating batches of remote checks that may send multiple GitHub emails. Do not suppress failure results or modify personal notification settings.
- Preserve existing installation and release mechanisms. Manual testing may still be required; unfinished work may remain untested without generating recurring emails.
- Do not add automatic validation workflows merely to implement this policy; this repository currently has no workflow directory on its default branch.

## Reproduce the 0.2.6 checks

Run from the repository root with the previous commit available in Git history. The distributable is floating-nav-bar.js in the root, as named by hacs.json. Storage schema 2 is independent of the release number.

```sh
node --check floating-nav-bar.js
node tests/resolver.test.mjs
# Python dependencies include playwright and PyYAML.
BUBBLE_JS=/path/to/Bubble-Card/dist/bubble-card.js CHROMIUM=/path/to/chromium python tests/browser.py
```

The Chromium run used Bubble Card v3.4.3, synthetic storage and registry data, stubbed Lovelace WebSocket requests, and a selector event double. The test loads 7a9d06d or the specified PREVIOUS_REF, persists populated settings, then loads the new resource at the same origin. It checks copied YAML, simultaneous bars, rename, binding and conditional display, failure diagnostics, real Bubble Card DOM dimensions, mixed borders, blur, placement, viewport changes, pinned clearance, action and disclosure continuity, motion, nested scroll, reduced motion, cleanup, merge, replacement and failed readback. Tested CSS viewport sizes were 390×844, 844×390, 820×1180 and 1280×720.

The previous bottom group could have zero height with absolute children. Constrain the bottom container, alignment lane and group as a unit. Keep generated CSS numeric or validated. Recreate changed Bubble Card configurations to prevent stale actions. Preserve the child on unchanged signatures. Verify against the real dependency when updating it.

Pending checks include the live HA picker menus, permissions and saves, physical touch targets, dashboard containing blocks, Companion App, and the actual Marketplace update. Use a test installation with the previous build. Record installed and available versions, inspect Settings → Updates and compare the summary with RELEASE_NOTES.md before installation. Check that the release tag, downloaded JavaScript and displayed version agree after reload. Compare saved settings and installed instances. A hash remains unverified.

## Management center coverage

Run tests/browser.py with PREVIOUS_REF set to 59f724c for the v0.2.5 upgrade and 0801482 for the older commit build. The additional checks cover a simulated Sections width constraint, cleanup in a mixed view, shared button IDs and copies, bar exceptions, delete confirmation, direct global edits, screen inheritance, named swatches, the three gesture menus with 83 entries, keyboard selection, and container widths down to 320 pixels.

The dedicated view adjustment temporarily sets --ha-view-sections-column-max-width on the enclosing hui-sections-view only after checking the saved layout. Other layouts retain their width. Recheck this frontend hook when Home Assistant changes its Sections implementation. Color selectors use the native ui_color and color_rgb schemas. Resolve named colors from theme variables and store normalized hex. The browser harness substitutes selector events and the outer layout. It cannot verify native menus, an actual Marketplace installation, or the Companion App.
