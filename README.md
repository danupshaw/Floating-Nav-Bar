# Floating Nav Bar

**Your dashboard. Your navigation. Your way.**

Floating Nav Bar is a customizable navigation toolbar for Home Assistant, powered by [Bubble Card](https://github.com/Clooos/Bubble-Card). Keep your favorite dashboard shortcuts and device controls within easy reach without permanently sacrificing valuable screen space.

On a phone, your navigation bars can float at the top and bottom of the screen, smoothly slide away and fade as you scroll, then return when you stop. On a tablet or desktop, use the same shared buttons in a stationary, inline toolbar wherever you want.

Edit your appearance, animation settings, and shared buttons in one place rather than maintaining copies across every dashboard.

> **Development preview — v0.1.2.** This is an early, experimental build. The configuration logic has passed initial checks, but real-device rendering and compatibility testing are still pending. Use a separate test dashboard before adding it to dashboards you rely on.

> ⚠️ **Important:** This is an independently maintained community project provided without warranty or guaranteed support. Install and use it at your own risk. Please review the [Disclaimer, Warranty, and Support](#-disclaimer-warranty-and-support) section before proceeding.

## Contents

- [What can it do?](#what-can-it-do)
- [How it works](#how-it-works)
- [Requirements](#requirements)
- [Installation](#installation)
- [Adding navigation bars](#adding-navigation-bars)
- [Global settings](#global-settings)
- [Customizing buttons](#customizing-buttons)
- [Profiles and overrides](#profiles-and-overrides)
- [Updating and uninstalling](#updating-and-uninstalling)
- [Troubleshooting](#troubleshooting)
- [Development status and roadmap](#development-status-and-roadmap)

## What can it do?

- **Floating navigation:** position a toolbar at the top or bottom of a dashboard.
- **Disappearing navigation:** hide toolbars during scrolling and restore them after a configurable idle delay.
- **Stationary navigation:** place inline toolbars in the normal dashboard layout, with no fading, or keep a fixed toolbar visible all the time.
- **Shared settings:** change opacity, animation timing, colors, spacing, icons, labels, and navigation destinations centrally.
- **Responsive layouts:** show different instances at different screen widths using Home Assistant's built-in visibility rules.
- **Reusable profiles:** organize shared buttons into different arrangements for different dashboards or devices.
- **Device-local animations:** scrolling is processed in the browser, rather than changing a shared Home Assistant helper every time a user scrolls.
- **Status-aware buttons:** use entity states to color icons and optionally animate them. Missing or unavailable entities are handled defensively.
- **Space reservation:** keep dashboard content clear of floating bars at the beginning or end of a view without a separate spacer card.
- **Fewer dependencies:** the new positioning and animation wrapper does not require Card-mod.

## How it works

Floating Nav Bar is a **custom frontend card**, not a backend integration. One JavaScript file registers both the navigation bar and its settings card. Bubble Card renders the underlying buttons.

```text
Home Assistant
  Floating Nav Settings dashboard
      |  shared appearance, motion, profiles and buttons
      +-- Phone dashboard: floating top and bottom bars
      +-- Tablet dashboard: inline toolbar
      +-- Desktop dashboard: customized inline toolbar
```

Settings are stored in a normal Home Assistant dashboard configuration, not in a phone's local storage. Active bars check that configuration approximately every 30 seconds, so saved changes can be shared across dashboards and devices. Reloading the frontend is another way to retrieve saved settings. Scrolling itself does not require server calls.

## Requirements

| Component | Requirement |
| --- | --- |
| Home Assistant | Target development version: 2026.12.0 |
| Bubble Card | Target development version: 3.4.3; install it first |
| Dashboard | Storage-mode settings dashboard; access to dashboard and resource editing |
| Installation | Marketplace with GitHub connection, or optional manual file access |

The target versions are not a confirmed compatibility range. Older versions, browsers, and Companion app behavior have not yet been verified. No additional helpers, automations, CSS files, backend integration, or Card-mod installation are required by Floating Nav Bar. Custom icon packs are optional when using their icons.

Marketplace packaging is included. Install the root JavaScript file through Marketplace using the custom repository URL; manual installation remains an alternative. This preview has not yet been live-validated.

## Update summary — v0.1.2

v0.1.2 — Marketplace installation preview. Install as a Dashboard custom repository; Marketplace manages the JavaScript resource. Existing saved settings and profiles are unchanged. Remove any manually registered Floating Nav Bar resource before using the Marketplace-managed copy. Bubble Card is still required. Live installation and upgrade validation remain pending.

For upgrades from 0.1.0, save explicit copies of your former built-in button definitions and profiles before upgrading to neutral defaults. Existing explicit settings are not rewritten. Registry access and live rendering remain unverified.

## Installation

### 1. Install Bubble Card

Install [Bubble Card](https://github.com/Clooos/Bubble-Card) through your Home Assistant community card manager, following its installation instructions. Ensure its dashboard resource is already registered.

### 2. Install Floating Nav Bar through Marketplace

1. Open **Settings → Marketplace → Add from link**.
2. Enter `https://github.com/danupshaw/Floating-Nav-Bar` and choose Add. Connect GitHub if requested.
3. If the content type is requested, choose **Dashboard** (called Plugin or Frontend in older HACS versions).
4. Open Floating Nav Bar and install the available development build. Until a numbered GitHub Release is published, Marketplace may display a commit hash rather than 0.1.2.
5. Reload the frontend. Marketplace manages the dashboard resource automatically when resources are storage-managed. If you manage resources in YAML, use the resource URL shown by the install dialog.

The Marketplace requires public custom repositories. Do not make a repository containing personal configuration history public. The package contains neutral defaults only; personal settings belong in your own Home Assistant dashboard.

If you previously registered a manual Floating Nav Bar resource, back up your settings and remove the old resource entry before loading the Marketplace-managed copy. Keep the settings dashboard and card configurations intact.

### 3. Optional manual alternative

If you are not using Marketplace, copy [floating-nav-bar.js](floating-nav-bar.js) into `/config/www/`, then add `/local/floating-nav-bar.js?v=0.1.2` as a JavaScript module in Settings → Dashboards → Resources. Do not use both installation methods at once.

### 4. Create your global settings dashboard

Go to **Settings → Dashboards → Add dashboard** and create a regular dashboard with the following settings:

| Field | Value |
| --- | --- |
| Title | Floating Nav Settings |
| URL path | `floating-nav-settings` |
| Suggested icon | `mdi:tune` |

Make sure users who use the bars can read this dashboard. Do not restrict it to administrators if those users need access. Only trusted dashboard editors should be allowed to change its configuration.

Open this dashboard, enter edit mode, select Add card → Manual, and paste the following starter settings. Add **exactly one** settings card to this dashboard.

```yaml
type: custom:floating-nav-settings
settings:
  appearance:
    showLabels: true
  profiles:
    top:
      buttons: [overview, energy, settings]
    bottom:
      buttons: [overview, energy, settings]
    desktop_top:
      buttons: [overview, energy, settings]
    desktop_bottom:
      buttons: [overview, energy, settings]
  buttons:
    overview:
      name: Overview
      icon: mdi:home
      tap_action:
        action: navigate
        navigation_path: /lovelace
    energy:
      name: Energy
      icon: mdi:lightning-bolt
      tap_action:
        action: navigate
        navigation_path: /energy
    settings:
      name: Settings
      icon: mdi:cog
      tap_action:
        action: navigate
        navigation_path: /config
```

This is a general-purpose starting configuration with Overview, Energy, and Settings shortcuts. Adjust navigation paths to match your own installation and permissions.

The built-in defaults are now neutral, using only standard Home Assistant navigation routes. Customize them to match your dashboard paths and permissions.

A copy of the starter is available at [examples/public-starter-settings.yaml](examples/public-starter-settings.yaml).

### 5. Add your first navigation bar

Create a separate test dashboard or view. Enter dashboard edit mode, select Add card → Manual, and paste:

```yaml
type: custom:floating-nav-bar
profile: top
```

Add some ordinary dashboard cards beneath it, enough to make the page scroll. You can also add a bottom bar after the other cards:

```yaml
type: custom:floating-nav-bar
profile: bottom
```

For a complete scrollable test view, see [examples/demo-view.yaml](examples/demo-view.yaml). In the raw configuration editor, append that example to the existing views list, aligning its title with existing view entries. Do not replace your whole dashboard or add a second views key.

### 6. Test your installation

- Check that the buttons render and navigate to the intended destinations.
- Scroll down and up, then stop; the floating bars should return after the idle delay.
- Change a global setting and save the settings dashboard. Wait for the next settings refresh or reload the frontend.
- Test light/dark appearance, mobile orientation, and wider screens before using it in daily dashboards.

## Adding navigation bars

Add as many instances as you need, each as a separate manual card. Place top bars near the start of a view, bottom bars near the end, and inline bars wherever they fit.

### Mobile and desktop on the same dashboard

Add a floating bar for narrow screens:

```yaml
type: custom:floating-nav-bar
profile: top
visibility:
  - condition: screen
    media_query: "(max-width: 767px)"
```

Add a stationary bar for wider screens:

```yaml
type: custom:floating-nav-bar
profile: desktop_top
visibility:
  - condition: screen
    media_query: "(min-width: 768px)"
overrides:
  align: left
  width: 700
```

These are two distinct card instances sharing a button catalog. The visibility rules decide which appears. Adjust the breakpoint for your screens. You can do the same with the bottom and desktop_bottom profiles.

### Floating but always visible

```yaml
type: custom:floating-nav-bar
profile: bottom
overrides:
  hideOnScroll: false
```

### Inline anywhere

```yaml
type: custom:floating-nav-bar
profile: desktop_top
```

Inline cards remain in the normal dashboard layout and do not disappear during scrolling.

## Global settings

Open the Floating Nav Settings dashboard, enter dashboard editing mode, and edit the Floating Nav Bar Settings card. The visual editor exposes common controls. Save the card and the dashboard through Home Assistant's normal editing workflow.

| Category | Available controls |
| --- | --- |
| Appearance | Maximum width, visible/hidden opacity, background opacity, light/dark background colors, border color, corner radius, padding, button gap, icon size, button height, labels and button backgrounds |
| Positioning | Left/center/right alignment, horizontal offset, profile top/bottom/inline position, vertical offset and reserved space |
| Motion | Hide on scroll, separate hide and return durations, idle delay, slide distance and easing |
| Shared buttons | Label, icon, entity ID, navigation path, label visibility, active/inactive icon colors, active state and optional spin |
| Advanced | Additional profiles, ordered button lists, action objects, door-state highlighting and profile-specific overrides |

Opacity values range from 0 (transparent) to 1 (opaque). Sizes, offsets and slide distance are measured in pixels; timings are in milliseconds. Use six-digit hex colors such as #ffffff.

Default animation values:

| Setting | Default |
| --- | --- |
| Hide duration | 250 ms |
| Return duration | 400 ms |
| Idle delay | 1500 ms |
| Slide distance | 60 px |
| Easing | ease-in-out |

The advanced JSON editor edits the complete saved settings object. Apply JSON in the editor, then save the dashboard. The settings panel is not yet a standalone, live-preview control panel; that is planned for a later release.

## Customizing buttons

A profile is an ordered list of IDs from a shared button catalog. Define a button once and reference it wherever needed.

For example, to add a lights shortcut, merge this into the settings card's settings.buttons section, changing the entity ID to an entity that exists in your home:

```yaml
lights:
  name: Living Room
  icon: mdi:lightbulb
  entity: light.living_room
  activeState: "on"
  activeColor: "#ffd700"
  inactiveColor: "#808080"
  tap_action:
    action: more-info
  hold_action:
    action: toggle
```

Add lights to a profile's buttons list to show it. Bubble Card handles supported tap, hold and double-tap actions. Confirm the intended target and action before using device controls. Navigation-only buttons do not require a device entity.

Common action definitions are available through the advanced configuration; the visual navigation-path field is intended specifically for navigation actions.

If an explicitly configured entity is missing or unavailable, the wrapper attempts to preserve navigation and disable explicit device actions instead of breaking the entire toolbar. Actual action and rendering behavior still need device testing.

## Profiles and overrides

| Profile | Intended placement |
| --- | --- |
| top | Floating header |
| bottom | Floating footer |
| desktop_top | Inline toolbar |
| desktop_bottom | Inline toolbar |


Create additional profiles through advanced JSON or the settings card YAML. For example, add this to settings.profiles:

```yaml
tablet:
  position: inline
  hideOnScroll: false
  reserve: 0
  buttons: [overview, lights, energy]
```

Then use profile: tablet on any navigation card.

Settings are applied in this order:

**Built-in defaults → Global settings → Selected profile → Instance overrides**

Individual buttons inherit built-in values, then shared catalog values, then optional instance button_overrides. A global change will not replace a value explicitly overridden at a more specific level.

For fixed bars, reserve controls the amount of layout space left at the instance's position. Set reserve to 0 if you already provide your own spacer. Offset controls distance from the relevant edge; bottom positioning also includes the browser's bottom safe-area inset.

For a separate set of global settings, use the settings_dashboard option with the path of another accessible dashboard containing exactly one settings card.

## Updating and uninstalling

### Marketplace updates

Open Settings → Updates and review the available release summary and version. If the repository has no published release yet, the available build may be identified by its commit hash. Back up settings before updating; do not delete the settings dashboard. Reload the frontend after installation. For pre-releases, enable the repository's Pre-release switch when a pre-release is published.

### Manual updates

- Back up your dashboard configurations and existing JavaScript file.
- Read [CHANGELOG.md](CHANGELOG.md) for version-specific changes.
- Replace the JavaScript file with the intended new version.
- Edit the existing resource URL to use the new version query string. Do not register a second copy.
- Reload the frontend and verify settings and navigation.

Home Assistant may cache frontend resources for an extended period. Updating the version query string helps force a fresh download.

### Uninstall or roll back

Remove Floating Nav Bar instances from your dashboards, then uninstall it through Marketplace if installed there. For manual installations remove its resource registration and JavaScript file yourself. Optionally remove the dedicated settings dashboard only if you no longer want its settings. Other Bubble Cards do not need to be removed. Keep a backup of shared settings if you intend to reinstall.

To roll back an update, restore the previous JavaScript and resource version and restore settings from backup if their schema has changed.

## Troubleshooting

| Symptom | Things to check |
| --- | --- |
| Custom element doesn't exist | File location, resource URL, JavaScript module type, frontend cache |
| Buttons fail to render | Bubble Card installation/version, browser console, entity IDs |
| Buttons go to the wrong dashboard | Shared catalog navigation paths and selected profile |
| Settings do not propagate | Correct settings dashboard path, read permissions, exactly one settings card, saved dashboard, refresh interval |
| Bar overlaps content | Profile offset, reserve, instance placement, screen visibility rules |
| Bar doesn't hide | Floating position, hideOnScroll, editor/preview mode, scroll container compatibility |
| Duplicate bars | Overlapping visibility conditions or duplicate instances |
| Icons are missing | Valid icon identifiers and required custom icon packs |

For a bug report, include Home Assistant and Bubble Card versions, Floating Nav Bar version, browser or Companion app, screen/device type, relevant sanitized YAML, and steps to reproduce. Screenshots or a short recording help considerably. Do not include access tokens, private URLs or sensitive configuration.

## Development status and roadmap

### Available in v0.1.2
- Reusable frontend wrapper, local scroll engine and initial animation/positioning logic.
- Central settings card editor, shared button catalog, profiles and per-instance overrides.
- Manual installation examples and configuration resolver checks.

### 0.1.x — Testing and refinement
- Verify rendering, actions, scrolling and global settings propagation on real devices.
- Refine spacing, icon distribution, state colors, safe-area handling and compatibility.
- Neutral factory defaults are implemented; Marketplace metadata is included in 0.1.2.

### 0.2.x — Expanded customization
- Dedicated settings experience with a live preview.
- Visual profile creation and duplication, button ordering, icon/entity/action selectors and placement controls.
- Additional scroll modes, responsive presets, diagnostic tools and settings import/export.

### 0.3.x — Migration and stability
- Improve migration documentation, targeted rollback, compatibility checks and regression testing.

### 1.0.0 — Public-ready release
- Cross-browser and accessibility testing, documented compatibility, clean distribution and verified numbered Marketplace releases.

See the [development roadmap](ROADMAP.md) and [changelog](CHANGELOG.md) for further information. Planned features are not promises of availability or delivery dates.

Known limitations: the settings editor and Bubble Card rendering have not yet been verified on live clients; fixed positioning can be affected by Home Assistant layout and clipping changes. Live theme updates, action propagation, nested scroll containers and exact icon styling require testing. The current toolbar uses an evenly distributed button group, not individually positioned left/right groups.

## License

[MIT License](LICENSE). Copyright (c) 2026 Dan Upshaw.

## Credits

Created by Dan Upshaw. Thanks to the Home Assistant community and [Clooos](https://github.com/Clooos) for Bubble Card, which provides the button-rendering foundation. This is an independent project, not an official Home Assistant or Bubble Card product.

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
