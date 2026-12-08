import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { initStore } from "./store";
import { loadLayouts } from "./lib/layout";

// The WebView's own context menu offers Reload, Back and Inspect Element,
// which lose the app state. Keep it only where it has Cut/Copy/Paste to offer:
// text fields, the SQL editor, and selected text in .selectable messages.
// Our own menus (the grid's) call preventDefault themselves and still open.
// In dev builds, Shift+right-click keeps the full menu for Inspect Element.
window.addEventListener("contextmenu", (e) => {
  if (import.meta.env.DEV && e.shiftKey) return;
  const el = e.target instanceof Element ? e.target : null;
  if (el?.closest("input, textarea, [contenteditable=true], .cm-editor")) return;
  if (el?.closest(".selectable") && !window.getSelection()?.isCollapsed) return;
  e.preventDefault();
});

async function boot() {
  const root = createRoot(document.getElementById("root")!);
  try {
    await Promise.all([initStore(), loadLayouts()]);
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch (e) {
    root.render(<pre style={{ padding: 8, color: "crimson", whiteSpace: "pre-wrap" }}>Gander failed to start: {String(e)}</pre>);
  }
}

void boot();
