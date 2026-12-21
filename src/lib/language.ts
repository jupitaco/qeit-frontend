/** Remember the interface language. The web app and the API both read the cookie. */
export const rememberLanguage = (language: string) => {
  try {
    document.cookie = `qeit_lang=${language}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // A sandboxed page can refuse cookies; the interface still changes for this page.
  }
};
