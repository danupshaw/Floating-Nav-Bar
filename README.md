# Floating Nav Bar

**v0.2.3 — Navigation Management Center (development candidate)**

v0.2.3 — Keep expanded settings open during customization, reserve scroll clearance for the pinned preview, and add Restore & Save / Merge & Save with Home Assistant save and readback verification. Existing settings and previews remain supported.

Development candidate. Live rendering, persistence, populated upgrade, and numbered Marketplace release checks remain pending.

A reusable Home Assistant frontend card powered by Bubble Card. Configure shared navigation, device shortcuts, floating or inline bars, and responsive behavior from one directly usable dashboard panel.

## Installation

1. Install Bubble Card through Home Assistant Marketplace.
2. Open Settings → Marketplace → Add from link and enter https://github.com/danupshaw/Floating-Nav-Bar. Choose Dashboard if prompted. Install the available build. If a numbered release has not been published, Marketplace may identify the build by commit hash.
3. Open an existing dashboard containing a Floating Nav Settings card, or create a storage-mode dashboard with path `floating-nav-settings`. Add one manual card:
```yaml
type: custom:floating-nav-settings
settings: {}
```
For a new empty dashboard's raw configuration editor, use [examples/settings-dashboard.yaml](examples/settings-dashboard.yaml). For existing settings dashboards, do not replace saved YAML.
4. Exit edit mode. The management center is visible directly on the dashboard. No new backend integration, restart or manual resource registration is required for Marketplace installs.
5. Create or select a bar, configure it, save changes, then use Copy card YAML. Add that YAML to any dashboard as an individual manual card.

Requires Home Assistant 2026.11+ for Marketplace and Bubble Card (development target 3.4.3). Actual compatibility must be verified on a live client. Admin privileges are required to save dashboard settings. The settings dashboard must be readable by every user whose bars depend on it.

## Management center

- **Nav Bars:** create, duplicate, rename and delete independently configured bars. Stable identifiers survive renames. Rearrange shared buttons; set individual appearance overrides; preview mobile, tablet and desktop; simulate hide/return; set per-screen visibility, position, spacing, animation and button lists. Copy card YAML.
- **Buttons:** shared catalog, icon/label, entity selection, state colors, spin, conditional visibility and tap/hold/double-tap actions. Advanced action objects can be entered as JSON. Device entity selection attempts to bind the stable registry ID; unresolved new bindings disable dependent actions. Existing unbound legacy entries remain as saved until explicitly reselected.
- **Global defaults:** opacity, colors, border, blur, width, spacing, icon size, labels, transition timing, scroll sensitivity and editable screen-width breakpoints.
- **Import/export:** copy or import settings JSON. Imports remain drafts until Save.
- **Save changes:** explicit dashboard save (permissions enforced by Home Assistant) through Home Assistant's Lovelace WebSocket API. Reads fresh dashboard configuration, checks for conflicting settings changes, changes only the single settings card, saves and rereads for verification. Reload/discard retrieves the saved copy. This is not an atomic multi-user compare-and-swap; avoid editing the same dashboard concurrently.

The existing settings card becomes the panel automatically when the updated JavaScript loads. It does not automatically create a dashboard or register a new sidebar integration. No dashboard editor is needed after initial placement.

## Screen defaults and live preview

Choose Global defaults → Settings for screen → All, Mobile, Tablet or Desktop. Use Customize to set a value, or Use shared setting to inherit it. Copy settings from another screen to reuse its appearance and animation values. The sticky preview can also be pinned to float while editing. Preview is illustrative, not a live device control.

## Backup and presets

Restore & Save replaces the current configuration after confirmation and immediately saves it. Merge & Save adds missing bars and buttons without replacing existing entries and immediately saves. Both use the normal conflict check and readback verification. Draft-only options remain available. A failed save leaves the draft unsaved and reports the error.

Open Backup & restore to download settings as JSON, load a file or paste JSON. Merge presets adds only missing bar/button identifiers; it does not overwrite existing entries. Restore backup replaces the unsaved draft; Save changes is required to persist either operation. Keep personal preset files private. Button conditional visibility is optional: leave the entity blank to always display the button. A required state controls when it appears.

## Button placement and scrolling

In Nav Bars, open Individual button placement & appearance. Set space before/after (pixels), horizontal/vertical adjustment (pixels) or relative button width. For exact positions select Manual percentage placement in Appearance and set each button's horizontal percentage (0–100). Unspecified manual positions are evenly spaced. Avoid overlapping controls; actual Bubble Card layout must be verified on the target screen.

In Appearance & animation or screen-specific settings, choose Scroll visibility behavior: Always visible, Hide while scrolling, or Hide down, show up. The idle delay controls return timing; inline bars always remain visible. Legacy hideOnScroll booleans are interpreted at their original configuration scope. Scroll listeners are shared, reference-counted and rediscovered across open dashboard shadow roots. Hidden bars are inert and do not intercept pointer events. Reduced-motion CSS remains active. No legacy opacity sensor, helper, scroll resource or Card-mod class is needed; existing legacy resources are not removed.

## Add a bar

```yaml
type: custom:floating-nav-bar
bar_id: top
settings_dashboard: floating-nav-settings
```

Use the generated YAML from the panel for newly created bars. For a custom settings dashboard path, keep its generated settings_dashboard value. Old profile-based YAML still resolves the same legacy profile ID. Top, bottom, desktop_top and desktop_bottom remain available as initial bars. Additional legacy profiles are migrated unchanged. The selected bar's screen rules use browser viewport width, not device model or user-agent.

Settings precedence: factory appearance/motion → global defaults → global screen defaults → bar → selected screen → instance overrides. Shared buttons → bar/screen button overrides → instance button_overrides. The panel supports shared button visibility conditions; advanced JSON allows screen button lists and additional supported configuration. Existing HA card visibility conditions remain in effect, so remove obsolete conditions if you want the new internal responsive controls to determine visibility.

## Settings and safety

Settings are stored in the existing Lovelace dashboard. Active bars read shared settings approximately every 30 seconds; scrolling is browser-local. No private installation-specific defaults are included. Save settings before navigating away. The preview is non-interactive and illustrative; test actual Bubble Card rendering and actions in a separate dashboard. Built-in defaults are standard HA navigation shortcuts. Keep personal settings outside GitHub. Back up configuration before updating.

## Updating

For Marketplace installations, open Settings → Updates or the project's Marketplace page and refresh repository information. Install the available build, reload the frontend and verify the version shown on the existing settings dashboard. Do not delete the settings dashboard or old card configurations. If previously installed manually, remove the duplicate manual resource before using the Marketplace resource.

Manual alternative: copy floating-nav-bar.js to /config/www/ and register /local/floating-nav-bar.js?v=0.2.3 as a JavaScript module. Do not combine manual and Marketplace resources.

## Status, tests and roadmap

Run `node --check floating-nav-bar.js` and `node tests/resolver.test.mjs`. See [CHANGELOG.md](CHANGELOG.md), [ROADMAP.md](ROADMAP.md) and [RELEASE_NOTES.md](RELEASE_NOTES.md). Configuration assertions cover legacy migration, identity, responsive rules, inheritance and conflict detection. Live admin save, actual rendering, mobile/desktop layout, browser performance, action propagation, and populated upgrade tests remain pending. Settings changes are not validated in a live browser by these unit tests. Advanced button grouping, dedicated per-device visibility, automatic sidebar registration and richer previews are future work. No numbered release or Marketplace live update is claimed until verified.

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
