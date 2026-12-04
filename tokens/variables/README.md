# Lenovo App Store Figma Variables

These files define Phone and Pad variables for the Lenovo Android App Store visual upgrade.

The radius and spacing values follow the OC System reference screenshots provided in the research thread. Phone and Pad keep the same variable names and values for radius and spacing, so the system language stays consistent across Material Design 3 based devices.

## Files

| File | Mode | Purpose |
| --- | --- | --- |
| `lenovo-phone.variables.json` | Phone | Variables for 360 x 800 phone containers. |
| `lenovo-pad.variables.json` | Pad | Variables for 800 x 1280 and 1280 x 800 Pad containers. |

## Figma Variable Structure

- Create collections by `collections[].name`.
- Create modes named `Phone` and `Pad`.
- Create variables by the exact path, for example `radius/r-xl2-sheet`.
- Number variables are used for radius, height, spacing, type size, and type weight.
- Color variables are used for brand, dynamic, surface, text, and semantic colors.

## Radius Usage Range

| Variable | Value | Usage range |
| --- | ---: | --- |
| `radius/r-s1` | 4 | Tiny tag, badge, small chip, status mark, corner label. |
| `radius/r-s2` | 5 | Small icon background, dense status container. |
| `radius/r-s3` | 6 | Small control background, compact internal module. |
| `radius/r-m1` | 8 | Compact list item, small pressed/hover state. |
| `radius/r-m2` | 10 | Menu list item, side navigation selected state. |
| `radius/r-m1-rect` | 8 | Rectangular compact row feedback. |
| `radius/r-m2-rect` | 10 | Rectangular menu item or compact selected block. |
| `radius/r-l1-rect` | 12 | Rectangular list card, card inner pressed state. |
| `radius/r-l2-rect` | 14 | Settings row, medium inner module. |
| `radius/r-l3-rect` | 16 | Regular rectangular content card. |
| `radius/r-l1` | 12 | Medium row container and content feedback. |
| `radius/r-l2` | 14 | Medium card and settings item. |
| `radius/r-l3` | 16 | Regular card, common content block. |
| `radius/r-xl1-menu` | 16 | Menu, popover, account menu, filter panel. |
| `radius/r-xl2-sheet` | 20 | Sheet, large floating panel, emphasized card. |
| `radius/r-xl3` | 24 | Page hero block, main visual container, dialog. |
| `radius/full` | 999 | Search, CTA, install/update button, filter pill. |
| `radius/r-list-item-menu` | 10 | Menu row and its pressed/hover background. |
| `radius/r-list-item-sidenav` | 10 | Side navigation item selected background. |
| `radius/r-list-item-settings` | 14 | Settings and management list row. |

### Radius Rules

| Parent container | Child feedback |
| --- | ---: |
| `r-xl3` 24 main container | `r-xl2-sheet` 20 or `r-l3` 16 |
| `r-xl2-sheet` 20 sheet/floating layer | `r-l2` 14 or `r-l3` 16 |
| `r-xl1-menu` 16 menu | `r-list-item-menu` 10 |
| `r-l3` 16 regular card | `r-l1-rect` 12 |
| `r-l2` 14 settings row | `r-m2` 10 |
| `r-l1` 12 list item | `r-m1` 8 |

Rule of thumb: child feedback should be smaller than its parent by at least 4dp-8dp. Use `radius/full` only for clear action or input controls, not for passive badges.

## Height Usage Range

| Variable | Value | Usage range |
| --- | ---: | --- |
| `height/h-m1` | 32 | Small controls and compact buttons. |
| `height/h-m2` | 40 | Medium controls, menu rows, compact search states. |
| `height/h-title-bar-modal` | 56 | Modal title bar. |
| `height/h-title-bar-window` | 56 | Window or page title bar. |

## Stroke Usage Range

| Variable | Value | Usage range |
| --- | ---: | --- |
| `stroke/width` | 0.6 | Component divider and outline thickness. |

## Spacing Usage Range

| Variable | Value | Usage range |
| --- | ---: | --- |
| `spacing/p-button-m1` | 8 | Small button padding. |
| `spacing/p-button-m2` | 12 | Medium button padding. |
| `spacing/p-button-icon-m1` | 6 | Small icon button padding. |
| `spacing/p-button-icon-m2` | 10 | Medium icon button padding. |
| `spacing/p-button-icon-trans-m1` | 6 | Transparent small icon button padding. |
| `spacing/p-button-icon-trans-m2` | 10 | Transparent medium icon button padding. |
| `spacing/pv-button-icon-uds-s` | 2 | Vertical padding for small UDS icon button. |
| `spacing/pv-button-icon-uds` | 2 | Vertical padding for UDS icon button. |
| `spacing/p-form-item-label` | 0 | Form label spacing. |
| `spacing/p-list-item-1` | 12 | Compact list item padding. |
| `spacing/g-list-item-1` | 8 | Compact list item internal gap. |
| `spacing/p-list-item-2` | 8 | Default list item padding. |
| `spacing/g-list-item-2` | 8 | Default list item internal gap. |
| `spacing/p-list-item-3` | 16 | Large list item padding. |
| `spacing/g-list-item-3` | 12 | Large list item internal gap. |
| `spacing/p-container-tiny-1` | 4 | Tiny inner module padding. |
| `spacing/p-container-tiny-2` | 6 | Tiny interactive module padding. |
| `spacing/p-container-1` | 12 | Compact container padding. |
| `spacing/p-container-2` | 16 | Default card/container padding. |
| `spacing/p-container-3` | 20 | Emphasized content block padding. |
| `spacing/p-container-large-1` | 24 | Main content block padding. |
| `spacing/p-container-large-2` | 32 | Hero or gallery module padding. |
| `spacing/p-page-top` | 8 | Page top inset under system bar. |
| `spacing/p-title-bar-default` | 12 | Default title bar padding. |
| `spacing/p-sheet` | 16 | Sheet inner padding. |
| `spacing/p-dialog` | 16 | Dialog inner padding. |
| `spacing/gh-button-m1` | 8 | Horizontal gap for small button content. |
| `spacing/gh-button-m2` | 8 | Horizontal gap for medium button content. |
| `spacing/gh-button-l1` | 12 | Horizontal gap for large button content. |
| `spacing/gv-button-l1` | 12 | Vertical gap for large button content. |
| `spacing/gv-list-item-menu` | 0 | Menu list vertical gap. |
| `spacing/gv-list-item-card` | 4 | Card list vertical gap. |
| `spacing/gv-list-item-settings` | 4 | Settings list vertical gap. |
| `spacing/gv-section-1-s` | 12 | Small section vertical gap. |
| `spacing/gv-section-2-m` | 20 | Medium section vertical gap. |
| `spacing/gv-section-3-l` | 32 | Large section vertical gap. |
| `spacing/gv-section-4-xl` | 40 | Extra large section vertical gap. |

## Phone / Pad Rule

Phone and Pad use the same radius and spacing token values in this version. This intentionally avoids scaling radius and spacing by screen size. Pad layouts should gain density and structure through column count, grid width, and content grouping, not by inventing a second spacing scale.

If Pad needs a larger layout rhythm later, add a new mode value only for high-level page or section spacing. Do not change component-level tokens such as `p-button-*`, `p-list-item-*`, or `r-list-item-*`.
