# Lenovo Design System Internal Usage

This file defines the internal open/save protocol for any IDE, agent, or local tool working on this component library.

## Trigger: open

When the user says `打开`, `打开组件库`, `打开公控库`, or asks to view the latest site:

1. Run:

   ```bash
   npm --prefix /Users/hangy/Cursor/安卓3.0视觉升级/prototype/lenovo-design-system run open:latest
   ```

2. The script must:
   - rebuild generated tokens and Android XML from the latest source files;
   - start `http://localhost:4173` if the server is not already running;
   - open the latest site URL, defaulting to `http://localhost:4173/#badge`;
   - print the saved history from the last 2 days.

3. Always use the local server URL, not `file://`.

## Trigger: save

When the user says `保存`, `保存当前状态`, `更新历史`, or asks to preserve the current link/code/history:

1. Run:

   ```bash
   npm --prefix /Users/hangy/Cursor/安卓3.0视觉升级/prototype/lenovo-design-system run save:state -- --note="短说明"
   ```

2. The script must:
   - rebuild generated files;
   - update `internal/site-state.json`;
   - append the current date history in `internal/history/YYYY-MM-DD.md`;
   - keep `http://localhost:4173/#badge` as the latest default page unless a different page is explicitly requested.

## Current Structure Rule

Component pages should follow an inspector model:

- Main content: only the component preview and direct manipulation controls.
- Right sidebar: rules, variable mapping, delivery actions, and source links.
- Avoid repeated descriptions between the main content and the right sidebar.
- Do not generate separate preview webpages for component states unless the user explicitly requests exportable preview artifacts.

## Mandatory Base Variable Contract

This is a hard rule for every future component request:

- All component links and values must come from the current base variable set in `generated/android/code.xml`.
- `code.xml` is the merged delivery entry for exactly these 10 source XML files: `light-colors.xml`, `dark-colors.xml`, `font.xml`, `height_radius.xml`, `responsive_tokens.xml`, `responsive.xml`, `sizing.xml`, `spacing.xml`, `token_primitives.xml`, and `width.xml`.
- Paint and effect styles are a separate resource layer: `tokens/styles/latest/color_styles.xml` and `tokens/styles/latest/effect_styles.xml` generate to `generated/styles/`; they must not be merged into `code.xml` or counted as base variables.
- Do not add, remove, rename, duplicate, or silently reinterpret any base variable when creating a component.
- If a component needs a value that is missing, stop and update the base source first. Do not hard-code a replacement inside the component.
- `component-resources.xml` may contain only implementation resources required by component delivery, such as Android styles or component layout dimensions. It is not a second base variable library and must not introduce alternate values for base tokens.
- Before saving, verify that every component XML reference resolves through `code.xml` or the explicitly declared component implementation resource, and record the result in the history.

## Light/Dark Pairing Rule

- Every Light semantic color must have a matching Dark semantic color at the same token path and in the same component mapping.
- Never bind a component, gradient, border, text, or icon to a Light-only value or hard-coded color.
- Gradients must preserve their ordered stops in both themes, for example `floating-overlay-s1 -> floating-overlay-s2`; do not collapse a gradient to one stop.
- Icon SVG previews must use a theme-aware mask/current-color treatment, and Android icon drawables must use the paired `@color/...` resource so icon color changes with the theme.

## Delivery Governance Rules

- Source precedence is fixed: latest XML files in `tokens/variables/latest` -> merged `generated/android/code.xml` -> component references and generated packages. A component page must never become an independent source of truth.
- Every Figma component must keep traceability to its Figma node or source link, and its Android mapping must point to the exact token name used in the design.
- Every save must pass the contract audit: base token add/remove/rename check, Light/Dark parity check, Phone/Pad responsive check, and unresolved Android resource reference check.
- Changes must be recorded in `internal/history/YYYY-MM-DD.md` with the affected source file, generated output, component scope, and validation result. Deprecated tokens require an explicit migration note; do not silently keep aliases.
- A component delivery package is complete only when it contains the spec metadata, `code.xml`, `component-resources.xml` when needed, component XML/drawables, theme color resources, responsive resources, and the downloadable ZIP. The web page is the inspection and download surface, not the delivery source.
- After every component change, run `npm run save:state -- --page=<component> --note="..."`; this is the single synchronization step for the page, spec, HTML Demo, Android resources, and every ZIP package.
- Download is gated by preflight acceptance. It checks the ten-source base contract, Light/Dark pairing, Phone/Pad resources, required package files, spec-to-demo token mapping, and component-specific HTML/XML consistency. Failed checks block export until the package is regenerated.

## Validation Commands

Run the full gate before handing work to engineering:

```bash
npm run check
```

`check` rebuilds the generated outputs and runs `audit:base`. A successful audit reports the exact source count, non-color resource count, Light/Dark color counts, and verifies the generated Android references and component packages.

## Current Badge State

- Main content contains a single interactive Badge preview.
- Numeric input drives the visible state: dot, one digit, two digits, three digits, `1w+`, or more.
- Rules, variables, and delivery have moved to the right sidebar.
- `badge.zip` remains the delivery package. It does not include separate preview HTML pages.
