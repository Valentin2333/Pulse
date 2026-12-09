import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** tailwind-merge that knows the Pulse type scale and shadow tokens (so text-h1 ≠ a colour). */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "h1", "h2", "h3", "body", "small", "caption", "micro"] }],
      shadow: [{ shadow: ["xs", "sm", "md", "lg", "card", "pop"] }],
    },
  },
});

/** Joins class names (clsx) and resolves Tailwind conflicts, last one wins. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
