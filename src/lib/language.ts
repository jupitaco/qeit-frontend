/**
 * Remember the interface language. The server reads the cookie; the browser demo, where cookies
 * may be refused, listens for the event instead.
 */
export const rememberLanguage = (language: string) => {
  try {
    document.cookie = `qeit_lang=${language}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // A sandboxed page can refuse cookies; the event below still changes the language.
  }
  window.dispatchEvent(new CustomEvent("qeit:language", { detail: language }));
};
