import { connection, NextResponse } from "next/server";
import { getServerEnv } from "@/server/env";

/**
 * Lightweight external embed loader script (`/widget.js`).
 * Mounts an accessible floating launcher + isolated iframe from the StorageLead origin.
 * Never executes arbitrary customer CSS/HTML and never embeds private credentials.
 */
export async function GET(request: Request) {
  await connection();
  const env = getServerEnv();
  const requestOrigin = new URL(request.url).origin;
  const widgetBaseUrl = (env.WIDGET_BASE_URL ?? requestOrigin).replace(
    /\/+$/,
    "",
  );

  const scriptSource = `(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;

  var scriptEl =
    document.currentScript ||
    document.querySelector('script[data-widget-id]');
  if (!scriptEl) return;

  var widgetId = (scriptEl.getAttribute("data-widget-id") || "").trim();
  if (!widgetId || !/^[a-zA-Z0-9_-]{8,64}$/.test(widgetId)) {
    console.warn("[StorageLead] Missing or invalid data-widget-id attribute.");
    return;
  }

  if (document.getElementById("storagelead-widget-root-" + widgetId)) return;

  var baseUrl = ${JSON.stringify(widgetBaseUrl)};
  var baseOrigin = new URL(baseUrl).origin;
  var position = scriptEl.getAttribute("data-position") === "left" ? "left" : "right";
  var label = (scriptEl.getAttribute("data-label") || "Storage Enquiry").slice(0, 40);
  var rawColor = (scriptEl.getAttribute("data-color") || "").trim();
  var buttonColor = /^#[0-9A-Fa-f]{6}$/.test(rawColor) ? rawColor : "#3878EE";

  function getAccessibleTextColor(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255;
    var g = parseInt(hex.slice(3, 5), 16) / 255;
    var b = parseInt(hex.slice(5, 7), 16) / 255;
    var lum =
      0.2126 * (r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4)) +
      0.7152 * (g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4)) +
      0.0722 * (b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4));
    return lum > 0.36 ? "#182C46" : "#FFFFFF";
  }

  var root = document.createElement("div");
  root.id = "storagelead-widget-root-" + widgetId;
  root.style.position = "fixed";
  root.style.bottom = "20px";
  root.style[position] = "20px";
  root.style.zIndex = "2147483000";
  root.style.fontFamily = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

  var panel = document.createElement("div");
  panel.style.display = "none";
  panel.style.width = "min(390px, calc(100vw - 24px))";
  panel.style.height = "min(620px, calc(100vh - 104px))";
  panel.style.marginBottom = "12px";
  panel.style.borderRadius = "16px";
  panel.style.overflow = "hidden";
  panel.style.boxShadow = "0 20px 48px rgba(24, 44, 70, 0.22)";
  panel.style.border = "1px solid rgba(24, 44, 70, 0.12)";
  panel.style.background = "#FFFFFF";

  var iframe = document.createElement("iframe");
  iframe.title = label;
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "0";
  iframe.style.display = "block";
  iframe.setAttribute("loading", "lazy");

  var embedSrc =
    baseUrl +
    "/embed/" +
    encodeURIComponent(widgetId) +
    "?hostOrigin=" +
    encodeURIComponent(window.location.origin);

  var loaded = false;
  var isOpen = false;

  var launcher = document.createElement("button");
  launcher.type = "button";
  launcher.setAttribute("aria-expanded", "false");
  launcher.setAttribute("aria-label", "Open " + label);
  launcher.textContent = label;
  launcher.style.display = "inline-flex";
  launcher.style.alignItems = "center";
  launcher.style.justifyContent = "center";
  launcher.style.height = "48px";
  launcher.style.padding = "0 20px";
  launcher.style.borderRadius = "9999px";
  launcher.style.border = "0";
  launcher.style.cursor = "pointer";
  launcher.style.backgroundColor = buttonColor;
  launcher.style.color = getAccessibleTextColor(buttonColor);
  launcher.style.fontSize = "14px";
  launcher.style.fontWeight = "600";
  launcher.style.boxShadow = "0 10px 24px rgba(24, 44, 70, 0.22)";

  function setOpen(nextOpen) {
    isOpen = nextOpen;
    if (isOpen && !loaded) {
      iframe.src = embedSrc;
      loaded = true;
    }
    panel.style.display = isOpen ? "block" : "none";
    launcher.setAttribute("aria-expanded", isOpen ? "true" : "false");
    launcher.textContent = isOpen ? "Close" : label;
  }

  launcher.addEventListener("click", function () {
    setOpen(!isOpen);
  });

  window.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isOpen) {
      setOpen(false);
      launcher.focus();
    }
  });

  window.addEventListener("message", function (event) {
    if (event.origin !== baseOrigin) return;
    if (event.data && event.data.type === "storagelead:close") {
      setOpen(false);
    }
  });

  panel.appendChild(iframe);
  root.appendChild(panel);
  root.appendChild(launcher);

  function mountWidget() {
    if (!document.getElementById(root.id) && document.body) {
      document.body.appendChild(root);
    }
  }

  if (document.body) {
    mountWidget();
  } else {
    document.addEventListener("DOMContentLoaded", mountWidget, { once: true });
  }
})();
`;

  return new NextResponse(scriptSource, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
