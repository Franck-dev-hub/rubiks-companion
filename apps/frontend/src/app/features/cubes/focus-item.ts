// Moves the focus within the group of the pressed key, as the arrows do in a radio group.
export function focusItem(event: KeyboardEvent, selector: string, index: number): void {
  const group = (event.currentTarget as Element).closest('[role="group"], [role="radiogroup"]');
  group?.querySelectorAll<HTMLElement | SVGElement>(selector)[index]?.focus();
}
