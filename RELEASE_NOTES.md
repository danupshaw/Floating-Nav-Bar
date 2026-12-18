v0.4.1 — Keep panel navigation accessible while editing, set action targets and parameters visually, and start with transparent button backgrounds.

- Returning to Nav Bars preserves the selected panel and draft. The preview stays below the navigation while scrolling, with optional bottom pinning.
- Tap, Double tap and Hold can configure a Home Assistant action separately. Use the button’s associated entity or choose an independent target. Parameters follow the selected action.
- Existing saved button backgrounds migrate once. The first save retains a recovery copy in the settings card. Download it from Backup & Restore if needed. Later intentional fills are preserved.
- Related controls and footer actions align on wide screens and reflow at narrow widths.

Verified with 133 resolver assertions, a populated v0.4.0 Chromium upgrade, Bubble Card 3.4.3, and Semgrep. Live Home Assistant action pickers and Companion App behavior remain separate checks.
