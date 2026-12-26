"""Measure mobile page heights and capture screenshots before/after the mobile-first refinement.

Usage: python tests/refine_measure.py before|after [--base-url http://localhost:5173]
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ROUTES = ["/", "/shop", "/shop/flashx", "/product/flashx-for-hero-xpulse-200", "/find-my-bike", "/configure", "/cart", "/checkout", "/about", "/support", "/contact", "/faq", "/installation", "/warranty", "/blog", "/merchandise", "/wishlist", "/account", "/search"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("label", choices=["before", "after"])
    ap.add_argument("--base-url", default="http://localhost:5173")
    ap.add_argument("--width", type=int, default=390)
    args = ap.parse_args()
    out = ROOT / "tests" / "output" / "refine" / args.label
    out.mkdir(parents=True, exist_ok=True)
    report = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": args.width, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        for route in ROUTES:
            page.goto(args.base_url + route, wait_until="networkidle")
            page.wait_for_timeout(450)
            page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            page.wait_for_timeout(250)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(150)
            info = page.evaluate("""() => {
                const doc = document.documentElement;
                const sections = Array.from(document.querySelectorAll('main > div > section, main > div > div > section, main section')).map(s => ({
                    cls: s.className, id: s.id, h: Math.round(s.getBoundingClientRect().height)
                })).filter(s => s.h > 0);
                return {
                    docHeight: Math.max(doc.scrollHeight, document.body.scrollHeight),
                    overflowX: doc.scrollWidth - window.innerWidth,
                    sections,
                };
            }""")
            report[route] = info
            slug = route.strip("/").replace("/", "_") or "home"
            page.screenshot(path=str(out / f"{slug}.png"), full_page=True)
        report["_consoleErrors"] = errors
        browser.close()
    (out / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("HOME height:", report["/ " if "/ " in report else "/"]["docHeight"])
    for route in ROUTES:
        print(f"{route:42s} h={report[route]['docHeight']:6d} overflowX={report[route]['overflowX']}")
    print("console errors:", len(errors))


if __name__ == "__main__":
    main()
