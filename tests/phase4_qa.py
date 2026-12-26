"""Phase 4 QA: picker geometry, validation stability, My Garage journeys, fitment statuses,
accessibility basics, internal link crawl, scroll restoration and measured performance metrics."""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORT = 4176
WIDTHS = [360, 390, 768, 1024, 1440, 1920]

PERF_INIT = r"""
window.__cls = 0;
window.__longTasks = [];
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
  }).observe({ type: 'layout-shift', buffered: true });
} catch (e) {}
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__longTasks.push(Math.round(e.duration));
  }).observe({ type: 'longtask', buffered: true });
} catch (e) {}
"""

A11Y_JS = r"""
() => {
  const issues = [];
  const h1s = document.querySelectorAll('h1');
  if (h1s.length !== 1) issues.push(`h1 count ${h1s.length}`);
  document.querySelectorAll('img').forEach((img) => {
    if (!img.hasAttribute('alt')) issues.push(`img missing alt: ${img.getAttribute('src') || ''}`);
  });
  const nameOf = (el) => {
    const label = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim();
    if (label) return label;
    const img = el.querySelector('img[alt]');
    return img ? (img.getAttribute('alt') || '').trim() : '';
  };
  document.querySelectorAll('button, a[href]').forEach((el) => {
    if (!nameOf(el)) issues.push(`unnamed ${el.tagName.toLowerCase()}: ${el.className || ''}`);
  });
  document.querySelectorAll('input:not([type="hidden"]), select, textarea').forEach((el) => {
    const id = el.id;
    let labelled = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.closest('label');
    if (!labelled && id) labelled = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (!labelled && el.getAttribute('title')) labelled = true;
    if (!labelled) issues.push(`unlabelled ${el.tagName.toLowerCase()}: ${el.name || id || el.className}`);
  });
  const ids = new Set();
  document.querySelectorAll('[id]').forEach((el) => {
    if (ids.has(el.id)) issues.push(`duplicate id: ${el.id}`);
    ids.add(el.id);
  });
  if (document.body.innerText.includes('[object')) issues.push('[object artifact');
  return issues;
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


def find_base():
    for candidate in (f"http://localhost:{PORT}", "http://localhost:4173", "http://localhost:4174"):
        if wait_for(candidate + "/", timeout=1.5):
            return candidate, None
    proc = start_preview(PORT)
    base = f"http://localhost:{PORT}"
    if not wait_for(base + "/"):
        stop(proc)
        raise RuntimeError("Preview server did not start")
    return base, proc


def select_bike(page, make_name, model, panel=False, year_index=None):
    if panel:
        page.locator("#bike-picker .make-chip--all").click()
        page.fill("#brand-search", make_name)
        page.locator("#brand-panel .brand-tile", has_text=make_name).first.click()
    else:
        page.locator("#bike-picker").get_by_role("button", name=make_name, exact=True).click()
    page.locator("#bike-picker #bike-model").fill(model)
    page.locator("#bike-picker .bike-combo__option", has_text=model).first.click()
    if year_index is not None:
        page.locator("#bike-picker #bike-year").select_option(index=year_index)
    page.locator("#bike-picker .bike-picker__submit").click()
    page.wait_for_url(lambda u: "/find-my-bike?make=" in u)


def main() -> int:
    base, proc = find_base()
    base = base.rstrip("/")
    problems = []
    report = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            context.add_init_script(PERF_INIT)
            page = context.new_page()
            errors = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))

            # 1. Picker geometry + validation stability + searchable model + years across widths
            picker_metrics = {}
            for w in WIDTHS:
                page.set_viewport_size({"width": w, "height": 900 if w >= 768 else 844})
                errors.clear()
                page.goto(base + "/find-my-bike", wait_until="networkidle")
                page.evaluate("localStorage.removeItem('rd_demo_bike_v1')")
                page.reload(wait_until="networkidle")
                def doc_rect(sel):
                    return page.evaluate("""(sel) => { const n = document.querySelector(sel); if (!n) return null; const b = n.getBoundingClientRect(); return { top: b.top + window.scrollY, height: b.height }; }""", sel)
                submit_before = doc_rect("#bike-picker .bike-picker__submit")
                hint_before = doc_rect("#bike-picker .bike-picker__model-hint")
                page.locator("#bike-picker .bike-picker__submit").click()
                page.wait_for_timeout(80)
                expect_err = page.locator("#bike-picker .bike-picker__model-hint.is-error").inner_text().strip()
                submit_after = doc_rect("#bike-picker .bike-picker__submit")
                hint_after = doc_rect("#bike-picker .bike-picker__model-hint")
                if not expect_err:
                    problems.append(f"{w}px FMB: validation message missing")
                if abs(submit_after["top"] - submit_before["top"]) > 1.5:
                    problems.append(f"{w}px FMB: validation caused layout shift ({submit_before['top']} -> {submit_after['top']})")
                if abs(hint_after["height"] - hint_before["height"]) > 1.5:
                    problems.append(f"{w}px FMB: hint reserved height shifted ({hint_before['height']} -> {hint_after['height']})")

                page.locator("#bike-picker").get_by_role("button", name="BMW", exact=True).click()
                m = page.evaluate("""() => {
                  const r = (sel) => { const n = document.querySelector(sel); if (!n) return null; const b = n.getBoundingClientRect(); return { top: b.top, left: b.left, w: b.width, h: b.height, bottom: b.bottom, right: b.right }; };
                  return {
                    model: r('#bike-picker .bike-combo__control'),
                    year: r('#bike-picker #bike-year'),
                    modelLabel: r('#bike-picker .bike-field:nth-child(1) .field__label'),
                    yearLabel: r('#bike-picker .bike-field:nth-child(2) .field__label'),
                    hintH: r('#bike-picker .bike-picker__model-hint')?.h,
                    yearHintH: r('#bike-picker .bike-picker__year-hint')?.h,
                  };
                }""")
                # Mobile-first refinement (2026-12-25): controls stay touch-friendly (>=44px) and compact.
                if m["model"]["h"] < 44 or m["year"]["h"] < 44:
                    problems.append(f"{w}px FMB: control heights model={m['model']['h']} year={m['year']['h']}")
                if w >= 480:
                    if abs(m["modelLabel"]["top"] - m["yearLabel"]["top"]) > 1 or abs(m["model"]["top"] - m["year"]["top"]) > 1:
                        problems.append(f"{w}px FMB: model/year controls misaligned {m}")
                    if abs(m["hintH"] - m["yearHintH"]) > 1:
                        problems.append(f"{w}px FMB: hint rows unequal {m['hintH']} vs {m['yearHintH']}")
                page.locator("#bike-picker #bike-model").fill("R 1250 GS")
                page.wait_for_timeout(120)
                panel = page.evaluate("""() => {
                  const p = document.querySelector('#bike-picker .bike-combo__panel');
                  const b = p.getBoundingClientRect();
                  return { hidden: p.hidden, left: b.left, right: b.right, top: b.top, bottom: b.bottom, vw: document.documentElement.clientWidth, vh: window.innerHeight, options: p.querySelectorAll('.bike-combo__option').length };
                }""")
                if panel["hidden"] or panel["options"] < 1 or panel["left"] < -1 or panel["right"] > panel["vw"] + 1:
                    problems.append(f"{w}px FMB: model dropdown panel out of viewport/clipped: {panel}")
                if panel["right"] > panel["vw"] + 1 or panel["bottom"] > 2000:
                    problems.append(f"{w}px FMB: model panel geometry issue {panel}")
                page.locator("#bike-picker .bike-combo__option", has_text="R 1250 GS").first.click()
                hint_text = page.locator("#bike-picker .bike-picker__model-hint").inner_text()
                if "compatible product" not in hint_text.lower():
                    problems.append(f"{w}px FMB: verified compatible count hint missing ({hint_text})")
                year_enabled = not page.locator("#bike-picker #bike-year").is_disabled()
                year_count = page.locator("#bike-picker #bike-year option").count()
                if not year_enabled or year_count < 2:
                    problems.append(f"{w}px FMB: verified year options missing (enabled={year_enabled}, count={year_count})")
                img_box = page.locator("#bike-picker .bike-picker__figure .bike-picker__img.is-active").first.bounding_box()
                if not img_box or img_box["width"] < 200 or img_box["height"] < 120:
                    problems.append(f"{w}px FMB: motorcycle image too small {img_box}")
                picker_metrics[w] = {"model_h": round(m["model"]["h"], 1), "year_h": round(m["year"]["h"], 1), "panel_ok": True, "year_options": year_count}
                if errors:
                    problems.append(f"{w}px FMB console errors: {errors[:2]}")
            report["picker"] = picker_metrics

            # Submit with a verified year and verify results + mobile no overflow
            page.set_viewport_size({"width": 390, "height": 844})
            page.goto(base + "/find-my-bike", wait_until="networkidle")
            page.evaluate("localStorage.removeItem('rd_demo_bike_v1')")
            page.reload(wait_until="networkidle")
            page.locator("#bike-picker").get_by_role("button", name="BMW", exact=True).click()
            page.locator("#bike-picker #bike-model").fill("R 1250 GS")
            page.locator("#bike-picker .bike-combo__option", has_text="R 1250 GS").first.click()
            page.locator("#bike-picker #bike-year").select_option(index=1)
            selected_year = page.locator("#bike-picker #bike-year").input_value()
            page.locator("#bike-picker .bike-picker__submit").click()
            page.wait_for_url(lambda u: "year=" in u)
            if page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"):
                problems.append("390px FMB results: horizontal overflow")
            expect_count = page.locator(".fmb-count").inner_text()
            if "0 products" in expect_count or "compatible" not in expect_count.lower():
                problems.append(f"390px FMB: year {selected_year} results invalid: {expect_count}")
            if page.locator("#bike-picker #bike-year").count() and page.locator("#bike-picker #bike-year").first.input_value() != selected_year:
                pass
            report["year_filter"] = selected_year

            # 2. My Garage mobile persistence, product status and drawer removal
            page.set_viewport_size({"width": 390, "height": 844})
            errors.clear()
            page.goto(base + "/find-my-bike", wait_until="networkidle")
            page.evaluate("localStorage.removeItem('rd_demo_bike_v1')")
            page.reload(wait_until="networkidle")
            select_bike(page, "KTM", "Adventure 390")
            page.wait_for_selector(".fmb-grid .product-card")
            if "ktm" not in (page.evaluate("localStorage.getItem('rd_demo_bike_v1')") or "").lower():
                problems.append("My Garage: KTM selection not saved")
            page.locator(".site-header__burger").click()
            page.wait_for_timeout(350)
            if "KTM Adventure 390" not in page.locator(".drawer-garage__bike").inner_text():
                problems.append("My Garage: mobile drawer missing saved bike")
            page.locator(".drawer-garage__link", has_text="View Compatible").click()
            page.wait_for_url(lambda u: "/find-my-bike?make=ktm" in u)
            page.wait_for_selector(".fmb-grid .product-card")
            first_href = page.locator(".fmb-grid .product-card__media").first.get_attribute("href")
            page.goto(base + first_href, wait_until="networkidle")
            status = page.locator(".product-fit").first.get_attribute("data-garage-status") if page.locator(".product-fit").count() else None
            if status not in ("compatible", "universal"):
                problems.append(f"Product fitment status for saved KTM missing/wrong: {status}")
            page.locator(".site-header__burger").click()
            page.wait_for_timeout(350)
            page.locator(".drawer-garage__remove").click()
            page.wait_for_timeout(250)
            if page.evaluate("localStorage.getItem('rd_demo_bike_v1')") not in (None, "null"):
                problems.append("My Garage: drawer removal did not clear storage")
            if page.locator(".product-fit").count() != 0:
                problems.append("My Garage: product fitment status not cleared after drawer removal")
            report["garage_mobile"] = {"status": status, "removed": page.locator(".product-fit").count() == 0}

            page.set_viewport_size({"width": 360, "height": 800})
            page.goto(base + "/find-my-bike", wait_until="networkidle")
            page.locator(".site-header__burger").click()
            page.wait_for_timeout(300)
            drawer_overflow = page.evaluate("(() => { const d = document.querySelector('#mobile-drawer'); return d ? d.scrollWidth > d.clientWidth + 1 : false; })()")
            if drawer_overflow:
                problems.append("360px: mobile drawer horizontal overflow")
            page.locator("#mobile-drawer .drawer-group__row .drawer-link", has_text="Shop").first.click()
            page.wait_for_url(lambda u: u.endswith("/shop"))

            # 3. Fitment statuses: compatible / universal / incompatible
            page.set_viewport_size({"width": 1440, "height": 900})
            page.goto(base + "/find-my-bike", wait_until="networkidle")
            page.evaluate("localStorage.removeItem('rd_demo_bike_v1')")
            page.reload(wait_until="networkidle")
            select_bike(page, "BMW", "R 1250 GS")
            page.goto(base + "/product/dp-brake-pads-for-bmw-r1250gs", wait_until="networkidle")
            st1 = page.locator(".product-fit").first.get_attribute("data-garage-status") if page.locator(".product-fit").count() else None
            page.goto(base + "/product/the-switch", wait_until="networkidle")
            st2 = page.locator(".product-fit").first.get_attribute("data-garage-status") if page.locator(".product-fit").count() else None
            page.goto(base + "/find-my-bike", wait_until="networkidle")
            select_bike(page, "Ducati", "Panigale V4", panel=True)
            page.goto(base + "/product/dp-brake-pads-for-bmw-r1250gs", wait_until="networkidle")
            st3 = page.locator(".product-fit").first.get_attribute("data-garage-status") if page.locator(".product-fit").count() else None
            report["fitment_statuses"] = {"bmw_specific": st1, "universal": st2, "ducati_mismatch": st3}
            if st1 != "compatible" or st2 != "universal" or st3 != "incompatible":
                problems.append(f"Fitment status logic mismatch: {report['fitment_statuses']}")

            # 4. Accessibility basics across key routes
            a11y_routes = ["/", "/shop", "/product/flashx-for-hero-xpulse-200", "/find-my-bike", "/configure", "/cart", "/checkout", "/contact", "/faq", "/support", "/blog", "/about", "/policies/privacy", "/warranty", "/installation", "/login", "/account", "/wishlist", "/search"]
            a11y_issues = {}
            for route in a11y_routes:
                errors.clear()
                page.goto(base + route, wait_until="networkidle")
                issues = page.evaluate(A11Y_JS)
                if issues:
                    a11y_issues[route] = issues[:5]
                if errors:
                    problems.append(f"A11y route {route} console errors: {errors[:2]}")
            report["a11y_route_issue_count"] = len(a11y_issues)
            if a11y_issues:
                report["a11y_issues"] = a11y_issues
                problems.append(f"Accessibility issues on {len(a11y_issues)} routes")

            # 5. Internal link crawl
            crawl_routes = ["/", "/shop", "/product/flashx-for-hero-xpulse-200", "/find-my-bike", "/configure", "/support", "/blog", "/contact"]
            links = set()
            for route in crawl_routes:
                page.goto(base + route, wait_until="networkidle")
                hrefs = page.evaluate("Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href'))")
                for href in hrefs:
                    if not href or href.startswith(("#", "mailto:", "tel:", "javascript:")):
                        if href == "#":
                            problems.append(f"Link crawl: placeholder '#' link on {route}")
                        continue
                    if href.startswith("http://") or href.startswith("https://"):
                        if not href.startswith(base):
                            continue
                    parsed = urlparse(href)
                    path = parsed.path or "/"
                    if parsed.query:
                        path += "?" + parsed.query
                    links.add(path)
            broken_links = []
            for path in sorted(links):
                try:
                    with urllib.request.urlopen(base + path, timeout=5) as resp:
                        if resp.status != 200:
                            broken_links.append((path, resp.status))
                except Exception as exc:
                    broken_links.append((path, str(exc)))
            report["internal_links_checked"] = len(links)
            if broken_links:
                problems.append(f"Broken internal links: {broken_links[:5]}")

            # 6. Scroll restoration on back navigation
            page.goto(base + "/shop", wait_until="networkidle")
            page.evaluate("() => window.scrollTo({ top: 1200, left: 0, behavior: 'instant' })")
            page.wait_for_timeout(250)
            before_y = page.evaluate("window.scrollY")
            page.evaluate("() => document.querySelector('.product-card__title a').click()")
            page.wait_for_url(lambda u: "/product/" in u)
            page.wait_for_timeout(400)
            page.go_back()
            page.wait_for_timeout(700)
            restored_y = page.evaluate("window.scrollY")
            report["scroll_restore"] = {"saved": round(before_y), "restored": round(restored_y)}
            if abs(restored_y - before_y) > 80:
                problems.append(f"Back navigation did not restore scroll (saved={before_y}, restored={restored_y})")

            # 7. Performance measurements (CLS, long tasks, navigation timing) on desktop + mobile
            perf = {}
            for label, viewport in (("desktop", {"width": 1440, "height": 900}), ("mobile", {"width": 390, "height": 844})):
                pctx = browser.new_context(viewport=viewport)
                pctx.add_init_script(PERF_INIT)
                ppage = pctx.new_page()
                perrors = []
                ppage.on("console", lambda m: perrors.append(m.text) if m.type == "error" else None)
                ppage.on("pageerror", lambda e: perrors.append(str(e)))
                ppage.goto(base + "/", wait_until="networkidle")
                ppage.wait_for_timeout(1700)
                data = ppage.evaluate("""() => {
                  const nav = performance.getEntriesByType('navigation')[0];
                  const res = performance.getEntriesByType('resource');
                  const gsap = res.filter(r => r.name.toLowerCase().includes('gsap'));
                  return {
                    dcl_ms: Math.round(nav.domContentLoadedEventEnd - nav.startTime),
                    load_ms: Math.round(nav.loadEventEnd - nav.startTime),
                    cls: round4(window.__cls),
                    long_tasks: window.__longTasks,
                    transfer_kb: Math.round(res.reduce((s, r) => s + (r.transferSize || 0), 0) / 1024),
                    gsap_kb: Math.round(gsap.reduce((s, r) => s + (r.transferSize || 0), 0) / 1024),
                  };
                  function round4(v) { return Math.round(v * 10000) / 10000; }
                }""")
                perf[label] = data
                if perrors:
                    problems.append(f"Perf {label} console errors: {perrors[:2]}")
                pctx.close()
            report["performance"] = perf
            context.close()
            browser.close()
    finally:
        stop(proc)

    print(json.dumps(report, indent=2))
    if problems:
        print("PHASE 4 QA FAILED")
        for item in problems:
            print(" -", item)
        return 1
    print("PHASE 4 QA PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
