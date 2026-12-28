// Brings the current choice of a list to its middle and focuses it.
export function focusChoice(list: HTMLElement | null): void {
  const choice = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!list || !choice) {
    return;
  }

  list.scrollTop = choice.offsetTop + choice.offsetHeight / 2 - list.clientHeight / 2;
  // The list is still partly covered: the browser would scroll the panel to show it.
  choice.focus({ preventScroll: true });
}
