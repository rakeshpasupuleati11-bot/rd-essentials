"""Layout, overflow and FlashX/Find-My-Bike geometry checks across desktop and mobile widths."""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "output"
WIDTHS = [1920, 1440, 1024, 768, 390, 360]
ROUTES = [
    "/", "/shop", "/product/flashx-for-hero-xpulse-200", "/find-my-bike", "/configure",
    "/merchandise", "/blog", "/support", "/contact", "/faq", "/installation", "/warranty",
    "/policies/shipping", "/cart", "/checkout", "/wishlist", "/search", "/about", "/login", "/account",
]


def wait_for(url: str, timeout: float = 30.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.3)
    return False


def start_preview(port: int):
    npm = shutil.which("npm") or shutil.which("npm.cmd")
    cmd = [npm, "run", "preview", "--", "--port", str(port), "--strictPort", "--bypass-lock"]
    kwargs = {"cwd": str(ROOT), "stdout": subprocess.DEVNULL, "stderr": subprocess.STDOUT}
    if sys.platform == "win32":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    return subprocess.Popen(cmd, shell=(sys.platform == "win32"), **kwargs)


def stop(proc):
    if proc is None or proc.poll() is not None:
        return
    if sys.platform == "win32":
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        proc.terminate()


FLASHX_JS = r"""
() => {
  const section = document.querySelector('.flashx-feature');
  if (!section) return { missing: true };
  const sr = section.getBoundingClientRect();
  const diagram = section.querySelector('.flashx-diagram');
  const dr = diagram.getBoundingClientRect();
  const product = section.querySelector('.flashx-diagram__product').getBoundingClientRect();
  const viewportW = document.documentElement.clientWidth;
  const calls = Array.from(section.querySelectorAll('.flashx-call')).map((c) => {
    const r = c.getBoundingClientRect();
    return {
      text: c.getAttribute('aria-label') || c.textContent.trim(),
      left: r.left, top: r.top, right: r.right, bottom: r.bottom,
      w: r.width, h: r.height,
      cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2,
    };
  });
  const hotspots = Array.from(section.querySelectorAll('.fx-hotspot')).map((h) => {
    const r = h.getBoundingClientRect();
    return { cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2 };
  });
  const desktop = viewportW > 900;
  const endpoints = desktop
    ? [[272, 178], [272, 360], [900, 122], [900, 268], [900, 430]]
    : [];
  const align = calls.map((c, i) => {
    if (!desktop) return null;
    const ex = dr.left + (endpoints[i][0] / 1200) * dr.width;
    const ey = dr.top + (endpoints[i][1] / 560) * dr.height;
    const edgeX = i < 2 ? c.right : c.left;
    return { i, dx: Math.round(Math.abs(edgeX - ex)), dy: Math.round(Math.abs(c.cy - ey)) };
  });
  return {
    desktop,
    section: { left: sr.left, right: sr.right, width: sr.width },
    diagram: { left: dr.left, right: dr.right, top: dr.top, bottom: dr.bottom, width: dr.width, height: dr.height },
    product: { left: product.left, right: product.right, top: product.top, bottom: product.bottom, width: product.width, height: product.height },
    calls, hotspots, align,
  };
}
"""


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=4174)
    parser.add_argument("--base-url", default=None)
    parser.add_argument("--shots", action="store_true")
    args = parser.parse_args()
    base = args.base_url
    proc = None
    if not base:
        for candidate in (f"http://localhost:{args.port}", "http://localhost:4173"):
            if wait_for(candidate + "/", timeout=1.5):
                base = candidate
                break
        if not base:
            proc = start_preview(args.port)
            base = f"http://localhost:{args.port}"
            if not wait_for(base + "/"):
                print("Preview did not start")
                return 1
    base = base.rstrip("/")
    problems = []
    report = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            errors = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            for w in WIDTHS:
                page.set_viewport_size({"width": w, "height": 900 if w > 500 else 844})
                overflow_routes = []
                for route in ROUTES:
                    errors.clear()
                    page.goto(base + route, wait_until="networkidle")
                    overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
                    if overflow:
                        overflow_routes.append(route)
                    if errors:
                        problems.append(f"{w}px {route}: console errors {errors[:2]}")
                if overflow_routes:
                    problems.append(f"{w}px horizontal overflow: {overflow_routes}")
                report[f"overflow_{w}"] = overflow_routes

                page.goto(base + "/", wait_until="networkidle")
                info = page.evaluate(FLASHX_JS)
                if info.get("missing"):
                    # Client feedback (2026-12-25): the standalone FlashX homepage showcase was removed.
                    report[f"flashx_{w}"] = {"removed": True}
                    geo = page.evaluate("""() => {
                        const tabs = Array.from(document.querySelectorAll('.cat-showcase__tab'));
                        const stage = document.querySelector('.cat-showcase__stage');
                        const list = document.querySelector('.cat-showcase__list');
                        const sb = stage ? stage.getBoundingClientRect() : null;
                        const lb = list ? list.getBoundingClientRect() : null;
                        return {tabs: tabs.length, overflow: document.documentElement.scrollWidth - window.innerWidth, stageW: sb ? Math.round(sb.width) : 0, listW: lb ? Math.round(lb.width) : 0};
                    }""")
                    if geo["tabs"] != 6 or geo["overflow"] > 0:
                        problems.append(f"{w}px category showcase layout issue: {geo}")
                    report[f"flashx_{w}"]["category_showcase"] = geo
                else:
                    report[f"flashx_{w}"] = {"product_w": round(info["product"]["width"]), "desktop": info["desktop"], "align": info["align"]}
                    if info["desktop"]:
                        if any(a["dx"] > 16 or a["dy"] > 10 for a in info["align"]):
                            problems.append(f"{w}px FlashX callout alignment off: {info['align']}")
                        for c in info["calls"]:
                            if c["left"] < info["section"]["left"] - 1 or c["right"] > info["section"]["right"] + 1:
                                problems.append(f"{w}px FlashX callout clipped: {c['text']}")
                            if not (c["right"] <= info["diagram"]["left"] or c["left"] >= info["diagram"]["right"] or c["bottom"] <= info["product"]["top"] or c["top"] >= info["product"]["bottom"]):
                                # callouts sit beside the product; allow edge touch only if tiny overlap
                                overlap_x = min(c["right"], info["product"]["right"]) - max(c["left"], info["product"]["left"])
                                overlap_y = min(c["bottom"], info["product"]["bottom"]) - max(c["top"], info["product"]["top"])
                                if overlap_x > 2 and overlap_y > 2:
                                    problems.append(f"{w}px FlashX callout overlaps product: {c['text']} ({round(overlap_x)}x{round(overlap_y)})")
                        if len(info["hotspots"]) != 5:
                            problems.append(f"{w}px FlashX hotspots count {len(info['hotspots'])}")
                    else:
                        for c in info["calls"]:
                            if c["bottom"] <= info["product"]["top"]:
                                problems.append(f"{w}px FlashX mobile callout not below product: {c['text']}")
                    if args.shots and w in (1440, 390, 360):
                        page.locator(".flashx-feature").scroll_into_view_if_needed()
                        page.wait_for_timeout(150)
                        page.locator(".flashx-feature").screenshot(path=str(OUT / f"phase2-flashx-{w}.png"))
                if args.shots and w in (1440, 390, 360):
                    page.goto(base + "/", wait_until="networkidle")
                    page.screenshot(path=str(OUT / f"phase2-home-{w}.png"), full_page=True)
                    page.goto(base + "/find-my-bike", wait_until="networkidle")
                    page.screenshot(path=str(OUT / f"phase2-fmb-{w}.png"), full_page=True)
                    page.goto(base + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
                    page.screenshot(path=str(OUT / f"phase2-product-{w}.png"), full_page=True)
            browser.close()
    finally:
        stop(proc)
    print(json.dumps(report, indent=2))
    if problems:
        print("LAYOUT CHECK FAILED")
        for item in problems:
            print(" -", item)
        return 1
    print("LAYOUT CHECK PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
