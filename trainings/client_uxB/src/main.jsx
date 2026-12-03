import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app.jsx";
import { logReporter } from "./log/report.js";
import "bootstrap/dist/css/bootstrap.min.css";
import "./theme/themes.css";

function reportWindow(error, fallback) {
  if (error instanceof Error) {
    const entry = { kind: "error", name: "window", message: error.message };
    if (typeof error.stack === "string") entry.stack = error.stack;
    void logReporter.report(entry);
    return;
  }
  if (fallback == null) return;
  void logReporter.report({ kind: "error", name: "window", message: String(fallback) });
}

window.addEventListener("error", (event) => {
  reportWindow(event.error, event.message);
});

window.addEventListener("unhandledrejection", (event) => {
  if (event.reason instanceof Error) reportWindow(event.reason);
  else reportWindow(null, event.reason);
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
