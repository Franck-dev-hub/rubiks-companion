---
name: ux-principles
description: "Testable rules for a phone-first, crafted and clear interface, with no generic AI look."
related:
  - positioning.md
  - ../roadmap/6-progress-views.md
---

# UX principles

Each rule can be checked on a real phone.\
The method follows usability research such as Baymard's: observe real use, fix what blocks, measure again.

## Crafted, not generated

The interface must look designed for cubers, not assembled from a template.

- A design system comes first: colour, type, spacing and radius tokens, and the components, before the screens.
- Every screen is mocked up with real data and approved before it is coded.
- One identity drawn from the cube itself: the six face colours as accents, used sparingly, on a neutral base.
- Typefaces chosen on purpose, with tabular figures for times.
- None of the generic AI look: purple gradients, glass cards everywhere, emoji as icons, every block in a rounded card with a shadow, filler copy.
- Copy written by hand, short, in the words of the glossary.
- Motion only when it explains a change, such as a solve moving to another session.

## Phone first

- Every screen is designed at 390 pixels wide first, then widened.
- The main action sits within thumb reach, in the lower half of the screen.
- Touch targets are 44 by 44 CSS pixels at least.
- Nothing depends on hover.

## Prevent errors, allow undo

- A mistaken start can be cancelled, a deleted solve restored for a few seconds: undo rather than a confirmation dialog.
- A destructive action never sits next to a frequent one.

## Calm while timing

- During a solve the screen shows the time only, large, with no other element.
- Colour is never the only signal: a state also changes text or shape.

## Clear data

- Each chart answers one question, written as its title.
- Numbers use the cubing format (`12.34`, `1:05.20`, `DNF`) everywhere, aligned in tables.
- An empty state says what to do next, not only "no data".

## Accessible

- WCAG 2.2 AA contrast, in light and dark themes, the dark one designed rather than inverted.
- Every screen checked at 390 pixels in its longest language, often French or Italian.
- Every action reachable from the keyboard, with a visible focus.
- Motion reduced when the system asks for it.

## Checked by

- A test on a real Android phone before each stage ships.
- A screenshot of each screen at phone and desktop width.
