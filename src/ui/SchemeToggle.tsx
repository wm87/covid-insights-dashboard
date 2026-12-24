import { Moon, Sun } from "lucide-react";
import { blend } from "../lib/blend";
import { setColorScheme, useColorScheme } from "../lib/colorScheme";

/** Changes between light and dark. The icon shows what a click brings. */
export function SchemeToggle() {
  const isDark = useColorScheme() === "dark";
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      aria-label="Dunkles Design"
      aria-pressed={isDark}
      className="icon-button"
      onClick={() => {
        blend(() => {
          setColorScheme(isDark ? "light" : "dark");
        });
      }}
      title={isDark ? "Zum hellen Design wechseln" : "Zum dunklen Design wechseln"}
      type="button"
    >
      <Icon aria-hidden size={18} />
    </button>
  );
}
