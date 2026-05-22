import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// Debug: ensure this module is loaded and React mounts
console.log("[main.jsx] module loaded — mounting App");

// Quick visual & error helpers for debugging in the browser
const _root = document.getElementById("root");
if (_root) {
  _root.innerHTML = '<div style="padding:18px;max-width:420px;margin:40px auto;background:#fff;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,0.06);text-align:center;color:#666">JS module executed — mounting React...</div>';
}

window.addEventListener('error', (ev) => {
  // show uncaught errors in the console clearly
  console.error('[window.error]', ev.error || ev.message, ev);
});
window.addEventListener('unhandledrejection', (ev) => {
  console.error('[unhandledrejection]', ev.reason);
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);