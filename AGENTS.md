# Home Assistant release requirements

Apply this checklist to every update distributed to users, including hotfixes. Record the results in the release issue, pull request or GitHub Release notes.

1. Choose one release number (X.Y.Z). Synchronize the integration manifest, dashboard version shown to users, distribution metadata, and bundled assets wherever the project declares a version. Check the built package as well as the source. Keep storage schema versions independent of release numbers.
2. Before publishing, upgrade a populated test installation in place from the previous distributed version. When moving from commit-based Marketplace installs to numbered releases, also test that upgrade path. Record the starting version, representative settings and history, then compare after the update and restart. Preserve configuration entries, entity identities, user selections, and recorded history. For battery history, verify older readings and maintenance records remain accessible and new records continue under the same device. Apply each check to the features the project provides. Resolve data loss before publication.
3. Tag the tested commit with its release number (normally vX.Y.Z) and publish a GitHub Release for that tag. Verify the published tag resolves to the tested commit and any attached installable files match the tested build. Publish regular numbered releases, including during development. Use a prerelease only when explicitly requested. Issue corrections under a new version.
4. For Marketplace projects, refresh repository information in a test Home Assistant instance. Check that the available update displays the actual release number, install through Marketplace, and verify the installed number against the integration and dashboard wherever present. Record the displayed values and the upgrade outcome. A commit hash, stale number or missing update keeps Marketplace verification open.
5. Report any pending live checks explicitly. Mark the update verified only after the applicable checks pass. For projects distributed outside Marketplace, record the distribution channel and verify its installed version.

## Marketplace release channel

For ordinary Marketplace updates, publish a numbered, non-draft GitHub Release on the standard channel with the tested JavaScript attached. A prerelease alone cannot fulfill a standard-channel update request. Verify the eligible release list and the update entity separately from the GitHub release list.

## Marketplace update notes

For every Marketplace release, including hotfixes, put a short, user-facing summary in the GitHub Release body and the same text near the top of the README in the tagged commit. Include the release number and concrete changes. Lead with any required user action or breaking change. Before installing on the upgrade test instance, open **Settings → Updates**, select the pending project update, and verify that its dialog displays the expected version and summary. Record the result with the other release checks. If the dialog cannot be inspected, record that verification as pending.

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

Encrypt durable dashboard recovery snapshots before saving them. Require a secure browser context and use native authentication and dashboard APIs. Verify the backup, target identity and original configuration before writing. Reconcile interrupted operations against readback. Keep unresolved and manually protected copies. Confirm acceptance after the user reviews rendering.

Indent child sections and start new item editors collapsed. Keep search inside its selector. Use compact menus for secondary actions. Use user-facing terminology for motion and state. Preserve editing context and unsaved drafts through foregrounding and reconnection. Use confirmations for consequential changes.
