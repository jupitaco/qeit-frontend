/**
 * Navigation for the browser demo. An artifact page cannot change its address, so the current
 * path lives here, and the stand-ins for next/navigation and next/link read and change it.
 */
type Location = { pathname: string; search: string };
let current: Location = { pathname: "/", search: "" };
const back: Location[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const navigate = (href: string, replace = false) => {
  const url = new URL(href, "http://qeit.demo");
  if (!replace) back.push(current);
  current = { pathname: url.pathname, search: url.search };
  emit();
  try {
    window.scrollTo({ top: 0 });
  } catch {
    // Scrolling is a nicety.
  }
};
export const goBack = () => {
  const previous = back.pop();
  if (previous) {
    current = previous;
    emit();
  }
};
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getLocation = () => current;
