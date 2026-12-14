# Floating Nav Bar

**Navigation Management Center · v0.2.6**

v0.2.6 — Find Navigation Bars, Button Library and Backup & Restore in a more compact editor. Search and duplicate shared buttons, edit global defaults directly, choose named colors and test motion for the selected bar. Existing configurations are preserved.

[Release notes](RELEASE_NOTES.md) · [Validation](DEVELOPMENT.md) · [Changelog](CHANGELOG.md)

A Home Assistant dashboard card powered by Bubble Card. Store shared navigation in one dashboard and reuse it across views and screen sizes.

## Installation

1. Install Bubble Card through Home Assistant Marketplace.
2. Open Settings → Marketplace → Add from link and enter https://github.com/danupshaw/Floating-Nav-Bar. Choose Dashboard if prompted. Install the available build. Choose the numbered release when upgrading an older commit-based installation.
3. Open an existing dashboard containing a Floating Nav Settings card, or create a storage-mode dashboard with path `floating-nav-settings`. Add one manual card:
```yaml
type: custom:floating-nav-settings
settings: {}
```
For a new empty dashboard's raw configuration editor, use [examples/settings-dashboard.yaml](examples/settings-dashboard.yaml). For existing settings dashboards, do not replace saved YAML.
4. Exit edit mode. The management center is visible directly on the dashboard. No new backend integration, restart or manual resource registration is required for Marketplace installs.
5. Create or select a bar, configure it, save changes, then use Copy card YAML. Add that YAML to any dashboard as an individual manual card.

Requires Home Assistant 2026.11+ for Marketplace and Bubble Card (development target 3.4.3). Actual compatibility must be verified on a live client. Admin privileges are required to save dashboard settings. The settings dashboard must be readable by every user whose bars depend on it.

## Find your settings

- **Navigation Bars** keeps the selected bar and preview theme available across Configure, Global Defaults and Motion Laboratory. The pin icon moves the preview to the bottom. Open **More** to duplicate or delete a bar.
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

## Inheritance and placement

Appearance starts with factory settings, followed by global defaults, global screen defaults, the bar and its screen overrides. Shared button styles and local overrides refine individual shortcuts. Explicit instance overrides win at their supported scope. A specific button setting such as icon size overrides its bar default. Screen choices use viewport width. Global defaults include mobile and tablet breakpoints and a copy control for other screen sizes.

Edit the all-screen values directly under **Global Defaults**. The bar selector controls the preview here. Choose a screen to set a specific default, or **Use all-screen default** to restore inheritance. Copying settings takes a snapshot. **Review bar overrides** opens the local appearance controls. To adjust only one bar’s use of a shortcut, open **Configure → Individual button placement & appearance**.

Imported bars can explicitly set almost every appearance value. Inspect **Appearance & animation overrides**, then choose **Use shared setting** for one value or **Reset Appearance to Shared Defaults** for this bar and its screens. The latter clears local button styling too. Names, order, actions, entity bindings, visibility, motion, offsets and manual anchors remain. Choose **Reset screen appearance** to limit changes to one screen. Re-enable manual distribution to use saved anchors after a reset. Shared catalog styles remain independent.

- Fixed width is capped by available space. Full width uses the available row. Content width shrinks to fit up to the maximum. Alignment becomes visible when spare space remains. Inline bars use their card width.
- Zero height follows button size. Allow space for buttons, padding and borders when setting an explicit height. Reserve dashboard space separately for floating bars. Use independent edges for a top-only border. Blur is easiest to see over detailed content with a translucent background.
- Automatic spacing uses the selected distribution. Relative width allocates flexible space by weight. Manual percentage positions the button center inside the row. Leave half a button at either end. Adjust spacing and offsets carefully and check for overlapping targets at the narrowest width.

## Buttons and previews

Use the icon and entity pickers, RGB picker or hex entry, and individual tap, hold and double-tap action editors. Search destinations by name or path under dashboards, views and panels. The list reflects the current account. A discovered dashboard ID can follow a changed URL when Home Assistant retains the ID. Hand-entered paths and changed view slugs may need manual correction. Advanced JSON is optional.

New entity selections bind to registry IDs. Missing bindings disable dependent controls. Reselect legacy unbound entities to establish identity. Conditional visibility controls display only. Pick a monitored entity and its required state. Unknown, unavailable and missing readings hide the shortcut.

The sticky preview can float at the bottom. Switch between Home Assistant, light and dark previews without changing the dashboard theme. The catalog shows inactive, active and unavailable examples without running actions. Use the bar preview for local overrides and spacing. Preview size is constrained by the editor.

Choose **Named** to browse Home Assistant’s theme colors with swatches, or **Spectrum** to select a color visually or enter hex. A named selection saves the current RGB value so a later theme change leaves the chosen color intact. In a navigation gesture, search the bounded destination list, use arrows and Enter to select, or Escape to dismiss. Custom paths are still available.

The editor uses Home Assistant’s ha-selector with color_rgb, ui_color, icon, entity, ui_action and navigation where available. When the named selector is unavailable, a compact swatch list uses available theme variables and basic browser colors. The action editor supplies its own navigation picker. Clients that have not loaded these components can use browser color and text inputs, entity suggestions, service and action controls and discovered paths. Visual icon browsing and custom collections depend on the native picker. Existing advanced actions remain available as JSON.

## Motion Laboratory

Select a bar and screen. Preview position is temporary. Motion edits change that screen’s draft. From left to right the controls hide, return, play a complete cycle, scroll down, scroll up, stop scrolling, repeat and reset. The sample dashboard also accepts scrolling. Tests leave saved settings unchanged. Reset ends the cycle. Idle mode returns after inactivity. Direction mode waits for upward movement before starting the return delay. Inline and always-visible bars stay visible. Hidden controls are inert. Reduced motion suppresses sliding and transitions. No opacity helpers or Card-mod classes are needed.

## Backup and restore

Download or copy the current draft before changing it. Load a JSON file or paste its contents. **Merge into draft** adds missing IDs and keeps existing entries. **Restore to draft** replaces the configuration after confirmation. Save changes explicitly, or use **Merge & Save** or **Restore & Save** in the management center to write immediately with readback verification. When using the dashboard card editor, use its own Save button. Keep personal backups private.

## Troubleshooting

If the card cannot resolve a bar, read its diagnostic, check the saved source path and permissions, and copy fresh YAML from the selected bar. A loading or failed request no longer presents starter buttons. Settings refresh approximately every 30 seconds. If a style appears unchanged, check screen and button overrides first. For a version shown as a hash, check for a published GitHub Release and whether prereleases are visible before reinstalling. A tag alone does not establish release distribution.

## Updating

For Marketplace installations, open Settings → Updates or the project's Marketplace page and refresh repository information. Install the available build, reload the frontend and verify the version shown on the existing settings dashboard. Do not delete the settings dashboard or old card configurations. If previously installed manually, remove the duplicate manual resource before using the Marketplace resource.

Manual alternative: copy floating-nav-bar.js to /config/www/ and register /local/floating-nav-bar.js?v=0.2.6 as a JavaScript module. Do not combine manual and Marketplace resources.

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
