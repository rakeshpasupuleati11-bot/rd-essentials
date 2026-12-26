"""Final visual-refinement QA: typography lock, content punctuation, product media
contain/clipping rules, solid inner-page surfaces and loading placeholder cleanup."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORT = 4177

FONT_JS = r"""
async () => {
  const out = {};
  for (const f of ['BigShoulders-Regular.woff2', 'BigShoulders-Bold.woff2', 'BebasNeue-Regular.woff2']) {
    const res = await fetch('/assets/fonts/' + f);
    out[f] = res.ok;
  }
  const fam = (sel) => {
    const n = document.querySelector(sel);
    return n ? getComputedStyle(n).fontFamily : null;
  };
  out.families = {
    heroTitle: fam('.home-hero--static .hero__title'),
    sectionTitle: fam('.section-title'),
    body: fam('body'),
    nav: fam('.site-nav__link'),
    button: fam('.btn'),
    cardTitle: fam('.product-card__title'),
  };
  const accent = document.querySelector('.section-title .accent');
  out.sectionAccentStyle = accent ? getComputedStyle(accent).fontStyle : null;
  const heroAccent = document.querySelector('.home-hero--static .hero__title .accent');
  out.heroAccentStyle = heroAccent ? getComputedStyle(heroAccent).fontStyle : null;
  return out;
}
"""

MEDIA_JS = r"""
(containSelectors) => {
  const bad = [];
  for (const sel of containSelectors) {
    document.querySelectorAll(sel).forEach((img) => {
      const fit = getComputedStyle(img).objectFit;
      if (fit !== 'contain') bad.push({ sel, fit, src: img.getAttribute('src') });
    });
  }
  const missingAlt = Array.from(document.querySelectorAll('img')).filter((i) => !i.hasAttribute('alt')).map((i) => i.src);
  const missingDims = Array.from(document.querySelectorAll('img')).filter((i) => !(i.hasAttribute('width') && i.hasAttribute('height'))).map((i) => i.getAttribute('src'));
  const broken = Array.from(document.querySelectorAll('img')).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src'));
  return { bad, missingAlt, missingDims, broken };
}
"""

SURFACE_JS = r"""
() => {
  const bg = (sel) => { const n = document.querySelector(sel); return n ? getComputedStyle(n).backgroundImage : null; };
  return {
    pageHero: bg('.page-hero'),
    productHero: bg('.product-hero'),
    authSide: bg('.auth-side'),
    contactInfo: bg('.contact-info'),
    configPanel: bg('.config-panel'),
  };
}
"""

TEXT_JS = r"""
() => {
  const text = document.body.innerText.replace(/\s+/g, ' ');
  const issues = [];
  if (text.includes('[object')) issues.push('[object artifact');
  if (/\uFFFD/.test(text)) issues.push('replacement character');
  if (/\s\?\s/.test(text)) issues.push('space-question-space artifact');
  if (/!!/.test(text)) issues.push('double exclamation');
  if (/\?\?/.test(text)) issues.push('double question mark');
  if (/[A-Za-z]\?[A-Za-z]/.test(text)) issues.push('embedded question mark');
  return { issues, sample: text.slice(0, 120) };
}
"""

OVERVIEW_JS = r"""
() => {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const paras = Array.from(document.querySelectorAll('.product-overview__main p')).map((p) => p.textContent.trim());
  const keys = paras.map(norm);
  const dups = [];
  for (let i = 0; i < keys.length; i += 1) {
    for (let j = i + 1; j < keys.length; j += 1) {
      if (keys[i] === keys[j] || keys[i].includes(keys[j]) || keys[j].includes(keys[i])) dups.push([i, j]);
    }
  }
  const benefits = Array.from(document.querySelectorAll('.product-overview__side li')).map((li) => norm(li.textContent));
  const benefitDups = benefits.length - new Set(benefits).size;
  return { paragraphs: paras.length, dups, benefitDups, hasEyebrow: Boolean(document.querySelector('.kit .eyebrow')) };
}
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
    for candidate in (f"http://localhost:{PORT}", "http://localhost:4173"):
        if wait_for(candidate + "/", timeout=1.5):
            base = candidate
            break
    if not base:
        proc = start_preview(PORT)
        base = f"http://localhost:{PORT}"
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

            # 1. Fonts and typography lock on home
            page.goto(base + "/", wait_until="networkidle")
            font_info = page.evaluate(FONT_JS)
            report["fonts"] = font_info
            if not all(v for k, v in font_info.items() if k.endswith(".woff2")):
                problems.append("Approved font file failed to load")
            fam = font_info["families"]
            if not fam["heroTitle"] or "Big Shoulders" not in fam["heroTitle"]:
                problems.append(f"Hero title font not Big Shoulders: {fam['heroTitle']}")
            if not fam["sectionTitle"] or "Big Shoulders" not in fam["sectionTitle"]:
                problems.append(f"Section title font not Big Shoulders: {fam['sectionTitle']}")
            for role in ("body", "nav", "button"):
                if not fam[role] or "Big Shoulders" in fam[role]:
                    problems.append(f"{role} font not commercial UI sans: {fam[role]}")
            if font_info["sectionAccentStyle"] not in (None, "normal"):
                problems.append(f"Section accent should be upright, got {font_info['sectionAccentStyle']}")
            if font_info["heroAccentStyle"] != "italic":
                problems.append(f"Hero accent should retain italic, got {font_info['heroAccentStyle']}")

            # 2. Home content checks
            home_text = page.evaluate(TEXT_JS)
            report["home_text_issues"] = home_text["issues"]
            if home_text["issues"]:
                problems.append(f"Home text artifacts: {home_text['issues']}")
            if page.locator(".best-sellers .eyebrow").count() != 0:
                problems.append("Best Sellers still has redundant eyebrow")
            if "riding merchandise — all in one place." not in page.locator(".shop-cats .section-text").inner_text():
                problems.append("Approved Shop by Category description not restored")
            if "No motorcycle selected yet — choose your bike" not in page.locator(".config-showcase__hint").inner_text():
                problems.append("Configure hint punctuation not corrected")

            # 3. Inner page surfaces + media rules
            contain_selectors = [
                ".product-card__media img",
                ".cat-tile__img",
                ".product-thumb img",
                ".product-hero__main-img",
                ".quick-view__media img",
                ".kit__media img",
            ]
            page.goto(base + "/shop", wait_until="networkidle")
            surf = page.evaluate(SURFACE_JS)
            report["shop_surfaces"] = surf
            if surf["pageHero"] and surf["pageHero"] != "none":
                problems.append(f"Shop page hero still uses gradient: {surf['pageHero']}")
            media = page.evaluate(MEDIA_JS, contain_selectors)
            report["shop_media"] = media
            if media["bad"] or media["missingAlt"] or media["missingDims"]:
                problems.append(f"Shop media issues: {media}")
            page.goto(base + "/product/the-switch", wait_until="networkidle")
            surf = page.evaluate(SURFACE_JS)
            report["product_surfaces"] = surf
            if surf["productHero"] and surf["productHero"] != "none":
                problems.append(f"Product hero still uses gradient: {surf['productHero']}")
            media = page.evaluate(MEDIA_JS, contain_selectors)
            if media["bad"] or media["missingAlt"] or media["missingDims"]:
                problems.append(f"Product media issues: {media}")
            overview = page.evaluate(OVERVIEW_JS)
            report["overview_the_switch"] = overview
            if overview["dups"] or overview["benefitDups"] or overview["hasEyebrow"]:
                problems.append(f"Product overview issues (the-switch): {overview}")
            # quick view media contain
            page.goto(base + "/shop", wait_until="networkidle")
            page.locator('.product-card button[aria-label^="Quick view"]').first.click()
            page.locator(".quick-view").wait_for(state="visible")
            qv = page.evaluate(MEDIA_JS, [".quick-view__media img"])
            report["quick_view_media"] = qv
            if qv["bad"]:
                problems.append(f"Quick view product image cropped: {qv['bad']}")

            # overview duplicates on representative products
            overview_results = {}
            for route in ["/product/flashx-for-hero-xpulse-200", "/product/the-harness", "/product/dp-brake-pads-for-bmw-r1250gs", "/product/dp-brake-pads-for-benelli-bn302"]:
                page.goto(base + route, wait_until="networkidle")
                overview_results[route] = page.evaluate(OVERVIEW_JS)
            report["overview_samples"] = overview_results
            for route, ov in overview_results.items():
                if ov["dups"] or ov["benefitDups"] or ov["hasEyebrow"]:
                    problems.append(f"Overview duplication on {route}: {ov}")

            # 4. Configure page surfaces
            page.goto(base + "/configure", wait_until="networkidle")
            surf = page.evaluate(SURFACE_JS)
            report["configure_surfaces"] = surf
            if surf["configPanel"] and surf["configPanel"] != "none":
                problems.append(f"Configurator panel still uses gradient: {surf['configPanel']}")

            # 5. Text artifacts across routes
            text_routes = ["/", "/shop", "/find-my-bike", "/configure", "/product/flashx-for-hero-xpulse-200", "/cart", "/checkout", "/faq", "/contact", "/support", "/installation", "/warranty", "/policies/shipping", "/about", "/blog", "/merchandise", "/wishlist", "/search", "/login", "/account"]
            text_issues = {}
            for route in text_routes:
                page.goto(base + route, wait_until="networkidle")
                res = page.evaluate(TEXT_JS)
                if res["issues"]:
                    text_issues[route] = res["issues"]
            report["text_artifact_routes"] = len(text_issues)
            if text_issues:
                report["text_issues"] = text_issues
                problems.append(f"Text artifacts on {len(text_issues)} routes: {list(text_issues)}")

            # 6. Placeholder cleanup in build output
            dist = ROOT / "dist" / "assets"
            built_js = "\n".join(p.read_text(encoding="utf-8", errors="ignore") for p in dist.glob("index-*.js"))
            built_css = "\n".join(p.read_text(encoding="utf-8", errors="ignore") for p in dist.glob("index-*.css"))
            report["placeholder"] = {
                "generic_skeleton_removed": "page-skeleton" not in built_css and "page-skeleton" not in built_js,
                "page_specific_present": "page-placeholder--" in built_js and ".page-placeholder" in built_css,
            }
            if not all(report["placeholder"].values()):
                problems.append(f"Placeholder cleanup issue: {report['placeholder']}")

            if errors:
                problems.append(f"Console/page errors: {errors[:3]}")
            context.close()
            browser.close()
    finally:
        stop(proc)

    print(json.dumps(report, indent=2))
    if problems:
        print("FINAL VISUAL QA FAILED")
        for item in problems:
            print(" -", item)
        return 1
    print("FINAL VISUAL QA PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
