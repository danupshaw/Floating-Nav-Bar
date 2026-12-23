# Development and release checks

- No scheduled or ordinary push-triggered validation during unfinished development. Documentation-only changes do not trigger functional checks.
- Run focused tests locally as needed. Run the complete GitHub Actions validation deliberately at each completed version or before publishing a release, if a workflow exists. Do not publish stable releases with known failed checks; record results and pending live tests honestly.
- Cancel superseded validation runs for the same ref; consolidate commits and validation where practical.
- Do not create recurring testing/notification automations without owner approval. Warn Dan Upshaw before initiating batches of remote checks that may send multiple GitHub emails. Do not suppress failure results or modify personal notification settings.
- Preserve existing installation and release mechanisms. Manual testing may still be required; unfinished work may remain untested without generating recurring emails.
- Do not add automatic validation workflows merely to implement this policy; this repository currently has no workflow directory on its default branch.

## Reproduce the 0.3.0 checks

Run from the repository root with the previous commit available in Git history. The distributable is floating-nav-bar.js in the root, as named by hacs.json. Storage schema 2 is independent of the release number.

```sh
node --check floating-nav-bar.js
node tests/resolver.test.mjs
# Python dependencies include playwright and PyYAML.
BUBBLE_JS=/path/to/Bubble-Card/dist/bubble-card.js CHROMIUM=/path/to/chromium python tests/browser.py
```

The Chromium run used Bubble Card v3.4.3, synthetic storage and registry data, stubbed Lovelace WebSocket requests, and a selector event double. The test loads 3b5594d (v0.2.7) or the specified PREVIOUS_REF, persists populated settings, then loads the new resource at the same origin. It checks copied YAML, simultaneous bars, rename, binding and conditional display, failure diagnostics, real Bubble Card DOM dimensions, mixed borders, blur, placement, viewport changes, pinned clearance, action and disclosure continuity, motion, nested scroll, reduced motion, cleanup, merge, replacement and failed readback. Tested CSS viewport sizes included 320×660, 390×844, 844×390, 820×1180 and 1280×720.

The previous bottom group could have zero height with absolute children. Constrain the bottom container, alignment lane and group as a unit. Keep generated CSS numeric or validated. Recreate changed Bubble Card configurations to prevent stale actions. Preserve the child on unchanged signatures. Verify against the real dependency when updating it.

Pending checks include the live HA picker menus, permissions and saves, physical touch targets, dashboard containing blocks, Companion App, and the actual Marketplace update. Use a test installation with the previous build. Record installed and available versions, inspect Settings → Updates and compare the summary with RELEASE_NOTES.md before installation. Check that the release tag, downloaded JavaScript and displayed version agree after reload. Compare saved settings and installed instances. A hash remains unverified.

## Management center coverage

Run tests/browser.py with PREVIOUS_REF set to 59f724c for the v0.2.5 upgrade and 0801482 for the older commit build. The additional checks cover a simulated Sections width constraint, cleanup in a mixed view, shared button IDs and copies, bar exceptions, delete confirmation, direct global edits, screen inheritance, named swatches, the three gesture menus with 83 entries, keyboard selection, and container widths down to 320 pixels.

The dedicated view adjustment temporarily sets --ha-view-sections-column-max-width on the enclosing hui-sections-view only after checking the saved layout. Other layouts retain their width. Recheck this frontend hook when Home Assistant changes its Sections implementation. Color selectors use the native ui_color and color_rgb schemas. Resolve named colors from theme variables and store normalized hex. The browser harness substitutes selector events and the outer layout. It cannot verify native menus, an actual Marketplace installation, or the Companion App.

## 0.2.7 migration and validation

Keep schema 2. The ordered buttons array remains readable. A parallel placements list links each occurrence to its persistent ID. Screen layouts reuse matching occurrences. Exceptions are keyed by placement ID. Clone nested legacy actions independently. Materialize missing IDs in the draft and persist them only through save. The runtime uses temporary deterministic IDs for unsaved legacy input. The original dashboard object remains the conflict baseline.

The release passed syntax checks, 91 resolver, migration and visibility assertions, and Chromium interaction checks with Bubble Card 3.4.3. The populated upgrades from 494bb07 and 0801482 retained the stored baseline across reload, saved references, order, conditional bindings, placement offsets and existing styling. Verified independent repeated gestures and resets, duplication, cancellation, category promotion, equal-valued exceptions, viewport validation, theme geometry and sticky transport clearance. Measured fixed card boxes, including automatic, manual, none, inline, disabled, repeated and scroll-hidden cases.

The browser tests use simulated HA data and storage, registered selector and dialog doubles, and browser fallbacks. They exercise the real JavaScript and Bubble Card DOM. They do not establish physical device behavior, live HA dialog appearance, actual dashboard placement or a Marketplace install. Verify those separately. No backend history or database migration applies.

## 0.3.0 verification

Cross-checked the repeating top and bottom styling across five archived source configurations. The registered scroll watcher supplied the per-event threshold and idle timer. Archived CSS supplied transition duration, colors, dimensions and edge rules. Use the README portability notes for the intended adaptations. Never commit the source archives or watcher.

113 Node assertions and Chromium tests cover the populated upgrade, factory initialization, breakpoint boundary, no overlap at 320 and 390 px, preview isolation, cancellation, category application and restoration, scroll threshold, delayed return, draft recovery, blocked backup, conflict, installation, replacement, removal, acceptance and undo. The management tests use simulated WebSocket storage and real Bubble Card 3.4.3. They cannot establish live server storage permissions, device behavior or upgrade completion. Confirm those on a test installation before relying on recovery.

## 0.3.1 validation

Run the browser suite with PREVIOUS_REF=043fba6. The simulated storage fixture exercises encrypted persistence, wrong-passphrase rejection, another browser connection, blocked backup writes, conflict detection, installation, replacement, removal, bulk writes, Panel skipping, and surgical undo. The JavaScript and Bubble Card DOM run in Chromium. Verify live HA storage, native elements, backup access, rendering and physical iOS resume separately.

Use the authenticated Home Assistant dashboard API. The dashboard configuration read endpoint must be treated as readable independently of sidebar visibility. Store only encrypted recovery records in the recovery dashboard after conversion. The passphrase and derived key belong in memory. Never commit dashboard exports or test with production modifications.

## 0.4.0 validation

Reviewed shared standards v1.2.0 at `d2a3f15731791c725a9f1c1d078af0e43a4b930a`. The project baseline is `130218e841e46533e758f17839c34b0c512b4afd`, with v0.3.1 as the upgrade fixture. Replay the Chromium suite with Bubble Card v3.4.3 and either `PREVIOUS_REF=v0.3.1` or `PREVIOUS_JS` pointing to the exact published baseline. WebSocket storage and native HA selector events are simulated. Test the actual mounted selectors and iOS foreground resume separately.

Presets are additive to schema 2. Built-ins are generated independently of user storage. A user preset captures one category and can include per-screen values. Configure applies by stable button identity and remaps placement references for copies. Missing Button Library entries block application. The legacy original fill correction matches original profile geometry and untouched starter definitions at resolution time, preserving explicit user and placement fills.

Security verification runs the external Semgrep JavaScript rules against the distributable. Dashboard writes and encrypted recovery remain under their existing authenticated, verified Backup Library path. Use only disposable dashboard fixtures for regression testing.

Release checks used 119 resolver assertions and the Chromium workflow against the v0.3.1 configuration fixture. The added browser coverage verifies preset confirmation, category isolation, save/reload and restoration, independent placement references, repeat cancellation, and manual anchors in the preview and mounted Bubble Card. Rendered layout checks cover 320, 820 and 1280 pixel widths in light and dark, alongside the previous landscape and pinned-control cases.

Semgrep 1.145.0 ran 67 external JavaScript rules with no findings or parser errors. The Express server-only SSRF rule was excluded because the distributed resource runs in the browser. The JavaScript rule pack used SHA-256 `745b13761f38588a36695be1da76b251369d4f6f61c22122a21e4386eae46b90`.

## 0.4.1 validation

Reviewed shared standards v1.6.0 at `ac0b15d1a8a7c7b00df5b00d4ad7415c7c13938f`. Upgraded a populated v0.4.0 fixture from `92fad49e562bc0bf281c00ff43774ee4fc7ab8ba`. The button-fill migration marker is independent of the storage schema. The before-image is written with the settings card and verified on readback. Dashboard installation and recovery use their existing transaction paths.

The Chromium suite exercises real pointer navigation across all panels, pinned previews, rendered light and dark layouts, service metadata selector events, resolution of an associated entity and independent target serialization. It uses real Bubble Card 3.4.3 with simulated Home Assistant data and selectors. The 133 resolver assertions include migration idempotence and action payload checks. Semgrep ran 67 applicable JavaScript rules with zero findings. Native Home Assistant picker rendering, device execution and Companion App acceptance were not exercised.

## 0.5.0 validation

The baseline is the published v0.4.1 build at `be188d27009f0726831d158feeefa8e83f2f4456`. Shared standards v1.6.0 were reviewed at `ac0b15d1a8a7c7b00df5b00d4ad7415c7c13938f`. The picker follows the hex, spectrum and named-color interaction reviewed in Flicker Fox at `065315eb782c5692dcc03a5108b2dd52de87feb3`.

Use `PREVIOUS_REF=v0.4.1` or provide the exact previous release asset through `PREVIOUS_JS` when replaying the Chromium harness. The harness mounts Bubble Card 3.4.3 with synthetic dashboards, a simulated WebSocket storage API and native selector event doubles. It tests complete backup readback, refusal to write after a failed backup, target conflicts, protected and bulk deletion, restoration with a new backup, and import of older encrypted history. It also checks first-edit preview response across repeated simulated backgrounding and delayed refresh, saved action target removals, color picker synchronization and rendered motion comparison. Browser checks cover portrait and landscape widths from 320 to 1280 px, both themes, panel navigation and pinned transport clearance.

Home Assistant Core 2026.11.0's frontend user store reads and writes against the authenticated connection's own user ID and awaits the underlying storage save. Each recovery transaction has its own key in that store. AES-GCM protects the recovery payload from being exposed as plain dashboard configuration. The encryption key lives in the same account-scoped store, so access control depends on Home Assistant and does not protect against server filesystem compromise. No new backup is written to Lovelace or shipped in an application settings export. Earlier backups are imported without changing the old recovery dashboard. The dashboard and user storage APIs offer no atomic compare-and-swap across devices. Complete readbacks detect a mismatch and preserve a recovery record.

The external Semgrep 1.145.0 scan used 36 browser-applicable JavaScript rules. Express server rules and a React-specific rule do not apply to this plain JavaScript resource. The original rule pack SHA-256 is `745b13761f38588a36695be1da76b251369d4f6f61c22122a21e4386eae46b90`. Live server restart persistence, native Home Assistant selector rendering, physical Companion App backgrounding and live dashboard placement require a disposable Home Assistant installation and device access.

## 0.5.1 validation

The baseline is published v0.5.0 at `eb4c3c07e1f789aebd58b0322abda8e4f7ad357e`. Shared standards v1.6.0 at `ac0b15d1a8a7c7b00df5b00d4ad7415c7c13938f` and their autonomous execution standard were reviewed. The previous release removed the sticky declaration in favor of manual bottom pinning. The new preview dock remains in flow and follows the actual visible scrollport, including nested and clipped hosts and the visual viewport. It does not pin selectors or application navigation.

Previously every attachment could rebuild the editor; late selector registration and asynchronous configuration replacement could also rebuild it. Preserve the attached editor, scope reconstruction checkpoints to the account and dashboard, and verify differing clean configurations against current storage before accepting them. Discard obsolete index-only scroll offsets rather than applying them to potentially different containers. Reject stale callbacks and incoming refreshes that would overwrite newer or dirty drafts. These are demonstrated frontend failure paths, not proof that every physical Companion App interruption has the same cause. Preview animation shares the runtime icon style and motion controller, with explicit visible, hiding, hidden and returning phases.

Syntax, resolver/migration tests and the complete Chromium harness passed against v0.5.0 with Bubble Card 3.4.3. Tests include nested scroll geometry; 320, 390, 820, 844 and 1280 pixel widths; portrait/landscape and light/dark themes; coarse-pointer action group geometry; actual CSS animation state; comparison and repeated complete-cycle playback; explicit path selection, unavailable path preservation and persistence; repeated background/foreground and connection events, Chromium freeze/resume, same-element reattachment and replacement, delayed divergent configuration reads, dirty draft and editing context preservation, and saved configuration/installed fixture checks. The existing color, multi-target removal and verified backup/install/restore/delete regression checks passed. Home Assistant WebSocket responses, dashboard storage, native selector events and icon glyphs are simulated; no live dashboards were modified. Native iOS/Android Companion App behavior, native HA menus and live backup/install/restore remain pending physical acceptance.

Independent Semgrep 1.145.0 external browser-applicable JavaScript scan: 37 rules, zero findings, zero parser errors, approximately 100% parsed. Original rule pack SHA-256 `745b13761f38588a36695be1da76b251369d4f6f61c22122a21e4386eae46b90`; filtered pack SHA-256 `766d8aa51e0016e1959d3846f4c45b9d1df3099722a2d24fc6df3d0dd93bf80c`. Tested distributable SHA-256 `f040a5ac2f038a1c0ed18b45b579e5abc6a4e589e1f98447e2e953ffd5acacf5`. No new shipped dependencies or dashboard write/recovery transaction changes.
