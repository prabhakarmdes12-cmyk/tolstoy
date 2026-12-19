export function isInteractiveTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element || typeof element.closest !== "function") return false;
  return Boolean(
    element.isContentEditable ||
    element.closest("input, textarea, select, button, a, summary, [contenteditable='true']")
  );
}

export function hasKeyboardModifier(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}
