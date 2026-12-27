# FVTT Loading Progress

A Forge-style loading overlay for Foundry Virtual Tabletop v13/v14, current release v1.3.2.

## Installation

In Foundry Setup, choose **Add-on Modules → Install Module** and paste this manifest URL:

`https://github.com/tphockenberry/fvtt-loading-progress/releases/latest/download/module.json`

Enable **FVTT Loading Progress** in your world. Alternatively, download the release ZIP and extract its contents into `Data/modules/fvtt-loading-progress/` with `module.json` directly in that folder. Replace the existing files while the world is inactive; existing settings are retained.

## Configuration

Open **Game Settings → Configure Settings → FVTT Loading Progress**. The GM controls world-wide settings for all players. All existing label, logo and color settings are retained. New settings:

- **Progress Style:** standard progress bar (default), spinner, progress circle, hourglass, progress bar with stages, radial gauge, circular countdown.
- **Show Estimated Time Remaining:** enabled by default. When disabled, the circular countdown displays progress instead.
- **Show Detailed Load Steps:** enabled by default. Shows a left-to-right row of lifecycle dashboard icons and observed module resource counts.

The early overlay reads persisted world settings where available, falls back to the cached appearance, and synchronizes at setup and ready. GM appearance changes are broadcast to connected clients for future reloads.

## Progress and ETA

The overlay observes manifest-declared local JavaScript and CSS resource timing entries, shows the most recently observed resource and the counts, then follows the Foundry `init`, `i18nInit`, `setup`, `canvasInit`, `canvasReady`, and `ready` hooks. Resource completion does not prove module execution has completed. Dashboard lights show grey for pending, amber for current, and green for completed observed stages. Unobserved hooks retain a grey dashed outline and an explicit status; the lights do not imply that skipped hooks completed. The default uses the supplied D20 artwork with a transparent background and CSS rotation; custom logos remain unchanged. Versioned script and stylesheet paths prevent stale v1.3.1 browser assets from being reused. If an old layout persists, restart the Foundry instance and reload the browser. Clear the custom logo setting to use the new default. The progress percentages are weighted estimates rather than byte-transfer measurements.

The countdown uses observed progress and a rolling average of successful load durations stored locally for the world, system, Foundry version and user role. The first load may initially show “Estimating time remaining…”; estimates can change as progress advances and an expired estimate is explicitly marked as exceeded. The timer never forces completion; only Foundry's `ready` hook does. Nothing is sent to a remote analytics service.

## Limitations and troubleshooting

Foundry modules cannot run before their JavaScript is delivered or modify the Setup/Join screens. The loader is a library module to observe as much of subsequent initialization as possible. The actual server-side world transfer and arbitrary third-party module internals are not observable. Canvas hooks may be absent when the canvas is disabled. If startup exceeds 30 seconds or a browser error occurs, a warning appears; **Hide** dismisses the overlay without interrupting Foundry. Invalid logo images fall back to the rotating D20 icon. The installable archive includes the repository LICENSE. Reduced-motion preferences are respected.
