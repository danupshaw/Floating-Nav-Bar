# Floating Nav Bar

**Navigation Management Center · v0.4.1**

v0.4.1 — Keep panel navigation accessible while editing, set action targets and parameters visually, and start with transparent button backgrounds.

[Release notes](RELEASE_NOTES.md) · [Validation](DEVELOPMENT.md) · [Changelog](CHANGELOG.md)

A Home Assistant dashboard card powered by Bubble Card. Store shared navigation in one dashboard and reuse it across views and screen sizes.

## Original Collection

![Illustrated light and dark bars fading and returning together](examples/original-collection.svg)

*Animated illustration with sample icons. Reduced-motion clients can show a still frame.*

| Built-in appearance | Recovered design |
| --- | --- |
| Original Mobile Top | 47 px height, 87.5% white or black fill, square corners and a light gray lower rule. |
| Original Mobile Bottom | 65 px height, 92.5% white or black fill, 25 px upper corners and a gray upper rule. |
| Original Desktop / Tablet Top | 47 px inline strip with transparent bar and button fills. |
| Original Desktop / Tablet Bottom | 65 px inline strip with transparent bar and button fills. |

**Original Mobile Motion** fades the bar out over one second after a single scroll movement above 8.5 CSS pixels. It fades back over one second after 1.5 seconds without scrolling. Both fades slow at the start and finish. **Original Desktop / Tablet Stationary** keeps the bar visible. Choose Mobile, Tablet or Desktop in **Settings for screen** before applying a preset to that screen alone.

The originals use a centered 510 px maximum width. The mobile top sits 56 px below the top edge, including the recovered margin. The bottom respects the device safe area. Shared widths and gaps can shrink to fit the available space. Original state colors are represented using portable button styling. The exact device icons and legacy Bubble Card module effects depend on the installation. The original floating-only 28 px sidebar adjustment above 800 px does not apply to the inline variants.

## Preset Library

Choose a saved bar or Global Defaults with **Select a bar**. Each of **Configure**, **Appearance** and **Motion Lab** has its own **Select preset** menu. Preview is temporary. **Apply preset** shows the destination and screen scope before editing the draft. **Save changes** persists the draft.

Open **Manage presets** to save the current panel, duplicate a preset, rename it, update its settings or delete it. Built-ins are read-only. Reapply one to restore its original design, or duplicate one to customize it. Built-in Configure starters reference the portable default navigation buttons. Configure presets made from an existing bar reference your Button Library entries. The editor lists missing references and blocks application until they are available. Save buttons and their preset together in a configuration backup when moving between installations.

An all-screen snapshot retains the source panel’s overrides and inherited positions. A screen-specific snapshot captures that screen’s settings. Applying to one screen leaves the other scopes in place. Applying to Global Defaults updates the selected category and affects inheriting bars after save. Apply to an individual bar to change only that bar. Application backups include user presets. Merge preserves existing IDs and Restore replaces the draft.

Starter shortcuts use standard icons and built-in navigation. Sample device shortcuts start with no action. Choose entities and actions in Button Library using the native pickers and discovered destinations. State colors depend on your own bindings. No private helper, dashboard export or external scroll script is needed.

## Installation

1. Install Bubble Card through Home Assistant Marketplace.
2. Open Settings → Marketplace → Add from link and enter https://github.com/danupshaw/Floating-Nav-Bar. Choose Dashboard if prompted. Install the available build. Choose the numbered release when upgrading an older commit-based installation.
3. Open an existing dashboard containing a Floating Nav Settings card, or create a storage-mode dashboard with path `floating-nav-settings`. Add one manual card:
```yaml
type: custom:floating-nav-settings
settings: {starter: original}
```
For a new empty dashboard's raw configuration editor, use [examples/settings-dashboard.yaml](examples/settings-dashboard.yaml). For existing settings dashboards, do not replace saved YAML.
4. Exit edit mode. The management center is visible directly on the dashboard. No new backend integration, restart or manual resource registration is required for Marketplace installs.
5. Create or select a bar, configure it, save changes, then use Copy card YAML. Add that YAML to any dashboard as an individual manual card.

Requires Home Assistant 2026.11+ for Marketplace and Bubble Card (development target 3.4.3). Actual compatibility must be verified on a live client. Admin privileges are required to save dashboard settings. The settings dashboard must be readable by every user whose bars depend on it.

## Find your settings

- **Nav Bars** keeps the selected bar, screen and preview theme across Configure, Appearance and Motion Lab. Choose **Global Defaults** in the same selector to edit the protected template. The pin moves the preview to the bottom. Open **Manage** in Configure to rename, duplicate or delete an individual bar.

- **Button Library** lets you browse or search reusable shortcuts by label, icon, entity or ID. Edit a button directly. Reset individual appearance values to use default styling. Duplicate creates an independent copy with a new ID, including the original actions, themes, conditions and bindings. Rename keeps the ID. Deletion lists affected bars before removing the shortcut from their layouts.
- **Backup & Restore** groups export, merge and replacement options separately.

Dedicated single-column Sections views with a single settings card can expand to 1440 pixels without changing dashboard YAML. Shared views keep their own width. The editor uses the available container width to place related fields side by side. On narrow screens, the groups stack.

## Configure and install a bar

Open the settings dashboard outside edit mode. Create, duplicate or select a bar. Add shortcuts from **Button Library**, arrange them, then select **Save & Copy YAML**. Saving writes all current edits. Home Assistant must allow the write and return the saved settings before copying proceeds. **Copy card YAML** checks the saved dashboard again. Paste the result into a manual card on the destination dashboard.

```yaml
type: custom:floating-nav-bar
bar_id: "top"
settings_dashboard: "floating-nav-settings"
```

Keep the generated ID and dashboard path together. Renaming the bar preserves its ID. Changing the settings dashboard URL requires updating the path in installed cards. Existing profile references still work. Keep exactly one settings card on the source dashboard and grant readers access. Do not edit the same settings concurrently. The readback check detects mismatches but cannot make concurrent writes atomic.

## Dashboard installation and recovery

Administrators can open **Configure → Dashboard Installations** for a saved bar. Unlock backups first, then choose dashboards and review the configuration discovered in each view. Use **Install on Dashboard** to select views, choose Install, Replace or Skip, and review the batch. Floating bars go near their configured edge. Inline bars use the section and card position you select. Existing cards, including nested Floating Nav Bar cards added manually, appear under **Existing installations**. Check for legacy navigation where the manager reports Bubble Card content.

The manager writes to listed storage dashboards with direct card lists or Sections grid groups. Use Copy card YAML for YAML, Panel, strategy and unsupported layouts. Panel views support a single root card, so the manager skips them. The management dashboard and recovery dashboard are excluded. Mixed screen layouts use the first applicable floating position when choosing automatic placement.

The recovery dashboard stores encrypted full configurations and transaction records. Use HTTPS or another secure browser context with Web Crypto. Set a recovery passphrase of at least 16 characters and keep it somewhere retrievable. Use the same passphrase to unlock on other devices. The application keeps the unlocked key in memory. Home Assistant's dashboard listing flag alone does not protect the configuration API. The library encrypts its records using AES-GCM with a PBKDF2-derived key. If upgrading with older unencrypted records, unlock and confirm encryption before making any further changes. Until converted, prior snapshots remain in the previously used dashboard format. Changes require a complete persisted backup and a fresh conflict check.

In **Backup & Restore → Dashboard Backup Library**, review transactions and open affected dashboards before accepting. The library compares pending records with the current saved configuration. Undo reverses matching card changes and keeps unrelated edits when the card location can be identified safely. Full restore replaces the dashboard and backs up the current configuration first. When the current state cannot be safely identified, review the backup and recover manually. Select protection for copies you want to retain. Pending records remain protected. Application Settings controls the retained count of reviewed, unprotected backups. Downloads use JSON or the same structured data as YAML 1.2.

Home Assistant's dashboard API has no atomic compare-and-swap. The manager checks before writing and compares the complete readback. A matching configuration confirms the write. Visual checks and acceptance happen separately. An unexpected readback remains pending for recovery.

Editor context and unsaved settings can resume within the same signed-in browser tab using session storage. Clearing storage, closing the tab, or restarting the app can lose an unsaved draft. Save important changes. A changed baseline requires reconciliation before saving.

## Inheritance and placement

**Configure** defines the button list, order, spacing, distribution and placement exceptions. Global Defaults supplies a starting arrangement. Changing it leaves existing layouts alone. Reset Configure to copy the current starting arrangement into an existing bar. Duplicating a bar assigns new bar and placement IDs while retaining shared button references and screen overrides.

Add the same library button more than once. Open **Individual button placements** to change one occurrence’s tap, hold, double tap, visibility or style. A local action replaces the shared gesture. Resetting the gesture links it to the current parent or shared action again.

**Appearance** controls position, offsets, visibility, dimensions, borders, button defaults and matching light and dark sections. **Motion Lab** controls scroll behavior, opacity and timing. Both categories inherit dynamically. The order is factory, global, global screen, bar, bar screen, shared button, placement, placement screen and supported instance overrides.

Edit any setting directly. A highlighted restore icon (`mdi:restore`) marks a stored exception, even when its value matches the inherited value. Confirm a reset to remove the exception and follow future changes. Section resets affect the displayed group. **Screen tools** copies or removes one screen’s exceptions in the current category. Category resets cover all screens. Placement styling belongs to Configure.

**Settings for screen** sets the edit scope. On All screens the separate Preview screen changes only the simulation. Use the gear for **Application Settings**. By default Mobile includes 767 CSS pixels, Tablet covers 768–1023 and Desktop starts at 1024. Desktop always starts one pixel above the tablet maximum.

To promote a design, choose the bar and panel, select one screen or All screens, then use the matching **Save … as global default** action. This promotes the effective values for that category and saves the whole draft once, including unrelated pending edits. Existing local exceptions remain. Check the confirmation before proceeding. Changes to global Appearance or Motion affect inheriting bars after save.

**Reserve dashboard space** uses the installed card’s location. Put a top bar before the content and a bottom bar after it. Automatic measures the floating bar and its edge offset, including the bottom safe area. Manual keeps a fixed pixel amount. None allows overlap. Bars on the same edge share the largest reservation. Temporary hiding keeps that space. Disabled and inline bars add none. Legacy numeric reservations retain their manual amount.

- Fixed width is capped by available space. Full width uses the available row. Content width shrinks to fit up to the maximum. Alignment becomes visible when spare space remains. Inline bars use their card width.
- Zero height follows button size. Allow space for buttons, padding and borders when setting an explicit height. Reserve dashboard space separately for floating bars. Use independent edges for a top-only border. Blur is easiest to see over detailed content with a translucent background.
- Automatic spacing uses the selected distribution. Relative width allocates flexible space by weight. Manual percentage positions are editable directly in **Button spacing**. **Button Order** manages membership and sequence. The 0% and 100% positions account for the button width. Check intermediate positions for overlap. Adjust spacing and offsets carefully and check for overlapping targets at the narrowest width.

Button backgrounds start transparent. On upgrade, the settings editor and installed bars use transparent button fills. The first verified save retains a pre-migration snapshot in the settings card. Backup & Restore can export that snapshot with the old fills intact. Bar container backgrounds are unchanged. Explicit per-card YAML overrides remain under the dashboard owner’s control.

## Buttons and previews

Use the icon and entity pickers, RGB picker or hex entry, and individual Tap, Double tap and Hold action editors. Use Perform action to choose a service and configure the target and parameters the Home Assistant editor exposes. **Use the button’s associated entity** follows its saved binding. **Choose an independent target** uses the action’s own target. An unresolved associated target leaves the action disabled. Older clients can use the available Home Assistant field selectors or Advanced action JSON. Search destinations by name or path under dashboards, views and panels. The list reflects the current account. A discovered dashboard ID can follow a changed URL when Home Assistant retains the ID. Hand-entered paths and changed view slugs may need manual correction. Advanced JSON is optional.

New entity selections bind to registry IDs. Missing bindings disable dependent controls. Reselect legacy unbound entities to establish identity. Conditional visibility controls display only. Highlight button when controls the active color and optional rotation. Pick a monitored entity and its required state. Unknown, unavailable and missing readings hide the shortcut.

The sticky preview can float at the bottom. Switch between Home Assistant, light and dark previews without changing the dashboard theme. The catalog shows inactive, active and unavailable examples without running actions. Use the bar preview for local overrides and spacing. Preview size is constrained by the editor.

Choose **Named colors** to browse Home Assistant’s theme colors with swatches, or **Color spectrum** to select a color visually or enter hex. A named selection saves the current RGB value so a later theme change leaves the chosen color intact. In a navigation gesture, search the bounded destination list, use arrows and Enter to select, or Escape to dismiss. Custom paths are still available.

Confirmations use Home Assistant’s ha-dialog when registered and a browser modal otherwise. The editor uses Home Assistant’s ha-selector with color_rgb, ui_color, icon, entity, ui_action and navigation where available. When the named selector is unavailable, a compact swatch list uses available theme variables and basic browser colors. The action editor supplies its own navigation picker. Clients that have not loaded these components can use browser color and text inputs, entity suggestions, service and action controls and discovered paths. Visual icon browsing and custom collections depend on the native picker. Existing advanced actions remain available as JSON.

## Motion Lab

Select a bar and screen. Preview position is temporary. Motion edits change the selected draft scope. Choose separate **Hide speed pattern** and **Return speed pattern** settings. Use **Stop repeating animation** to cancel the loop and restore the visible preview. Compare the five acceleration patterns using the same one-second demonstration. The transport stays with the preview while you scroll. From left to right the controls hide, return, play a complete cycle, scroll down, scroll up, stop scrolling, repeat and reset. The sample dashboard also accepts scrolling. Tests leave saved settings unchanged. Reset ends the cycle. Idle mode returns after inactivity. Direction mode waits for upward movement before starting the return delay. Inline and always-visible bars stay visible. Hidden controls are inert. Reduced motion suppresses sliding and transitions. No opacity helpers or Card-mod classes are needed.

## Backup and restore

The editor prepares older layouts in memory and assigns persistent placement IDs on save. Download or copy the current draft before changing it. Confirm creation, duplication, renaming, deletion, resets, imports, saves and discards. Cancel keeps the draft intact. Load a JSON file or paste its contents. **Merge into draft** adds missing IDs and keeps existing entries. **Restore to draft** replaces the configuration after confirmation. Save changes explicitly, or use **Merge & Save** or **Restore & Save** in the management center to write immediately with readback verification. When using the dashboard card editor, use its own Save button. Keep personal backups private.

## Troubleshooting

If the card cannot resolve a bar, read its diagnostic, check the saved source path and permissions, and copy fresh YAML from the selected bar. A loading or failed request no longer presents starter buttons. Settings refresh approximately every 30 seconds. If a style appears unchanged, check screen and button overrides first. For a version shown as a hash, check for a published GitHub Release and whether prereleases are visible before reinstalling. A tag alone does not establish release distribution.

## Updating

For Marketplace installations, open Settings → Updates or the project's Marketplace page and refresh repository information. Install the available build, reload the frontend and verify the version shown on the existing settings dashboard. Do not delete the settings dashboard or old card configurations. If previously installed manually, remove the duplicate manual resource before using the Marketplace resource.

Manual alternative: copy floating-nav-bar.js to /config/www/ and register /local/floating-nav-bar.js?v=0.3.1 as a JavaScript module. Do not combine manual and Marketplace resources.

## License and credits

MIT — see [LICENSE](LICENSE). Created by Dan Upshaw. Thanks to [Clooos and Bubble Card](https://github.com/Clooos/Bubble-Card) and the Home Assistant community. Independent project.

## ⚠️ Disclaimer, Warranty, and Support

This project is independently developed and maintained on a voluntary basis. It is made available to the community in the hope that others will find it useful.

### No Warranty

This software is provided **"as is" and "as available," without warranty of any kind, either express or implied.** No guarantees are made regarding its functionality, reliability, stability, security, compatibility, performance, or continued development.

Installation and use of this software are entirely at your own risk.

### User Responsibility

By choosing to install or use this software, you assume responsibility for maintaining, troubleshooting, and recovering your own Home Assistant installation.

Users are strongly encouraged to maintain current backups before installing, updating, or modifying this software.

To the fullest extent permitted by applicable law, the developer assumes no responsibility or liability for data loss, system instability, configuration changes, service interruptions, incompatibilities, or other damages resulting from the installation, use, update, or removal of this software.

### Support and Bug Reporting

Bug reports, feature requests, constructive feedback, and community contributions are welcomed and encouraged. Please submit these through the repository's GitHub Issues section.

While I genuinely want to help users resolve problems and improve the software, my availability to provide support is limited by my professional and personal commitments.

Support is provided on a voluntary, best-effort basis. No guarantee is made regarding:

- Responses to reported issues or support requests.
- Timelines for investigating or resolving problems.
- Availability of bug fixes or software updates.
- Compatibility with future Home Assistant releases.
- Continued maintenance or development.
- The ability to repair or restore affected Home Assistant installations.

Users should be prepared to independently troubleshoot and resolve problems that may arise.

I appreciate your understanding, patience, and willingness to contribute to making this project better for everyone.

— Dan Upshaw
