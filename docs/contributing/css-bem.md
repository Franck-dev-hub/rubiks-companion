---
name: css-bem
description: "Classes follow BEM to the letter: no tag selector, no nested element, states as modifiers."
related:
  - ../product/ux-principles.md
---

# CSS follows BEM

Each component stylesheet is one block, named after its selector without the `app-` prefix: `options-sheet`, `timer-page`.

- Classes are `block`, `block__element`, `block--modifier` or `block__element--modifier`, in kebab-case, with one `__` at most.
- No tag selector: an `svg` or a `span` gets its own element class.
- No element nested under another element: `.block__a .block__b` becomes a modifier or an element of its own.
- A block modifier may restyle its elements: `.timer-page--focused .timer-page__bar`.
- A state is a modifier class bound next to its ARIA attribute: `[class.options-sheet__face--checked]` beside `[attr.aria-checked]`. The attribute is for assistive tech, the class for the style.
- Pseudo-classes (`:hover`, `:focus-visible`) and pseudo-elements (`::backdrop`) stay.
- Classes we do not own, such as the Angular CDK's `cdk-drag-*`, keep their names: we reach them through the CDK's own inputs, such as `cdkDragPreviewClass`.

## Why

One naming scheme tells where a class is styled and what it styles, with no selector reaching across components.

## Revisit if

- The app moves to a utility-first or scoped CSS system.
