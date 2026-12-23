# Changelog

## 0.5.1 — Preview and editor continuity

v0.5.1 — Keep live draft previews at the top while scrolling, preserve editing context across application resume, play complete motion cycles, and choose existing or custom navigation destinations explicitly.

- Configure, Appearance, Motion Lab and Button Library automatically keep the preview visible when you scroll past it. The old bottom pin is removed.
- Draft controls and the preview remain synchronized through reattachment and configuration refresh. The editor preserves scroll position, sections, selections and unsaved settings.
- Active-state icons demonstrate spinning without installation.
- Motion Lab's Play animation control demonstrates hide, hidden delay and return using the current draft timing, movement and opacity. Animation comparison remains available.
- Select a discovered navigation destination or choose Custom navigation path. Unavailable saved paths are preserved.
- Existing color picker, action target controls and verified dashboard backup safeguards are retained.

Native Home Assistant Companion App testing and Marketplace installation remain separate verification steps.

## 0.5.0 — Dashboard protection and editor reliability

v0.5.0 — Install with automatic verified backups, keep recovery copies until you delete them, and continue editing after returning to the app. This update also adds a shared color picker and improves pinned previews, motion comparisons and action targeting.

- Install a saved bar on selected dashboard views and review the result with direct open and restore actions.
- Dashboard backups belong to the signed-in Home Assistant account. New backups require no app passphrase. Import earlier backups with the existing recovery passphrase.
- Keep backups until you explicitly delete them. Review and delete one, several, or all eligible copies. Pending and protected copies remain available.
- Preserve editor context as the app resumes. Pin the bar or button preview independently of navigation. Motion Lab keeps its transport with the preview.
- Use compact controls, searchable button selection, synchronized hex, spectrum and named color selection, and visibly different animation patterns.
- Choose the button’s default entity or independent targets when the action needs a target. Remove one target without discarding the others or changing action parameters.

## 0.4.1 — Navigation, actions and transparent buttons

v0.4.1 — Keep panel navigation accessible while editing, set action targets and parameters visually, and start with transparent button backgrounds.

- Returning to Nav Bars preserves the selected panel and draft. The preview stays below the navigation while scrolling, with optional bottom pinning.
- Tap, Double tap and Hold can configure a Home Assistant action separately. Use the button’s associated entity or choose an independent target. Parameters follow the selected action.
- Existing saved button backgrounds migrate once. The first save retains a recovery copy in the settings card. Download it from Backup & Restore if needed. Later intentional fills are preserved.
- Related controls and footer actions align on wide screens and reflow at narrow widths.

Verified with 133 resolver assertions, a populated v0.4.0 Chromium upgrade, Bubble Card 3.4.3, and Semgrep. Live Home Assistant action pickers and Companion App behavior remain separate checks.

## 0.4.0 — Preset Library and editor reliability

v0.4.0 — Save and reuse Configure, Appearance and Motion Lab presets. Choose from four Original Collection appearances, position buttons directly in Button spacing, and stop repeating motion previews with one control.

- Apply a preset to a bar or Global Defaults after reviewing its scope. Save changes to persist the draft.
- The Original Collection includes mobile and inline desktop/tablet versions of the top and bottom designs. Original buttons use transparent backgrounds.
- The editor keeps button identities and open sections when reordering. The Button Library picker includes search. Action buttons and nested sections share the same styling across panels.
- Existing installations, encrypted dashboard backups and manual YAML installation remain supported.

## 0.3.1 — Installation and recovery refinements

v0.3.1 — Install across selected dashboard views, protect recovery copies with encryption and fine-tune your bars with direct positioning and separate hide and return speed patterns.

- Unlock Dashboard Backup Library through a secure Home Assistant connection. Use a recovery passphrase you can retrieve on another device. Encrypt any existing recovery copies when prompted.
- Review installations before confirming. Each target dashboard gets a complete verified backup. Review the result on the actual dashboard before accepting it.
- Set percentage positions in Buttons & Order and choose friendly entity highlight states or a custom value.

## 0.3.0 — Original Collection

v0.3.0 — Try Original Top Bar, Original Bottom Bar and Original Motion independently. Preview each design before applying it. Administrators can install dashboard cards with verified backups and recover earlier layouts.

- New settings cards start with the Original Collection. Existing saved designs and card IDs stay in place.
- Find shared buttons by opening the selector. Highlight button when explains how state affects the icon.
- Review dashboard changes in Backup & Restore. Keep a separate administrator-only recovery dashboard for pending changes and up to five reviewed copies per dashboard.

Reload the frontend after updating. Keep your existing settings dashboard. Applying a preset changes the draft until you save it.

## 0.2.7 — Configuration and placement editing

v0.2.7 — Edit each bar in Configure, Appearance and Motion Lab. Reuse a button with different actions, restore inherited settings and test motion from the pinned preview. Existing bar IDs and dashboard cards stay in place.

- Choose Global Defaults in any Nav Bars panel. New bars copy the starting layout and follow appearance and motion defaults until you change them.
- Set independent actions, conditions and styles for repeated buttons. Use the restore icon to resume inheritance.
- Choose automatic, manual or no dashboard spacing. Adjust screen widths from the settings gear. Light and dark controls now match.
- Confirm saves, resets and changes to shared defaults. Promoting a category saves the entire draft once.

Reload the frontend after updating. Keep your existing settings dashboard. Export a backup before saving changes if you may need to roll back.

Populated v0.2.6 upgrade tested in Chromium with Bubble Card 3.4.3 and simulated Home Assistant services. See DEVELOPMENT.md for live verification limits.

## 0.2.6 — Management center

v0.2.6 — Find Navigation Bars, Button Library and Backup & Restore in a more compact editor. Search and duplicate shared buttons, edit global defaults directly, choose named colors and test motion for the selected bar. Existing configurations are preserved.

- Adjust the width of dedicated settings views and use responsive field groups, compact disclosures and adjacent help.
- Keep per-bar exceptions separate from library values. Retain storage schema 2.

## 0.2.5 — Marketplace versioning

v0.2.5 — Install this update to switch from a commit identifier to a numbered Marketplace release. Reload the frontend after installation. Existing bars, buttons and settings are preserved.

The standard release channel now includes the card previously distributed as the v0.2.4 prerelease. Only the version identifiers changed in the JavaScript.

## 0.2.4 — prerelease

v0.2.4 — Save and copy the selected bar, reset imported styling to shared defaults, and adjust alignment, sizing, borders and button placement. Preview light and dark button states, browse navigation destinations and test scrolling in Motion Laboratory. Existing settings are retained.

- Replace speculative starter rendering with saved dashboard lookup and explicit diagnostics.
- Correct Bubble Card group sizing and stale controls. Preserve schema 2 and legacy profile migration.
- Add state previews, native selectors, scoped appearance resets, help dialogs, verified copy and grouped backup controls.

## 0.2.3 — development candidate

v0.2.3 — Keep expanded settings open during customization, reserve scroll clearance for the pinned preview, and add Restore & Save / Merge & Save with Home Assistant save and readback verification. Existing settings and previews remain supported.

77 configuration assertions passed; live UI and release checks pending.

## 0.2.2 — development candidate

v0.2.2 — Individual button spacing, horizontal/vertical nudges and manual percentage placement. Shared scroll event routing with independent per-bar visibility controllers: always visible, hide during scrolling, or hide down/show up. Legacy hideOnScroll preferences remain supported. No legacy opacity helpers or Card-mod classes required. Development candidate; real-device and numbered Marketplace release checks pending.

- 68 configuration and visibility assertions passed; real browser tests pending.

## 0.2.1 — development candidate

v0.2.1 — Responsive global defaults with copy between screen sizes; live sticky/pinnable preview; independent corners, border edges, width modes, height, button distribution and sizing; clearer shared/custom settings and conditional visibility; backup downloads, file import and non-destructive preset merge. Save permissions are enforced by Home Assistant rather than a client-side administrator flag. Existing saved bars and buttons remain intact.

- 39 configuration assertions and syntax check passed. Live client and release checks pending.

## 0.2.0 — development candidate

v0.2.0 — Navigation Management Center. Open your existing Floating Nav Bar settings dashboard directly (no card editor). Create, duplicate, rename and delete independent bars; configure mobile/tablet/desktop visibility and behavior; manage shared buttons and global, bar and screen settings; preview and save changes. Existing legacy profiles are retained and converted to stable bar identifiers on explicit save. No dashboard recreation is required. Development candidate: live save, rendering, upgrade and numbered Marketplace release verification pending.

- Add native dashboard save with conflict check and readback verification.
- Add responsive named bars, shared button CRUD, visual overrides, non-interactive preview and import/export.
- Preserve legacy profile IDs and settings without automatic destructive migration.
- Expand configuration tests; live compatibility remains pending.


## 0.1.2 — Marketplace installation preview

v0.1.2 — Marketplace installation preview. Install as a Dashboard custom repository; Marketplace manages the JavaScript resource. Existing saved settings and profiles are unchanged. Remove any manually registered Floating Nav Bar resource before using the Marketplace-managed copy. Bubble Card is still required. Live installation and upgrade validation remain pending.

## 0.1.1 — development candidate
- Neutral default buttons and profiles; MIT license.
- Preserve explicitly saved user settings and instance overrides; legacy implicit defaults need to be saved before upgrade.
- Optional stable registry ID binding with fail-closed missing-identity behavior.
- Expanded configuration and safety tests.
- Manual install only. Live rendering, upgrade continuity, tag/release and Marketplace verification pending.

## 0.1.0 — development preview
- Reusable Bubble Card wrapper, shared settings, profiles, responsive examples, local fade/slide and defensive entity handling.
- Initial resolver checks and installation documentation.
