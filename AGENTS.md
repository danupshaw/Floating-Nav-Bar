# Mandatory shared development standards

The authoritative source is [Upshaw HA Design and Development Standards](https://github.com/danupshaw/Upshaw-HA-design-and-development-standards).

Before any design, development, testing, maintenance or release work, retrieve the current default-branch README, AGENTS.md and all applicable standards from that repository using authenticated access if necessary. Record the exact reviewed commit and declared version in the development handoff or release record. Apply mandatory and relevant conditional requirements; document departures from recommendations. Do not maintain duplicate copies of shared standards here. Project-specific instructions supplement the master standards; only explicitly owner-approved exceptions override them. Disclose conflicts or inability to retrieve the standards; do not assume compliance or publish unverified work. Updating the master does not automatically modify this application.

## Retained project-specific instructions

## Marketplace release channel

For ordinary Marketplace updates, publish a numbered, non-draft GitHub Release on the standard channel with the tested JavaScript attached. A prerelease alone cannot fulfill a standard-channel update request. Verify the eligible release list and the update entity separately from the GitHub release list.

## Installation-independent identity acceptance criterion

Never hardcode installation-specific entity IDs, device IDs, area IDs, device names or private dashboard paths in distributable code or defaults. Use supported discovery/registries and durable user settings; stable identity takes priority over mutable names. Test fresh installation, renamed/reused IDs, new devices and preference preservation. Never publish personal configuration archives. Maintain the MIT license and the approved disclaimer. Report unverified live checks as pending.

## Scroll visibility standard

Floating Nav Bar owns visibility, opacity, transforms, and interaction gating through one shared scroll event engine with independent per-bar state. Never require legacy opacity helpers, Card-mod classes, or dashboard-specific CSS. Preserve settings and test top/bottom parity, independent modes, nested scrolling, navigation cleanup, configuration changes, dialogs, reduced motion and mobile/desktop behavior before verified release. Do not automatically remove legacy components.

## Frontend release checks

Keep dashboard resolution distinct from factory initialization. Never substitute starter actions on a failed read. Preserve the saved ID and configuration scope. Prefer native Home Assistant selectors and permission-aware discovery. Exercise the distributed card with real Bubble Card markup and measure rendered controls. Identify mocked services, selector doubles and untested devices explicitly.

## Configuration scope

Keep the Button Library independent of bar selection. Edit authoritative library and all-screen global fields directly. Keep local exceptions within bars and their screen scopes. Tests must distinguish preview selection from edit scope and cover copies, references and resets.

## Permanent management center architecture

- Preserve Nav Bars (Configure, Appearance, Motion Lab), Button Library and Backup & Restore. Keep the gear for application-wide viewport definitions. Retain bar selection and preview context across panels.
- Protect Global Defaults in the selector. Copy Configure into new bars. Inherit Appearance and Motion dynamically. Keep a stable ID for each placement and remap IDs when copying bars. Never edit a shared action through a placement.
- Edit directly. Determine local ownership by key presence. Use accessible mdi:restore controls and delete keys to resume inheritance. Confirm consequential changes and explain scope. Promotion affects one category and selected screens, preserves existing local exceptions and saves the full draft with conflict and readback checks.
- Share light and dark schemas, show both color modes and keep Motion Lab controls pinned with the draft preview. Use the installed visibility controller and shared viewport rules. Measure automatic space only for enabled floating bars, once per edge, including while temporarily hidden.
- Test populated upgrades, duplicate buttons, equal-valued overrides, cancellation, category isolation and real browser layouts before distribution.

## Original Collection and safe installation

Publish the approved portable visual and motion values only. Keep original dashboard files, personal actions, private paths, registry IDs and backups outside the repository. Preserve existing settings, including the legacy empty settings object. New cards use the explicit original starter. Keep appearance and motion independently previewable, confirm application and restoration, and retain the shared scroll engine. Require a complete verified private backup and a conflict check before every managed target write, including restoration. Retain unresolved history across clients and never include it in shared settings exports.

## Dashboard recovery and editing standards

Encrypt durable dashboard recovery snapshots before saving them. Require a secure browser context and use native authentication and dashboard APIs. Verify the backup, target identity and original configuration before writing. Reconcile interrupted operations against readback. Store new recovery snapshots in authenticated Home Assistant user storage. Keep backup access scoped to the administrator who created or imported the record. Delete backups only after explicit user confirmation and preserve unresolved and manually protected copies. Confirm acceptance after the user reviews rendering.

Indent child sections and start new item editors collapsed. Keep search inside its selector. Use compact menus for secondary actions. Use user-facing terminology for motion and state. Preserve editing context and unsaved drafts through foregrounding and reconnection. Use confirmations for consequential changes.

## Project-specific requirements and source documents

Read these local documents alongside the central standards before starting relevant work. Retain approved project design and architecture; distinguish shipped behavior, approved scope, historical evidence and unapproved roadmap proposals. Where older notes conflict with newer approved decisions, follow the latest approved decision; resolve genuine conflicts with the owner. Do not replace project-specific requirements with generic design defaults.

- [README.md](README.md) defines the approved Original Collection appearance and motion, installation/recovery behavior, configuration scope, previews and inheritance. Preserve the approved original mobile and inline desktop/tablet designs and motion values; distinguish the current shipped settings from proposed changes.
- Read [DEVELOPMENT.md](DEVELOPMENT.md) for schema/placement stability, tested scrolling, recovery, actual validation limitations and release restrictions, [ROADMAP.md](ROADMAP.md) for milestone status and approved scope, and [CHANGELOG.md](CHANGELOG.md) and [RELEASE_NOTES.md](RELEASE_NOTES.md) for regressions and current behavior.
