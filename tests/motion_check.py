"""Checks GSAP showcase motion, lazy-loading, route cleanup, reduced motion and CLS."""
from __future__ import annotations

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
PORT = 4175

CLS_INIT = r"""
window.__cls = 0;
try {
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) window.__cls += entry.value;
    }
  }).observe({ type: 'layout-shift', buffered: true });
} catch (e) {}
"""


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


def main() -> int:
    base = None
    proc = None
    for candidate in (f"http://localhost:{PORT}", "http://localhost:4173", "http://localhost:4174"):
        if wait_for(candidate + "/", timeout=1.5):
            base = candidate
            break
    if not base:
        proc = start_preview(PORT)
        base = f"http://localhost:{PORT}"
        if not wait_for(base + "/"):
            print("Preview did not start")
            return 1
    problems = []
    report = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # Normal motion context
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            context.add_init_script(CLS_INIT)
            page = context.new_page()
            errors = []
            failed = []
            gsap_requests = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("request", lambda r: gsap_requests.append(r.url) if "gsap" in r.url.lower() else None)
            page.on("requestfailed", lambda r: failed.append(r.url))

            page.goto(base + "/", wait_until="networkidle")
            page.wait_for_timeout(1700)
            report["gsap_requested_home"] = bool(gsap_requests)
            if not gsap_requests:
                problems.append("Home: GSAP chunk was not lazy-loaded for showcase animations")
            hero = page.evaluate("""() => {
              const copy = Array.from(document.querySelectorAll('.home-hero--static .home-hero__copy > *')).map((n) => ({
                op: parseFloat(getComputedStyle(n).opacity), tf: getComputedStyle(n).transform,
              }));
              const bg = document.querySelector('.home-hero--static .home-hero__bg');
              const bgs = bg ? getComputedStyle(bg) : null;
              return { copy, bgOpacity: bgs ? parseFloat(bgs.opacity) : null, bgTransform: bgs ? bgs.transform : null };
            }""")
            report["hero_after_reveal"] = hero
            if any(c["op"] < 0.99 for c in hero["copy"]):
                problems.append(f"Hero copy not fully visible after reveal: {hero['copy']}")
            if hero["bgOpacity"] is not None and hero["bgOpacity"] < 0.99:
                problems.append(f"Hero background stuck at opacity {hero['bgOpacity']}")

            # Category showcase selection transition (replaces Best Sellers tabs)
            if page.locator(".best-sellers, .merch-editorial, .flashx-feature").count() != 0:
                problems.append("Home: removed showcase section still present")
            page.locator(".shop-cats").scroll_into_view_if_needed()
            page.wait_for_timeout(350)
            # Links navigate directly; desktop hover previews the category without navigating.
            page.locator(".cat-showcase__tab").nth(2).hover()
            page.wait_for_timeout(600)
            showcase = page.evaluate("""() => {
                const imgs = Array.from(document.querySelectorAll('.cat-showcase__img'));
                const active = document.querySelector('.cat-showcase__img.is-active');
                return {
                    title: document.querySelector('.cat-showcase__title')?.textContent || '',
                    href: document.querySelector('.cat-showcase__cta')?.getAttribute('href') || '',
                    imgs: imgs.map(n => ({op: parseFloat(getComputedStyle(n).opacity), loaded: Boolean(n.complete && n.naturalWidth > 0)})),
                    activeLoaded: Boolean(active && active.complete && active.naturalWidth > 0),
                    activeOpacity: active ? parseFloat(getComputedStyle(active).opacity) : 0,
                    selected: document.querySelectorAll('.cat-showcase__tab.is-active').length,
                    path: location.pathname,
                };
            }""")
            report["category_showcase"] = showcase
            if showcase["title"].strip().lower() != "the switch" or showcase["href"] != "/shop/the-switch" or showcase["path"] != "/" or not showcase["activeLoaded"] or showcase["activeOpacity"] < 0.95 or showcase["selected"] != 1:
                problems.append(f"Category showcase did not transition cleanly: {showcase}")

            for selector, wait_ms, probe in [
                (".home-blog", 1000, "Array.from(document.querySelectorAll('.home-blog .blog-card__media')).map(n => ({op: parseFloat(getComputedStyle(n).opacity), tf: getComputedStyle(n).transform}))"),
            ]:
                page.locator(selector).scroll_into_view_if_needed()
                page.wait_for_timeout(wait_ms)
                res = page.evaluate(probe)
                report[f"reveal_{selector.strip('.')}"] = res
                if any(r["op"] < 0.99 for r in res):
                    problems.append(f"{selector}: elements not fully visible after reveal: {res}")
                if any(r.get("tf") not in (None, "none") for r in res):
                    problems.append(f"{selector}: transform not cleared after reveal: {res}")

            # Client feedback (2026-12-25): the FlashX interactive homepage showcase was removed;
            # verify the section stays absent and the page remains fully visible.
            report["flashx_home_removed"] = page.locator(".flashx-feature").count() == 0
            report["home_cls"] = page.evaluate("window.__cls")

            # Route change cleanup
            errors.clear()
            page.locator(".site-header__logo").click()
            page.wait_for_timeout(500)
            page.goto(base + "/find-my-bike", wait_until="networkidle")
            page.wait_for_timeout(400)
            if errors:
                problems.append(f"Route change errors: {errors[:3]}")

            # Fresh page on a non-home route: GSAP must not be requested
            gsap_requests.clear()
            page2 = context.new_page()
            page2.on("request", lambda r: gsap_requests.append(r.url) if "gsap" in r.url.lower() else None)
            page2.goto(base + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
            page2.wait_for_timeout(500)
            report["gsap_requested_non_home"] = bool(gsap_requests)
            if gsap_requests:
                problems.append("GSAP loaded on a non-showcase route")
            page2.close()

            # CLS on key routes
            cls = {}
            for route in ["/", "/shop", "/find-my-bike", "/product/flashx-for-hero-xpulse-200", "/configure"]:
                page.goto(base + route, wait_until="networkidle")
                page.wait_for_timeout(900)
                cls[route] = round(page.evaluate("window.__cls"), 4)
            report["cls"] = cls
            if any(v >= 0.1 for v in cls.values()):
                problems.append(f"CLS over 0.1: {cls}")
            if errors:
                problems.append(f"Console/page errors: {errors[:3]}")
            if failed:
                problems.append(f"Failed requests: {failed[:3]}")
            context.close()

            # Reduced motion context
            rctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
            rpage = rctx.new_page()
            rerrors = []
            rgsap = []
            rpage.on("console", lambda m: rerrors.append(m.text) if m.type == "error" else None)
            rpage.on("pageerror", lambda e: rerrors.append(str(e)))
            rpage.on("request", lambda r: rgsap.append(r.url) if "gsap" in r.url.lower() else None)
            rpage.goto(base + "/", wait_until="networkidle")
            rpage.wait_for_timeout(600)
            rstate = rpage.evaluate("""() => ({
              copy: Array.from(document.querySelectorAll('.home-hero--static .home-hero__copy > *')).every((n) => parseFloat(getComputedStyle(n).opacity) > 0.99),
              showcaseTabs: document.querySelectorAll('.cat-showcase__tab').length === 6,
              showcaseImg: (() => { const a = document.querySelector('.cat-showcase__img.is-active'); return Boolean(a && parseFloat(getComputedStyle(a).opacity) > 0.99); })(),
              blog: document.querySelectorAll('.home-blog .blog-card').length === 3,
            })""")
            report["reduced_motion"] = rstate
            if rgsap:
                problems.append("Reduced motion: GSAP still requested")
            if not all(rstate.values()):
                problems.append(f"Reduced motion: content not fully visible {rstate}")
            if rerrors:
                problems.append(f"Reduced motion errors: {rerrors[:3]}")
            rctx.close()
            browser.close()
    finally:
        stop(proc)

    print(json.dumps(report, indent=2))
    if problems:
        print("MOTION CHECK FAILED")
        for item in problems:
            print(" -", item)
        return 1
    print("MOTION CHECK PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
