/**
 * Example 3: decide which install entry to show (docs/webdev-install-prompts-ios-android.md).
 * The decision is a pure function so it can be unit-tested without a browser;
 * the small `wireInstall()` below shows the browser wiring.
 * Run: node knowledge/mobile-pwa-engineer/examples/03-install-entry.ts
 */
import assert from "node:assert/strict";

export type InstallState = "prompt" | "ios-howto" | "hidden";
export interface Env {
  standalone: boolean;      // matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  hasSavedPrompt: boolean;  // a beforeinstallprompt event was saved
  userAgent: string;
  maxTouchPoints: number;
  dismissedHowTo: boolean;  // localStorage flag
}

export function isIOS(ua: string, maxTouchPoints: number): boolean {
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  return /Macintosh/.test(ua) && maxTouchPoints > 1; // iPadOS 13+ reports a desktop Mac UA
}

export function installState(e: Env): InstallState {
  if (e.standalone) return "hidden";
  if (e.hasSavedPrompt) return "prompt";                       // Chromium: our own button
  if (isIOS(e.userAgent, e.maxTouchPoints) && !e.dismissedHowTo) return "ios-howto"; // Share → Add to Home Screen
  return "hidden";                                             // e.g. Firefox desktop: browser menu only
}

/** Browser wiring (not run here). `render` draws the button or card in the current language. */
export function wireInstall(render: (s: InstallState, install?: () => Promise<void>) => void) {
  let saved: any = null;
  const env = (): Env => ({
    standalone: matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true,
    hasSavedPrompt: saved !== null,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    dismissedHowTo: localStorage.getItem("mcs.iosHowToDismissed") === "1",
  });
  const install = async () => {
    if (!saved) return;
    const e = saved; saved = null;            // prompt() works once per event
    await e.prompt();
    await e.userChoice;                       // { outcome: "accepted" | "dismissed" }
    render(installState(env()));
  };
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); saved = e; render(installState(env()), install); });
  addEventListener("appinstalled", () => { saved = null; render("hidden"); });
  render(installState(env()), install);
}

// ---- self-check ----
const iPhoneSafari = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const iPadOS = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const androidChrome = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const base: Env = { standalone: false, hasSavedPrompt: false, userAgent: androidChrome, maxTouchPoints: 5, dismissedHowTo: false };

assert.equal(installState({ ...base, hasSavedPrompt: true }), "prompt");
assert.equal(installState(base), "hidden", "Android before the event fires: nothing yet");
assert.equal(installState({ ...base, userAgent: iPhoneSafari }), "ios-howto");
assert.equal(installState({ ...base, userAgent: iPadOS, maxTouchPoints: 5 }), "ios-howto", "iPadOS desktop UA");
assert.equal(installState({ ...base, userAgent: iPadOS, maxTouchPoints: 0 }), "hidden", "a real Mac");
assert.equal(installState({ ...base, userAgent: iPhoneSafari, standalone: true }), "hidden", "already installed");
assert.equal(installState({ ...base, userAgent: iPhoneSafari, dismissedHowTo: true }), "hidden", "respect dismissal");
console.log("03-install-entry: OK");
