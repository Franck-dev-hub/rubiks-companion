---
name: theme
description: "Light and dark themes from one set of colour tokens, following the system unless the user picks."
related:
  - i18n.md
  - ../product/ux-principles.md
---

# Theme

Colours are the CSS custom properties of the base, one set per theme.\
`src/styles/project.css` adds those of this app: the stickers, the penalties and the `--color-*` names its components read.\
Components use only the tokens, never a hex value.

The theme follows the system (`prefers-color-scheme`) unless the user picks light or dark, kept on the device.\
A script in `index.html` sets the theme before Angular starts, so the page never flashes the wrong one.

The dark theme is designed, not inverted: its sticker and penalty colours are other shades, checked for contrast on the dark surface.

## Why

- A dark theme by colour inversion: free, but the cube colours and the penalty inks fail contrast on a dark ground.
- A theme in Angular state only: the first paint would show the light theme for a moment.

## Revisit if

- A third theme appears, such as high contrast: the tokens may then need a layer of roles above the raw colours.
