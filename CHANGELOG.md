# Changelog

## v1.3.2
- Version script and stylesheet paths to prevent stale loading UI assets; strengthen dashboard layout selectors.
- Bundle transparent D20 artwork and rotate it using CSS. The supplied file contained one static PNG frame, not an animated GIF; original 3D motion could not be preserved.
- Preserve custom logos, reduced motion and LICENSE packaging.

## v1.3.1
- Replace the default gold-circle logo with a rotating, accent-colored SVG D20; custom logos remain static and reduced-motion preferences are respected.
- Replace the detailed step list with seven ordered dashboard lights: grey pending, amber active, green complete, and dashed grey for unobserved hooks.
- Include LICENSE in all installable release ZIPs and validate archive contents.
- Clean up startup observers, retry timers and the temporary error listener when the overlay closes.
- Add regression coverage for stage states, icon markup and all seven indicator styles.

## v1.3.0
- Detailed lifecycle step list and observed JavaScript/CSS resource counts with latest resource name.
- Adaptive ETA countdown with browser-local load history and explicit overdue state.
- Seven world-configurable progress styles and optional ETA/details.
- Foundry manifest and release packaging metadata; existing branding keys retained.

## v1.2.0
- World-scoped branding synchronization, local appearance cache and GM socket broadcasts.
