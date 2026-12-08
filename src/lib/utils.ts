import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "Shift-Mod-o" -> "Shift+Cmd+O" on macOS, "Shift+Ctrl+O" elsewhere. */
export function keyLabel(spec: string) {
  const isMac = navigator.platform.toLowerCase().includes("mac");
  return spec
    .split("-")
    .map((p) => (p.toLowerCase() === "mod" ? (isMac ? "Cmd" : "Ctrl") : p.length === 1 ? p.toUpperCase() : p))
    .join("+");
}
