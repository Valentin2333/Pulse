export const THEME_STORAGE_KEY = "pulse-theme";

const script = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

/** Applies the stored theme before first paint, so there is no light/dark flash. */
export function ThemeScript() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: static, self-authored script.
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
