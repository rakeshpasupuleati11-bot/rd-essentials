"""Mobile-first refinement QA for the RD Essentials approval prototype.

Checks the refined homepage (section order, removed sections, interactive category
showcase), mobile flows (shop, product, bike finder, configurator, cart, checkout),
sticky mobile bars, responsive widths 320-430 and console/network cleanliness.

Usage:
    python tests/refine_qa.py --base-url http://127.0.0.1:5173
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "output" / "refine"
WIDTHS = [320, 360, 375, 390, 414, 430]
RESPONSIVE_ROUTES = ["/", "/shop", "/product/flashx-for-hero-xpulse-200", "/find-my-bike", "/configure", "/cart", "/checkout", "/about", "/support", "/installation", "/warranty", "/blog", "/contact", "/faq", "/merchandise", "/search", "/wishlist", "/account", "/login"]

CATEGORY_EXPECT = [
    ("FlashX", "/shop/flashx"),
    ("DP Brake Pads", "/shop/dp-brake-pads"),
    ("The Switch", "/shop/the-switch"),
    ("The Harness", "/shop/the-harness"),
    ("Idle Control Valve", "/shop/idle-control-valve"),
    ("Merchandise", "/merchandise"),
]

results = {"checks": [], "errors": [], "measurements": {}}


def record(name, ok, detail=""):
    results["checks"].append({"name": name, "ok": bool(ok), "detail": detail})
    if not ok:
        results["errors"].append(f"{name}: {detail}")


def attach_errors(page, bucket):
    page.on("console", lambda m: bucket.append(f"console[{m.type}]: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: bucket.append(f"pageerror: {e}"))
    page.on("requestfailed", lambda r: bucket.append(f"requestfailed: {r.url} ({r.failure})"))


def wait_rendered(page):
    page.wait_for_function("""() => {
        const main = document.querySelector('main');
        return main && main.children.length > 0 && !document.querySelector('.page-placeholder');
    }""")
    page.wait_for_timeout(260)


def check_clean(page, name, errors):
    bad = [e for e in errors if "favicon" not in e.lower()]
    record(f"{name}: console/network clean", not bad, "; ".join(bad[:3]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base-url", default="http://127.0.0.1:5173")
    args = ap.parse_args()
    base = args.base_url.rstrip("/")
    (OUT / "after").mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        errors = []
        attach_errors(page, errors)

        # ---------- 1. Homepage structure + category showcase ----------
        page.goto(base + "/", wait_until="networkidle")
        wait_rendered(page)
        record("Home: removed sections absent", page.locator(".best-sellers, .merch-editorial, .flashx-feature").count() == 0, "removed sections present")
        order = page.evaluate("Array.from(document.querySelectorAll('main .home > section')).map(s => s.className)")
        record("Home: section order", len(order) == 6 and "home-hero" in order[0] and "find-bike" in order[1] and "shop-cats" in order[2] and "config-showcase" in order[3] and "home-blog" in order[4] and "trust-section" in order[5], str(order))
        record("Home: six categories in showcase", page.locator(".cat-showcase__tab").count() == 6, str(page.locator(".cat-showcase__tab").count()))
        record("Home: category label/heading", "SHOP BY CATEGORY" in page.locator("#categories .eyebrow").first.inner_text().upper() and "UPGRADES FOR EVERY RIDING NEED." in page.locator("#categories .section-title").first.inner_text().upper(), page.locator("#categories .section-title").first.inner_text())
        record("Home: no cat-grid legacy tiles", page.locator(".cat-grid").count() == 0, "legacy grid still present")

        # Mobile layout order inside category showcase: image -> copy -> selector
        geo = page.evaluate("""() => {
            const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {y: b.y, bottom: b.bottom, h: b.height, w: b.width}; };
            return {stage: r('.cat-showcase__stage'), copy: r('.cat-showcase__copy'), list: r('.cat-showcase__list'), tabs: Array.from(document.querySelectorAll('.cat-showcase__tab')).map((b) => { const x = b.getBoundingClientRect(); return {x: x.x, y: x.y, w: x.width, h: x.height}; })};
        }""")
        record("Home mobile: category showcase order", geo["stage"]["bottom"] <= geo["copy"]["y"] + 2 and geo["copy"]["bottom"] <= geo["list"]["y"] + 2, str(geo))
        record("Home mobile: category selector two columns", len({round(t["x"]) for t in geo["tabs"]}) == 2 and len({round(t["y"]) for t in geo["tabs"]}) == 3, str([(t["x"], t["y"]) for t in geo["tabs"]]))
        record("Home mobile: category selector touch height", all(t["h"] >= 44 for t in geo["tabs"]), str([t["h"] for t in geo["tabs"]]))

        # Links first: entire boxes are anchors with explicit, verified destinations.
        record("Home: initial Explore Category href is valid", page.locator(".cat-showcase__cta").get_attribute("href") == "/shop/flashx", str(page.locator(".cat-showcase__cta").get_attribute("href")))
        link_info = page.evaluate("Array.from(document.querySelectorAll('.cat-showcase__tab')).map(a => ({tag: a.tagName, href: a.getAttribute('href')}))")
        record("Home: category boxes are links with explicit verified hrefs", len(link_info) == 6 and all(x["tag"] == "A" and x["href"] == CATEGORY_EXPECT[i][1] for i, x in enumerate(link_info)), str(link_info))
        record("Home: Explore All Products href is /shop", page.locator(".shop-cats__cta").get_attribute("href") == "/shop", str(page.locator(".shop-cats__cta").get_attribute("href")))
        cta_box = page.locator(".shop-cats__cta").bounding_box()
        record("Home mobile: Explore All Products visible with 44px touch target", page.locator(".shop-cats__cta").is_visible() and cta_box is not None and cta_box["height"] >= 44, str(cta_box))
        auto_before = page.locator(".cat-showcase__title").inner_text()
        page.wait_for_timeout(1100)
        auto_after = page.locator(".cat-showcase__title").inner_text()
        record("Home: category showcase no autoplay", auto_before == auto_after, f"{auto_before} -> {auto_after}")
        # Mobile: one tap on the whole box navigates directly to its products.
        tap_ok = True
        tap_detail = []
        for i, (label, href) in enumerate(CATEGORY_EXPECT):
            page.goto(base + "/", wait_until="networkidle")
            wait_rendered(page)
            page.locator(".shop-cats").scroll_into_view_if_needed()
            page.wait_for_timeout(600)
            page.locator(".cat-showcase__tab").nth(i).click()
            page.wait_for_url(re.compile(re.escape(href) + r"$"))
            wait_rendered(page)
            tpl = page.evaluate("document.querySelector('main').dataset.template")
            cards = page.locator(".product-card").count()
            slug = href.rstrip("/").split("/")[-1]
            h1 = page.locator("h1").first.inner_text().strip()
            ok = tpl in ("category", "merchandise") and cards >= 1 and "not found" not in h1.lower() and (tpl != "category" or page.locator(f".shop-hero--{slug}").count() == 1)
            tap_ok = tap_ok and ok
            tap_detail.append(f"{label}->{href}[{tpl},cards={cards}]")
        record("Home mobile: single tap on every category box navigates to valid products", tap_ok, "; ".join(tap_detail))
        check_clean(page, "Home mobile", errors)

        # ---------- 1b. Category showcase desktop layout, motion + every CTA destination ----------
        dctx = browser.new_context(viewport={"width": 1440, "height": 900})
        dpage = dctx.new_page()
        derrors = []
        attach_errors(dpage, derrors)
        dpage.goto(base + "/", wait_until="networkidle")
        wait_rendered(dpage)
        dpage.locator(".shop-cats").scroll_into_view_if_needed()
        dpage.wait_for_timeout(850)
        dgeo = dpage.evaluate("""() => {
            const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {y: b.y, bottom: b.bottom, h: b.height, w: b.width}; };
            const tabs = Array.from(document.querySelectorAll('.cat-showcase__tab')).map((t) => { const b = t.getBoundingClientRect(); return {y: b.y, bottom: b.bottom, h: b.height}; });
            const st = getComputedStyle(document.querySelector('.cat-showcase__tab'));
            return {section: r('.shop-cats'), feature: r('.cat-showcase__feature'), list: r('.cat-showcase__list'), stage: r('.cat-showcase__stage'), tabs, activeBg: st.backgroundColor, radius: st.borderRadius, anim: st.animationName, revealed: document.querySelector('.cat-showcase').classList.contains('is-revealed'), delays: Array.from(document.querySelectorAll('.cat-showcase__tab')).map((t) => getComputedStyle(t).animationDelay)};
        }""")
        rows_eq = max(t["h"] for t in dgeo["tabs"]) - min(t["h"] for t in dgeo["tabs"]) <= 1
        gaps = [dgeo["tabs"][i + 1]["y"] - dgeo["tabs"][i]["bottom"] for i in range(5)]
        record("Home desktop: six equal-height category rows fill left preview height", rows_eq and abs(dgeo["feature"]["h"] - dgeo["list"]["h"]) <= 1 and abs(dgeo["feature"]["bottom"] - dgeo["list"]["bottom"]) <= 1 and 95 <= min(t["h"] for t in dgeo["tabs"]) and max(t["h"] for t in dgeo["tabs"]) <= 110, str(dgeo["tabs"]))
        record("Home desktop: category box spacing 8-12px", all(8 <= g <= 12 for g in gaps), str(gaps))
        desktop_sizes = []
        for dw in (1024, 1440, 1920):
            dpage.set_viewport_size({"width": dw, "height": 900})
            dpage.wait_for_timeout(260)
            sz = dpage.evaluate("""() => { const tabs = Array.from(document.querySelectorAll('.cat-showcase__tab')).map(t => t.getBoundingClientRect().height); const f = document.querySelector('.cat-showcase__feature').getBoundingClientRect(); const l = document.querySelector('.cat-showcase__list').getBoundingClientRect(); return {w: window.innerWidth, min: Math.round(Math.min(...tabs)), max: Math.round(Math.max(...tabs)), rows: tabs.length, align: Math.abs(l.bottom - f.bottom) <= 1 && Math.abs(l.height - f.height) <= 1}; }""")
            desktop_sizes.append(sz)
        record("Home desktop: category boxes are 95-110px with responsive sizing (1024/1440/1920)", all(s["rows"] == 6 and 95 <= s["min"] and s["max"] <= 110 and s["align"] for s in desktop_sizes), str(desktop_sizes))
        dpage.set_viewport_size({"width": 1440, "height": 900})
        dpage.wait_for_timeout(200)
        dpage.locator(".shop-cats").scroll_into_view_if_needed()
        dpage.wait_for_timeout(200)
        record("Home desktop: category staggered reveal animation", dgeo["revealed"] and dgeo["anim"] == "catTabIn" and len(set(dgeo["delays"])) > 1, f"{dgeo['anim']} {dgeo['delays']}")
        record("Home desktop: active category background is Racing Red", dgeo["activeBg"] == "rgb(227, 34, 45)", dgeo["activeBg"])
        record("Home desktop: category box radius is 12px token", dgeo["radius"] == "12px", dgeo["radius"])
        footer_desktop = dpage.evaluate("Array.from(document.querySelectorAll('.footer-col')).every(c => c.classList.contains('is-open') && c.querySelector('.footer-col__toggle')?.getAttribute('aria-expanded') === 'true' && getComputedStyle(c.querySelector('ul')).visibility === 'visible')")
        record("Footer desktop: all link columns visible/open", footer_desktop, "footer columns not all open on desktop")
        # Hover arrow nudge
        dpage.locator(".cat-showcase__tab").nth(1).hover()
        dpage.wait_for_timeout(300)
        hover_tf = dpage.evaluate("getComputedStyle(document.querySelectorAll('.cat-showcase__tab')[1].querySelector('.cat-showcase__tab-arrow')).transform")
        record("Home desktop: hover moves arrow right", "matrix" in hover_tf and ", 4, 0)" in hover_tf, hover_tf)
        # Hover previews all six categories without navigating; content/image stay in sync and heights stay stable.
        dbase_heights = [round(x) for x in [dgeo["section"]["h"], dgeo["feature"]["h"], dgeo["list"]["h"]]]
        hover_ok = True
        hover_detail = []
        preview_images = set()
        dpage.mouse.move(5, 5)
        dpage.wait_for_timeout(350)
        for i, (label, path) in enumerate(CATEGORY_EXPECT):
            dpage.locator(".cat-showcase__tab").nth(i).hover()
            dpage.wait_for_timeout(430)
            cur = dpage.evaluate("""() => { const r=(s)=>{const e=document.querySelector(s); const b=e.getBoundingClientRect(); return Math.round(b.height)}; const tabs=[...document.querySelectorAll('.cat-showcase__tab')]; const a=document.querySelector('.cat-showcase__img.is-active'); const activeTab=document.querySelector('.cat-showcase__tab.is-active'); return {sectionH:r('.shop-cats'), featureH:r('.cat-showcase__feature'), listH:r('.cat-showcase__list'), href:document.querySelector('.cat-showcase__cta').getAttribute('href'), title:document.querySelector('.cat-showcase__title').textContent.trim(), bg:getComputedStyle(activeTab||tabs[0]).backgroundColor, activeIndex:tabs.indexOf(activeTab), img:a?.getAttribute('src')||'', imgOk:Boolean(a&&a.complete&&a.naturalWidth>0), imgOp:a?parseFloat(getComputedStyle(a).opacity):0, path:location.pathname}; }""")
            preview_images.add(cur["img"])
            ok = [cur["sectionH"], cur["featureH"], cur["listH"]] == dbase_heights and cur["href"] == path and cur["title"].lower() == label.lower() and cur["bg"] == "rgb(227, 34, 45)" and cur["activeIndex"] == i and cur["imgOk"] and cur["imgOp"] > 0.9 and cur["path"] == "/" and "/assets/images/products/" in cur["img"]
            hover_ok = hover_ok and ok
            hover_detail.append(f"{label}: href={cur['href']} bg={cur['bg']} img={cur['imgOk']}/{cur['imgOp']:.2f}")
        record("Home desktop: hover previews all six categories with synchronized image/content and stable dimensions", hover_ok, "; ".join(hover_detail))
        record("Home desktop: hover preview switches through all six real catalogue images", len(preview_images) == 6, str(preview_images))
        dpage.mouse.move(5, 5)
        dpage.wait_for_timeout(420)
        reset_state = dpage.evaluate("({title: document.querySelector('.cat-showcase__title').textContent.trim(), href: document.querySelector('.cat-showcase__cta').getAttribute('href')})")
        record("Home desktop: preview + Explore Category destination reset after pointer leaves showcase", reset_state["title"] == "FlashX" and reset_state["href"] == "/shop/flashx", str(reset_state))
        # Keyboard: focus previews without navigating; links remain Tab-reachable.
        dpage.locator(".cat-showcase__tab").nth(2).focus()
        dpage.wait_for_timeout(380)
        focus_state = dpage.evaluate("({title:document.querySelector('.cat-showcase__title').textContent.trim(), href:document.querySelector('.cat-showcase__cta').getAttribute('href'), path:location.pathname, focused:document.activeElement===document.querySelectorAll('.cat-showcase__tab')[2]})")
        record("Home desktop: keyboard focus previews category without navigating", focus_state["title"] == "The Switch" and focus_state["href"] == "/shop/the-switch" and focus_state["path"] == "/" and focus_state["focused"], str(focus_state))
        dpage.locator(".cat-showcase__tab").nth(0).focus()
        dpage.keyboard.press("Tab")
        dpage.wait_for_timeout(250)
        tab_focus = dpage.evaluate("document.activeElement === document.querySelectorAll('.cat-showcase__tab')[1]")
        record("Home desktop: all category links reachable by keyboard", tab_focus, "Tab did not move to next category link")
        # Explore Category CTA follows the previewed/displayed category.
        dpage.locator(".cat-showcase__tab").nth(1).hover()
        dpage.wait_for_timeout(380)
        dpage.locator(".cat-showcase__cta").click()
        dpage.wait_for_url(re.compile(r"/shop/dp-brake-pads$"))
        wait_rendered(dpage)
        record("Home desktop: Explore Category CTA follows previewed category", "dp brake pads" in dpage.locator("h1").first.inner_text().lower(), dpage.locator("h1").first.inner_text())
        # Whole-box click navigates directly for every category and renders intended products.
        nav_ok = True
        nav_detail = []
        for i, (label, path) in enumerate(CATEGORY_EXPECT):
            dpage.goto(base + "/", wait_until="networkidle")
            wait_rendered(dpage)
            dpage.locator(".shop-cats").scroll_into_view_if_needed()
            dpage.wait_for_timeout(650)
            dpage.locator(".cat-showcase__tab").nth(i).click()
            dpage.wait_for_url(re.compile(re.escape(path) + r"$"))
            wait_rendered(dpage)
            tpl = dpage.evaluate("document.querySelector('main').dataset.template")
            cards = dpage.locator(".product-card").count()
            h1 = dpage.locator("h1").first.inner_text().strip()
            slug = path.rstrip("/").split("/")[-1]
            ok = tpl in ("category", "merchandise") and cards >= 1 and "not found" not in h1.lower() and (tpl != "category" or dpage.locator(f".shop-hero--{slug}").count() == 1)
            if not ok:
                nav_ok = False
            nav_detail.append(f"{label}->{path}[{tpl},cards={cards}]")
        record("Home desktop: whole category boxes navigate directly to valid rendered products", nav_ok, "; ".join(nav_detail))
        # Explore All Products CTA
        dpage.goto(base + "/", wait_until="networkidle")
        wait_rendered(dpage)
        dpage.locator(".shop-cats__cta").click()
        dpage.wait_for_url(re.compile(r"/shop$"))
        wait_rendered(dpage)
        record("Home: Explore All Products CTA resolves to /shop", "shop all products" in dpage.locator("h1").first.inner_text().lower(), dpage.locator("h1").first.inner_text())
        check_clean(dpage, "Home desktop", derrors)
        dctx.close()
        # Footer mobile accordion transitions (390px context)
        page.goto(base + "/", wait_until="networkidle")
        wait_rendered(page)
        fbtn = page.locator(".footer-col__toggle").first
        fstate = page.evaluate("""() => { const col=document.querySelector('.footer-col'); const b=col.querySelector('.footer-col__toggle'); const u=col.querySelector('ul'); const s=getComputedStyle(u); return {expanded:b.getAttribute('aria-expanded'), vis:s.visibility, h:Math.round(u.getBoundingClientRect().height), trans:s.transitionProperty}; }""")
        fbtn.scroll_into_view_if_needed()
        fbtn.click()
        page.wait_for_timeout(360)
        fstate2 = page.evaluate("""() => { const col=document.querySelector('.footer-col'); const b=col.querySelector('.footer-col__toggle'); const u=col.querySelector('ul'); const s=getComputedStyle(u); return {expanded:b.getAttribute('aria-expanded'), vis:s.visibility, h:Math.round(u.getBoundingClientRect().height)}; }""")
        record("Footer mobile: columns are accordions with smooth max-height transition", fstate["expanded"] == "false" and fstate["vis"] == "hidden" and fstate["h"] == 0 and "max-height" in fstate["trans"] and fstate2["expanded"] == "true" and fstate2["vis"] == "visible" and fstate2["h"] > 0, str((fstate, fstate2)))
        fbtn.click()
        page.wait_for_timeout(360)
        fclosed = page.evaluate("Math.round(document.querySelector('.footer-col ul').getBoundingClientRect().height)")
        record("Footer mobile: accordion closes smoothly", fclosed == 0, str(fclosed))
        # Reduced motion: no armed/hidden state, no entrance/copy animation
        rctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        rpage = rctx.new_page()
        rerrors = []
        attach_errors(rpage, rerrors)
        rpage.goto(base + "/", wait_until="networkidle")
        wait_rendered(rpage)
        rpage.locator(".shop-cats").scroll_into_view_if_needed()
        rpage.wait_for_timeout(200)
        rpage.locator(".cat-showcase__tab").nth(3).hover()
        rpage.wait_for_timeout(160)
        rm = rpage.evaluate("""() => { const s = document.querySelector('.cat-showcase'); const tabs = Array.from(document.querySelectorAll('.cat-showcase__tab')); const active = document.querySelector('.cat-showcase__img.is-active'); return {armed: s.classList.contains('reveal-armed'), ops: tabs.map(n => parseFloat(getComputedStyle(n).opacity)), anims: tabs.map(n => getComputedStyle(n).animationName), copyAnim: getComputedStyle(document.querySelector('.cat-showcase__copy')).animationName, imgLoaded: Boolean(active && active.complete && active.naturalWidth > 0), title: document.querySelector('.cat-showcase__title').textContent, path: location.pathname}; }""")
        record("Home: category showcase respects prefers-reduced-motion", not rm["armed"] and all(o > 0.99 for o in rm["ops"]) and all(a == "none" for a in rm["anims"]) and rm["copyAnim"] == "none" and rm["imgLoaded"] and rm["title"].strip().lower() == "the harness" and rm["path"] == "/", str(rm))
        rpage.goto(base + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        wait_rendered(rpage)
        rpage.wait_for_timeout(120)
        rm_prod = rpage.evaluate("""() => { const b=document.querySelector('.product-banner'); const c=document.querySelector('.product-banner__copy > *'); const p=document.querySelector('.product-banner__product'); return {ban:getComputedStyle(b).animationName, copy:getComputedStyle(c).animationName, prod:getComputedStyle(p).animationName, op:parseFloat(getComputedStyle(b).opacity), visible:Boolean(b.getBoundingClientRect().height>0)}; }""")
        record("Reduced motion: product banner + cutout animations disabled and visible", rm_prod["ban"] == "none" and rm_prod["copy"] == "none" and rm_prod["prod"] == "none" and rm_prod["op"] > 0.99 and rm_prod["visible"], str(rm_prod))
        rpage.goto(base + "/shop", wait_until="networkidle")
        wait_rendered(rpage)
        rpage.wait_for_timeout(120)
        rm_card = rpage.evaluate("""() => { const c=document.querySelector('.product-card'); return {anim:c?getComputedStyle(c).animationName:'', op:c?parseFloat(getComputedStyle(c).opacity):0}; }""")
        record("Reduced motion: product cards have no entrance animation", rm_card["anim"] == "none" and rm_card["op"] > 0.99, str(rm_card))
        rpage.goto(base + "/faq", wait_until="networkidle")
        wait_rendered(rpage)
        rpage.locator(".accordion__trigger").first.click()
        rpage.wait_for_timeout(80)
        rm_faq = rpage.evaluate("getComputedStyle(document.querySelector('.accordion__panel')).transitionDuration")
        record("Reduced motion: accordion transition effectively disabled", "0.28" not in rm_faq, rm_faq)
        check_clean(rpage, "Home reduced motion", rerrors)
        rctx.close()

        # ---------- 2. Header + hero above the fold ----------
        page.goto(base + "/", wait_until="networkidle")
        wait_rendered(page)
        header_h = page.evaluate("document.querySelector('.site-header').getBoundingClientRect().height")
        record("Header: compact mobile height", header_h <= 60, f"{header_h}px")
        cta_bottom = page.evaluate("document.querySelector('.home-hero__shop').getBoundingClientRect().bottom")
        record("Hero: primary CTA above the fold", cta_bottom <= 844, f"bottom={cta_bottom}")
        hero_h = page.evaluate("document.querySelector('.home-hero--static').getBoundingClientRect().height")
        record("Hero: compact mobile height", hero_h <= 560, f"{hero_h}px")
        results["measurements"]["hero_height_390"] = round(hero_h)
        results["measurements"]["header_height_390"] = round(header_h)

        # Find-bike order on homepage
        home_pick = page.evaluate("""() => {
            const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {y: b.y, bottom: b.bottom, h: b.height}; };
            return {selects: r('.find-bike .bike-picker__selects'), figure: r('.find-bike .bike-picker__figure'), submit: r('.find-bike .bike-picker__submit')};
        }""")
        record("Home: bike finder order selects -> preview -> submit", home_pick["selects"]["bottom"] <= home_pick["figure"]["y"] + 2 and home_pick["figure"]["bottom"] <= home_pick["submit"]["y"] + 2, str(home_pick))
        record("Home: bike preview compact", home_pick["figure"]["h"] <= 200, str(home_pick["figure"]["h"]))

        # ---------- 3. Shop mobile flow ----------
        page.goto(base + "/shop", wait_until="networkidle")
        wait_rendered(page)
        record("Shop: quick search visible", page.locator(".shop-quick-search").is_visible(), "quick search hidden")
        before_text = page.locator(".shop-toolbar__count").inner_text()
        before_total = int(re.search(r"of (\d+)", before_text).group(1))
        page.locator(".shop-quick-search input").fill("brake")
        page.wait_for_timeout(400)
        after_text = page.locator(".shop-toolbar__count").inner_text()
        after_total = int(re.search(r"of (\d+)", after_text).group(1))
        after_count = page.locator(".product-card").count()
        record("Shop: search filters products", after_count >= 1 and after_total < before_total and "q=brake" in page.url, f"{before_text} -> {after_text}")
        page.locator(".shop-quick-search input").fill("")
        page.wait_for_timeout(400)
        cols = page.evaluate("getComputedStyle(document.querySelector('.shop-results .product-grid')).gridTemplateColumns.split(' ').length")
        record("Shop: two-column product grid at 390", cols == 2, str(cols))
        card_anim = page.evaluate("getComputedStyle(document.querySelector('.shop-results .product-card')).animationName")
        record("Shop: product cards have subtle reveal animation", card_anim == "rdFadeUp", card_anim)
        # Order: search -> controls -> grid
        shop_geo = page.evaluate("""() => { const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return {y: b.y, bottom: b.bottom}; }; return {search: r('.shop-quick-search'), controls: r('.shop-toolbar__controls'), grid: r('.shop-results .product-grid')}; }""")
        record("Shop: mobile flow order", shop_geo["search"]["y"] <= shop_geo["controls"]["y"] and shop_geo["controls"]["y"] <= shop_geo["grid"]["y"], str(shop_geo))
        # Filter bottom sheet
        page.locator(".shop-filters-toggle").click()
        page.wait_for_timeout(300)
        sheet = page.evaluate("""() => { const el = document.querySelector('.shop-sidebar'); const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return {open: el.classList.contains('is-open'), pos: s.position, bottom: Math.round(b.bottom), top: Math.round(b.top), vh: window.innerHeight, visible: s.visibility, radius: s.borderTopLeftRadius}; }""")
        record("Shop: filters open as bottom sheet", sheet["open"] and sheet["pos"] == "fixed" and abs(sheet["bottom"] - sheet["vh"]) <= 2 and sheet["top"] > sheet["vh"] * 0.1, str(sheet))
        record("Corners: filter panel uses 12px radius", sheet["radius"] == "12px", sheet["radius"])
        page.locator('.shop-sidebar input[name="inStock"]').check()
        page.wait_for_timeout(250)
        page.locator(".shop-filters__close").click()
        page.wait_for_timeout(250)
        record("Shop: filter applies and closes sheet", page.locator('.shop-sidebar').evaluate("el => !el.classList.contains('is-open')") and "inStock=1" in page.url, page.url)
        page.locator(".shop-filters__clear").click() if page.locator(".shop-filters__clear").is_visible() else page.evaluate("document.querySelector('.shop-filters__clear').click()")
        page.wait_for_timeout(250)
        # Empty state + pagination
        page.locator(".shop-quick-search input").fill("zzzzqqqq")
        page.wait_for_timeout(400)
        empty_state = page.locator(".shop-results .empty-state")
        record("Shop: empty state shown for no matches", empty_state.count() == 1 and "no products match" in empty_state.inner_text().lower(), "empty state missing")
        page.locator(".shop-quick-search input").fill("")
        page.wait_for_timeout(400)
        initial_cards = page.locator(".shop-results .product-card").count()
        more_btn = page.locator(".shop-more .btn")
        if more_btn.count():
            more_btn.click()
            page.wait_for_timeout(350)
        loaded_cards = page.locator(".shop-results .product-card").count()
        record("Shop: pagination Load More loads additional products", loaded_cards > initial_cards, f"{initial_cards} -> {loaded_cards}")
        # Category pill navigation
        page.locator(".cat-pills a", has_text="FlashX").first.click()
        page.wait_for_url(re.compile(r"/shop/flashx$"))
        wait_rendered(page)
        record("Shop: category navigation", "flashx" in page.locator("h1").first.inner_text().lower(), page.locator("h1").first.inner_text())
        check_clean(page, "Shop mobile", errors)

        # ---------- 4. Product detail mobile ----------
        page.goto(base + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        wait_rendered(page)
        g_h = page.evaluate("document.querySelector('.product-hero__stage').getBoundingClientRect().height")
        record("Product: compact mobile gallery", g_h <= 240, f"{g_h}px")
        m_seq = page.evaluate("""() => { const y=(s)=>{const e=document.querySelector(s); if(!e) return null; return Math.round(e.getBoundingClientRect().top+window.scrollY)}; const b=document.querySelector('.product-banner'); return {banner: b?Math.round(b.getBoundingClientRect().top+window.scrollY):null, bannerH: b?Math.round(b.getBoundingClientRect().height):null, gallery:y('.product-hero__gallery'), title:y('.product-hero__title'), price:y('.product-hero__pricing'), variants:y('.product-hero__variants'), compat:y('.product-hero__compat'), buy:y('.product-hero__buy'), overview:y('.product-hero__overview'), trust:y('.trust-list'), pin:y('.pin-check'), tabs:y('.product-tabs'), label: b?b.innerText:''}; }""")
        record("Product mobile: banner above gallery above title/purchase", m_seq["banner"] is not None and 160 <= m_seq["bannerH"] <= 210 and m_seq["banner"] < m_seq["gallery"] < m_seq["title"], str(m_seq))
        record("Product: mobile info order price -> variants -> compat -> buy -> overview -> delivery", m_seq["price"] < m_seq["variants"] <= m_seq["compat"] < m_seq["buy"] < m_seq["overview"] < m_seq["trust"] < m_seq["pin"] and m_seq["overview"] < m_seq["tabs"], str(m_seq))
        record("Product: mobile overview + key benefits shown before collapsible details", page.locator(".product-hero__overview").is_visible() and "Key Benefits" in page.locator(".product-hero__overview").inner_text() and page.locator(".product-tabs__list .tab[data-tab='overview']").count() == 0, "overview placement wrong")
        record("Product: category banner is labelled illustrative with genuine product", "illustrative context" in m_seq["label"].lower() and page.locator(".product-banner__product-img").count() == 1, m_seq["label"])
        banner_asset = page.evaluate("""() => { const b=document.querySelector('.product-banner__bg'); const p=document.querySelector('.product-banner__product-img'); return {bg:b?b.getAttribute('src'):'', current:b?b.currentSrc:'', srcset:b?b.getAttribute('srcset'):'', sizes:b?b.getAttribute('sizes'):'', bgOk:Boolean(b&&b.complete&&b.naturalWidth>0), prod:p?p.getAttribute('src'):'', prodOk:Boolean(p&&p.complete&&p.naturalWidth>0)}; }""")
        record("Product: banner supplied WebP + responsive srcset load (mobile 800w) + genuine product", banner_asset["bgOk"] and banner_asset["prodOk"] and "/assets/images/products/" in banner_asset["prod"] and "/assets/images/banners/" in banner_asset["bg"] and "-800.webp 800w" in banner_asset["srcset"] and "-1600.webp 1600w" in banner_asset["srcset"] and bool(banner_asset["sizes"]) and "-800.webp" in banner_asset["current"], str(banner_asset))
        record("Product: mobile accordion active", page.locator(".product-tabs.is-accordion").count() == 1 and page.locator(".product-tabs__list .product-tabs__panel.is-active").count() == 1, "accordion state wrong")
        # Open each accordion pane
        acc_ok = True
        acc_detail = []
        tab_labels = page.locator(".product-tabs__list .tab")
        for i in range(tab_labels.count()):
            t = page.locator(".product-tabs__list .tab").nth(i)
            label = t.inner_text().strip()
            t.click()
            page.wait_for_timeout(160)
            panel_ok = page.evaluate("""(id) => { const p = document.querySelector(`.product-tabs__list .product-tabs__panel[data-panel="${id}"]`); if (!p) return false; const s = getComputedStyle(p); return p.classList.contains('is-active') && s.display !== 'none'; }""", t.get_attribute("data-tab"))
            exp = t.get_attribute("aria-expanded") == "true" and t.get_attribute("aria-selected") == "true"
            acc_ok = acc_ok and panel_ok and exp
            acc_detail.append(f"{label}:{panel_ok}/{exp}")
        record("Product: all accordion sections open accessibly", acc_ok, "; ".join(acc_detail))
        page.locator(".product-hero__rating-link").click()
        page.wait_for_timeout(250)
        record("Product: rating link opens Reviews accordion", page.locator(".product-tabs__list .tab[data-tab='reviews']").get_attribute("aria-selected") == "true" and page.locator(".reviews").is_visible(), "reviews not opened")
        # Related horizontal carousel
        rail = page.evaluate("""() => { const g = document.querySelector('.product-related__grid'); const cards = Array.from(g.querySelectorAll('.product-card')); return {scroll: g.scrollWidth, client: g.clientWidth, count: cards.length, visible: cards.filter(c => getComputedStyle(c).display !== 'none').length, overflowX: getComputedStyle(g).overflowX}; }""")
        record("Product: related products horizontal carousel", rail["count"] >= 2 and rail["visible"] == rail["count"] and rail["scroll"] > rail["client"] and rail["overflowX"] == "auto", str(rail))
        # Sticky add-to-cart bar
        bar = page.evaluate("""() => { const el = document.querySelector('.product-mobile-bar'); const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return {display: s.display, pos: s.position, bottom: Math.round(b.bottom), vh: window.innerHeight, h: Math.round(b.height)}; }""")
        record("Product: sticky mobile add-to-cart bar", bar["display"] != "none" and bar["pos"] == "fixed" and abs(bar["bottom"] - bar["vh"]) <= 2, str(bar))
        price_hero = page.locator(".product-hero__price-value").first.inner_text().strip()
        price_bar = page.locator(".product-mobile-bar__price-value").first.inner_text().strip()
        record("Product: sticky bar price in sync", price_hero == price_bar, f"{price_hero} vs {price_bar}")
        page.locator(".variant-pill").nth(1).click()
        page.wait_for_timeout(120)
        record("Product: sticky bar price follows variant", page.locator(".product-mobile-bar__price-value").first.inner_text().strip() == page.locator(".product-hero__price-value").first.inner_text().strip(), "variant price mismatch")
        # Add to cart from sticky bar
        page.locator(".product-mobile-bar__add").click()
        page.wait_for_timeout(200)
        record("Product: sticky bar adds to cart", page.locator("[data-cart-count]").first.inner_text().strip() == "1", page.locator("[data-cart-count]").first.inner_text())
        check_clean(page, "Product mobile", errors)

        # Wishlist selection feedback + smooth removal
        page.goto(base + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        wait_rendered(page)
        page.wait_for_timeout(320)
        page.locator(".product-hero__wish").click()
        page.wait_for_timeout(220)
        record("Wishlist: selection feedback updates state/count", page.locator(".product-hero__wish").get_attribute("aria-pressed") == "true" and page.locator("[data-wishlist-count]").first.inner_text().strip() == "1", "wishlist add state wrong")
        page.goto(base + "/wishlist", wait_until="networkidle")
        wait_rendered(page)
        page.wait_for_timeout(360)
        wish_anim = page.evaluate("getComputedStyle(document.querySelector('.product-card')).animationName")
        record("Wishlist: saved product visible with reveal animation", page.locator(".product-card").count() == 1 and wish_anim == "rdFadeUp", f"cards={page.locator('.product-card').count()} anim={wish_anim}")
        page.locator(".wish-toggle").first.click()
        page.wait_for_timeout(60)
        removing_ok = page.locator(".product-card.is-removing").count() == 1
        page.wait_for_timeout(300)
        record("Wishlist: smooth card removal then empty state", removing_ok and page.locator(".product-card").count() == 0 and page.locator(".empty-state").count() == 1, "wishlist removal animation failed")

        # ---------- 4b. Product template desktop + banner mapping + corner tokens ----------
        pctx = browser.new_context(viewport={"width": 1440, "height": 900})
        ppage = pctx.new_page()
        perrors = []
        attach_errors(ppage, perrors)
        ppage.goto(base + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        wait_rendered(ppage)
        ppage.wait_for_timeout(400)
        pl = ppage.evaluate("""() => { const r=(s)=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),bottom:Math.round(b.bottom)}}; const rad=(s)=>{const e=document.querySelector(s); return e?getComputedStyle(e).borderRadius:null}; const ov=document.querySelector('.product-hero__overview'); const ban=document.querySelector('.product-banner'); const bprod=document.querySelector('.product-banner__product'); const bcopy=document.querySelector('.product-banner__copy > *'); const zoom=document.querySelector('.product-thumb img'); return {info:r('.product-hero__info'), gallery:r('.product-hero__gallery'), banner:r('.product-banner'), bannerSection:r('.product-banner-section'), hero:r('.product-hero'), overview:r('.product-hero__overview'), overviewInInfo:Boolean(ov && ov.closest('.product-hero__info')), buy:r('.product-hero__buy'), tabs:Array.from(document.querySelectorAll('.product-tabs__list [role="tab"]')).map(b=>b.textContent), radii:{card:rad('.product-card'), stage:rad('.product-hero__stage'), banner:rad('.product-banner'), tabs:rad('.product-tabs__card'), btn:rad('.product-hero__add'), input:rad('.pin-check__input')}, anim:{ban:ban?getComputedStyle(ban).animationName:'', copy:bcopy?getComputedStyle(bcopy).animationName:'', prod:bprod?getComputedStyle(bprod).animationName:'', thumbTrans:zoom?getComputedStyle(zoom).transitionProperty:''}, overflow:document.documentElement.scrollWidth-window.innerWidth}; }""")
        record("Product desktop: LEFT purchase info/overview, RIGHT gallery, top edges aligned", pl["info"] and pl["gallery"] and pl["info"]["x"] < pl["gallery"]["x"] and abs(pl["info"]["y"] - pl["gallery"]["y"]) <= 1 and pl["overviewInInfo"] and pl["overview"]["y"] > pl["buy"]["y"], str({k: pl[k] for k in ("info", "gallery", "overview", "buy")}))
        record("Product desktop: banner after breadcrumb before purchase, 240-320px tall, full container width", pl["banner"] and 240 <= pl["banner"]["h"] <= 320 and pl["bannerSection"]["bottom"] <= pl["hero"]["y"] + 1 and pl["banner"]["w"] >= 1100 and pl["banner"]["x"] > 0, str(pl["banner"]))
        record("Product desktop: tabs exclude Overview and keep details collapsible", "Overview" not in pl["tabs"] and "Specifications" in pl["tabs"] and "Reviews" in pl["tabs"], str(pl["tabs"]))
        record("Corners: cards/images/category/banner 12px, buttons/inputs 8px, large panels 16px", pl["radii"]["card"] == "12px" and pl["radii"]["stage"] == "12px" and pl["radii"]["banner"] == "12px" and pl["radii"]["tabs"] == "16px" and pl["radii"]["btn"] == "8px" and pl["radii"]["input"] == "8px", str(pl["radii"]))
        record("Product desktop: zero horizontal overflow", pl["overflow"] <= 0, str(pl["overflow"]))
        record("Product desktop: banner reveal + staggered copy/product animation", pl["anim"]["ban"] == "rdFadeUp" and pl["anim"]["copy"] == "rdBannerCopyIn" and pl["anim"]["prod"] == "rdBannerProductIn", str(pl["anim"]))
        check_clean(ppage, "Product desktop", perrors)
        # Correct banner mapping for one product from each of the six categories (genuine product + illustrative context).
        BANNER_CASES = [
            ("flashx-for-hero-xpulse-200", "flashx-hazard-light-showcase-1600.webp"),
            ("dp-brake-pads-for-bmw-r1250gs", "dp-brake-pads-showcase-1600.webp"),
            ("the-switch", "the-switch-handlebar-controls-1600.webp"),
            ("the-harness", "the-harness-wiring-banner-1600.webp"),
            ("manual-idle-control-valve-for-hero-xpulse-200-2v-xpulse-200-4v-honda-cbr-250", "idle-control-valve-engine-workshop-1600.webp"),
            ("race-dynamics-t-shirt-dark-grey", "merchandise-rider-workshop-1600.webp"),
        ]
        banner_ok = True
        banner_detail = []
        for slug, bgname in BANNER_CASES:
            ppage.goto(f"{base}/product/{slug}", wait_until="networkidle")
            wait_rendered(ppage)
            ppage.wait_for_timeout(260)
            bi = ppage.evaluate("""() => { const b=document.querySelector('.product-banner'); if(!b) return null; const img=b.querySelector('.product-banner__bg'); const prod=b.querySelector('.product-banner__product-img'); const h=b.getBoundingClientRect(); return {bg:img?img.getAttribute('src'):'', srcset:img?img.getAttribute('srcset'):'', bgOk:Boolean(img&&img.complete&&img.naturalWidth>0), prod:prod?prod.getAttribute('src'):'', prodOk:Boolean(prod&&prod.complete&&prod.naturalWidth>0), text:b.innerText, h:Math.round(h.height), cards:document.querySelectorAll('.product-card').length}; }""")
            ok = bool(bi) and bgname in bi["bg"] and "/assets/images/banners/" in bi["bg"] and "blurred" not in bi["bg"] and "backgrounds/" not in bi["bg"] and "-800.webp 800w" in bi["srcset"] and bi["bgOk"] and bi["prodOk"] and "/assets/images/products/" in bi["prod"] and "illustrative context" in bi["text"].lower() and 240 <= bi["h"] <= 320
            banner_ok = banner_ok and ok
            banner_detail.append(f"{slug}:{bi['bg'] if bi else None}")
        record("Banners: all six category product pages use the correct context asset + genuine product", banner_ok, "; ".join(banner_detail))
        # Content audit: conflicting Organic/Sintered brake-pad titles resolved from verified description data.
        content_audit = ppage.evaluate("""async () => { const d = await import('/src/data/index.js'); const ps = d.listProducts(); const organic = ps.filter(p => /organic/i.test(p.title || '') || /organic/i.test(p.description || '')); return {count: organic.length, titles: organic.map(p => p.title), conflicts: organic.filter(p => /sintered/i.test(p.title || '') && /organic/i.test(p.title || '')).map(p => p.title)}; }""")
        record("Content: Organic DP brake-pad titles no longer claim Sintered", content_audit["count"] >= 5 and len(content_audit["conflicts"]) == 0 and all("DP Organic Brake Pads" in t for t in content_audit["titles"]), str(content_audit))
        pctx.close()

        # ---------- 4c. Quantity + Buy Now + stock states (isolated context) ----------
        buy_ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        bpay = buy_ctx.new_page()
        berr = []
        attach_errors(bpay, berr)
        bpay.goto(base + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        wait_rendered(bpay)
        bpay.wait_for_timeout(320)
        bpay.locator('.product-hero__qty button[aria-label="Increase quantity"]').click()
        bpay.wait_for_timeout(120)
        qty_val = bpay.locator(".product-hero__qty .qty__value").inner_text().strip()
        bpay.locator(".variant-pill").nth(1).click()
        bpay.wait_for_timeout(100)
        selected_price = bpay.locator(".product-hero__price-value").inner_text().strip()
        bpay.locator(".product-hero__buy button", has_text="Buy Now").click()
        bpay.wait_for_url(re.compile(r"/checkout$"))
        wait_rendered(bpay)
        bpay.wait_for_timeout(200)
        buy_info = bpay.evaluate("""() => ({qty: document.querySelector('.summary-card__item-qty')?.innerText || '', price: document.querySelector('.summary-card__item-price')?.innerText || '', variant: document.querySelector('.summary-card__item-variant')?.innerText || '', items: document.querySelectorAll('.summary-card__item').length})""")
        record("Product: quantity stepper + variant price + Buy Now reaches checkout with selected variant/qty", qty_val == "2" and buy_info["items"] == 1 and buy_info["qty"].strip() == "Qty 2" and bool(buy_info["variant"].strip()) and bool(buy_info["price"].strip()), f"qty={qty_val} price={selected_price} info={buy_info}")
        stock_slug = bpay.evaluate("""async () => { const d = await import('/src/data/index.js'); const p = d.listProducts().find(p => (p.variants || []).some(v => v.available === false)); return p ? p.slug : ''; }""")
        if stock_slug:
            bpay.goto(f"{base}/product/{stock_slug}", wait_until="networkidle")
            wait_rendered(bpay)
            bpay.wait_for_timeout(260)
            disabled_pills = bpay.locator(".variant-pill:disabled").count()
            stock_chip = bpay.locator(".product-hero__stock").inner_text().strip()
            record("Product: out-of-stock variants are disabled and availability shown", disabled_pills >= 1 and stock_chip in ("In Stock", "Out of Stock"), f"slug={stock_slug} disabled={disabled_pills} stock={stock_chip}")
        check_clean(bpay, "Buy Now/stock", berr)
        buy_ctx.close()

        # ---------- 5. Find My Bike mobile ----------
        page.goto(base + "/find-my-bike", wait_until="networkidle")
        wait_rendered(page)
        fmb_geo = page.evaluate("""() => { const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return {y: b.y, bottom: b.bottom, h: b.height}; }; return {selects: r('#bike-picker .bike-picker__selects'), figure: r('#bike-picker .bike-picker__figure'), submit: r('#bike-picker .bike-picker__submit'), controlH: r('#bike-picker .bike-combo__control').h, yearH: r('#bike-picker #bike-year').h}; }""")
        record("Find My Bike: order selects -> compact preview -> CTA", fmb_geo["selects"]["bottom"] <= fmb_geo["figure"]["y"] + 2 and fmb_geo["figure"]["bottom"] <= fmb_geo["submit"]["y"] + 2, str(fmb_geo))
        record("Find My Bike: compact preview height", fmb_geo["figure"]["h"] <= 200, str(fmb_geo["figure"]["h"]))
        record("Find My Bike: touch-friendly controls", fmb_geo["controlH"] >= 44 and fmb_geo["yearH"] >= 44, f"{fmb_geo['controlH']} / {fmb_geo['yearH']}")
        # All 18 brands: brand -> models -> year control -> accurate preview; dependent selections reset.
        page.locator("#bike-picker .make-chip--all").click()
        brand_count = page.locator("#brand-panel .brand-tile").count()
        brand_ok = brand_count == 18
        brand_detail = []
        for bi in range(brand_count):
            if not page.locator("#brand-panel").is_visible():
                page.locator("#bike-picker .make-chip--all").click()
                page.wait_for_timeout(80)
            tile = page.locator("#brand-panel .brand-tile").nth(bi)
            make_name = tile.locator(".brand-tile__name").inner_text().strip()
            tile.click()
            page.wait_for_timeout(180)
            model_input = page.locator("#bike-picker #bike-model")
            year_el = page.locator("#bike-picker #bike-year")
            make_ok = (not model_input.is_disabled()) and model_input.input_value() == "" and year_el.is_disabled() and year_el.input_value() == "any"
            model_input.focus()
            page.wait_for_timeout(140)
            opts = page.locator("#bike-picker .bike-combo__option")
            n_opts = opts.count()
            ok = make_ok and n_opts >= 1
            model_name = ""
            if n_opts:
                model_name = opts.first.locator(".bike-combo__option-name").inner_text().strip()
                opts.first.click()
                page.wait_for_timeout(200)
                year_val = year_el.input_value()
                year_disabled = year_el.is_disabled()
                if not year_disabled and year_el.locator("option").count() > 1:
                    year_el.select_option(index=1)
                    page.wait_for_timeout(100)
                fig = page.evaluate("(() => { const f=document.querySelector('#bike-picker .bike-picker__figure'); const img=document.querySelector('#bike-picker .bike-picker__img.is-active'); const lbl=document.querySelector('#bike-picker .bike-picker__label'); return {cls:f.className, src:img?.getAttribute('src')||'', loaded:Boolean(img&&img.complete&&img.naturalWidth>0), label:lbl?.textContent||''}; })()")
                img_ok = fig["loaded"] and fig["label"].strip() != "" and (("placeholder-model" in fig["src"] and "is-placeholder" in fig["cls"]) or ("placeholder-model" not in fig["src"] and "has-bike" in fig["cls"]))
                ok = ok and year_val == "any" and img_ok
            brand_ok = brand_ok and ok
            brand_detail.append(f"{make_name}:{model_name}:{'ok' if ok else 'bad'}")
        record("Find My Bike: all 18 brands list matching models, year/preview states and reset dependent selections", brand_ok, "; ".join(brand_detail))
        page.locator("#bike-picker").get_by_role("button", name="BMW", exact=True).click()
        page.locator("#bike-picker #bike-model").fill("R 1250 GS")
        page.locator("#bike-picker .bike-combo__option", has_text="R 1250 GS").first.click()
        page.wait_for_timeout(450)
        # BMW representative is G 310 GS, so R 1250 GS must show the neutral placeholder.
        preview = page.evaluate("(() => { const img = document.querySelector('#bike-picker .bike-picker__img.is-active'); const fig = document.querySelector('#bike-picker .bike-picker__figure'); return {src: img?.getAttribute('src') || '', loaded: Boolean(img && img.complete && img.naturalWidth > 0), cls: fig.className, label: document.querySelector('#bike-picker .bike-picker__label')?.textContent || '', rep: document.querySelector('#bike-picker .bike-picker__rep')?.textContent || ''}; })()")
        record("Find My Bike: non-exact model uses neutral placeholder", preview["loaded"] and "placeholder-model" in preview["src"] and "R 1250 GS" in preview["label"] and "Exact model image not available" in preview["rep"], str(preview))
        page.locator("#bike-picker .bike-picker__submit").click()
        page.wait_for_url(re.compile(r"/find-my-bike\?make=bmw"))
        wait_rendered(page)
        record("Find My Bike: results after submit", page.locator(".fmb-grid .product-card").count() >= 1 and "compatible" in page.locator(".fmb-count").first.inner_text().lower(), page.locator(".fmb-count").first.inner_text())
        banner_text = page.locator(".fmb-banner").inner_text().lower()
        record("Find My Bike: no duplicate compatibility message", banner_text.count("model-year compatibility not verified") <= 1, page.locator(".fmb-banner").inner_text())
        # Exact representative model: Royal Enfield Continental GT 650.
        page.locator("#bike-picker .make-chip--all").click()
        page.locator("#brand-panel .brand-tile", has_text="Royal Enfield").first.click()
        page.locator("#bike-picker #bike-model").fill("Continental GT 650")
        page.locator("#bike-picker .bike-combo__option", has_text="Continental GT 650").first.click()
        page.wait_for_timeout(450)
        exact = page.evaluate("(() => { const img = document.querySelector('#bike-picker .bike-picker__img.is-active'); const fig = document.querySelector('#bike-picker .bike-picker__figure'); return {src: img?.getAttribute('src') || '', loaded: Boolean(img && img.complete && img.naturalWidth > 0), cls: fig.className, label: document.querySelector('#bike-picker .bike-picker__label')?.textContent || ''}; })()")
        record("Find My Bike: exact model preview + caption", exact["loaded"] and "placeholder" not in exact["src"] and "CONTINENTAL GT 650" in exact["label"].upper() and "has-bike" in exact["cls"], str(exact))
        # And a non-exact RE model stays on the placeholder.
        page.locator("#bike-picker #bike-model").fill("Classic 350")
        page.locator("#bike-picker .bike-combo__option", has_text="Classic 350").first.click()
        page.wait_for_timeout(450)
        ph = page.evaluate("(() => { const img = document.querySelector('#bike-picker .bike-picker__img.is-active'); return {src: img?.getAttribute('src') || '', rep: document.querySelector('#bike-picker .bike-picker__rep')?.textContent || ''}; })()")
        record("Find My Bike: Classic 350 uses neutral placeholder", "placeholder-model" in ph["src"], str(ph))
        # Garage persistence: selected bike carries into Shop, product detail and Configurator.
        page.goto(base + "/shop", wait_until="networkidle")
        wait_rendered(page)
        shop_garage = (page.locator(".shop-garage__apply").first.text_content() or "").strip() if page.locator(".shop-garage__apply").count() else ""
        page.goto(base + "/product/dp-brake-pads-for-bmw-r1250gs", wait_until="networkidle")
        wait_rendered(page)
        fit_ok = page.locator('.product-fit[data-garage-status="compatible"]').count() >= 1
        page.goto(base + "/configure", wait_until="networkidle")
        wait_rendered(page)
        page.wait_for_timeout(250)
        cfg_text = page.locator(".config-left").inner_text()
        cfg_ok = "R 1250 GS" in cfg_text or page.locator('.config-tile[data-status="compatible"]').count() >= 1
        record("Garage: selected bike persists across Shop, product detail and Configurator", "BMW" in shop_garage and fit_ok and cfg_ok, f"shop={shop_garage!r} fit={fit_ok} config={cfg_ok}")
        # BMW F 900 XR verified-year consistency across picker, results, product and Shop filters.
        page.goto(base + "/find-my-bike", wait_until="networkidle")
        wait_rendered(page)
        page.locator("#bike-picker").get_by_role("button", name="BMW", exact=True).click()
        page.locator("#bike-picker #bike-model").fill("F 900 XR")
        page.locator("#bike-picker .bike-combo__option", has_text="F 900 XR").first.click()
        page.wait_for_timeout(320)
        f900 = page.evaluate("""() => { const sel=document.querySelector('#bike-picker #bike-year'); return {values:[...sel.options].map(o=>o.value), labels:[...sel.options].map(o=>o.textContent), disabled:sel.disabled, hint:document.querySelector('#bike-picker .bike-picker__model-hint').textContent, yearHint:document.querySelector('#bike-picker .bike-picker__year-hint').textContent}; }""")
        record("F 900 XR: verified year range consistent in picker (2020-2023 only)", not f900["disabled"] and f900["values"] == ["any", "2020-2023"] and "1 verified year range" in f900["hint"], str(f900))
        page.locator("#bike-picker #bike-year").select_option("2020-2023")
        page.wait_for_timeout(180)
        page.locator("#bike-picker .bike-picker__submit").click()
        page.wait_for_url(re.compile(r"/find-my-bike\?make=bmw&model=F\+900\+XR&year=2020-2023"))
        wait_rendered(page)
        page.wait_for_timeout(220)
        f900_res = page.evaluate("""() => ({banner: document.querySelector('.fmb-banner').innerText, count: document.querySelector('.fmb-count').innerText, cards: document.querySelectorAll('.fmb-grid .product-card').length})""")
        record("F 900 XR: results banner/count consistent with verified year", bool(re.search(r"2020\s*[–-]\s*2023", f900_res["banner"])) and f900_res["banner"].lower().count("verified catalogue years") == 0 and "2 model-specific" in f900_res["banner"] and "2 universal fits" in f900_res["banner"] and f900_res["cards"] == 4 and "4 products compatible" in f900_res["count"].lower(), str(f900_res))
        page.goto(base + "/product/dp-brake-pads-for-bmw-f900xr2023", wait_until="networkidle")
        wait_rendered(page)
        f900_prod = page.evaluate("""() => ({title: document.querySelector('h1')?.innerText || '', compat: document.querySelector('.product-hero__compat')?.innerText || '', fitText: document.querySelector('.product-fit')?.innerText || ''})""")
        record("F 900 XR: product title/fitment year text consistent", "F 900 XR" in f900_prod["title"] and bool(re.search(r"2020\s*[–-]\s*2023", f900_prod["title"])) and bool(re.search(r"2020\s*[–-]\s*2023", f900_prod["compat"])), str(f900_prod))
        page.goto(base + "/shop?make=bmw&model=F%20900%20XR&year=2020-2023", wait_until="networkidle")
        wait_rendered(page)
        f900_shop = page.evaluate("""() => ({yearOpts: [...document.querySelector('#flt-year').options].map(o=>o.value), yearVal: document.querySelector('#flt-year').value, count: document.querySelector('.shop-toolbar__count')?.innerText || '', cards: document.querySelectorAll('.product-card').length})""")
        record("F 900 XR: shop filter year matches verified range and returns products", f900_shop["yearOpts"] == ["any", "2020-2023"] and f900_shop["yearVal"] == "2020-2023" and f900_shop["cards"] >= 1 and "Showing" in f900_shop["count"], str(f900_shop))
        check_clean(page, "Find My Bike mobile", errors)

        # ---------- 6. Configure mobile ----------
        page.goto(base + "/configure", wait_until="networkidle")
        wait_rendered(page)
        config_bar = page.evaluate("""() => { const el = document.querySelector('.config-mobile-bar'); const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return {display: s.display, pos: s.position, bottom: Math.round(b.bottom), vh: window.innerHeight}; }""")
        record("Configure: sticky mobile build summary", config_bar["display"] != "none" and config_bar["pos"] == "fixed" and abs(config_bar["bottom"] - config_bar["vh"]) <= 2, str(config_bar))
        page.locator(".config-left").get_by_role("button", name="BMW", exact=True).click()
        page.locator(".config-left #bike-model").fill("R 1250 GS")
        page.locator(".config-left .bike-combo__option", has_text="R 1250 GS").first.click()
        page.wait_for_timeout(250)
        compat = page.locator('.config-tile[data-status="compatible"]')
        record("Configure: compatible accessories shown", compat.count() >= 1, str(compat.count()))
        record("Configure: incompatible selections disabled", page.locator('.config-tile[data-status="incompatible"] .config-tile__toggle:disabled').count() >= 1 or page.locator('.config-tile.is-disabled .config-tile__toggle:disabled').count() >= 1, "no disabled incompatible tile found")
        compat.first.locator(".config-tile__toggle").click()
        page.wait_for_timeout(200)
        summary_total = page.locator(".build-summary__total-value").inner_text().strip()
        bar_total = page.locator(".config-mobile-bar__total-value").inner_text().strip()
        record("Configure: sticky total matches live total", summary_total == bar_total and bar_total != "₹0", f"{summary_total} vs {bar_total}")
        record("Configure: sticky add button enabled", not page.locator(".config-mobile-bar__add").is_disabled(), "bar add disabled")
        page.locator(".config-mobile-bar__add").click()
        page.wait_for_url(re.compile(r"/cart$"))
        wait_rendered(page)
        record("Configure: sticky add adds build to cart", page.locator(".cart-row").count() >= 1, str(page.locator(".cart-row").count()))
        check_clean(page, "Configure mobile", errors)

        # ---------- 7. Cart + Checkout mobile ----------
        cart_bar = page.evaluate("""() => { const el = document.querySelector('.cart-mobile-bar'); const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return {exists: Boolean(el), hidden: el?.hidden, display: s.display, pos: s.position, bottom: Math.round(b.bottom), vh: window.innerHeight}; }""")
        record("Cart: sticky mobile checkout bar", cart_bar["exists"] and not cart_bar["hidden"] and cart_bar["display"] != "none" and cart_bar["pos"] == "fixed" and abs(cart_bar["bottom"] - cart_bar["vh"]) <= 2, str(cart_bar))
        row_h = page.evaluate("document.querySelector('.cart-row').getBoundingClientRect().height")
        record("Cart: compact product row", row_h <= 130, f"{row_h}px")
        record("Cart: bar total matches summary", page.locator(".cart-mobile-bar__total strong").inner_text().strip() == page.locator(".summary-card__total dd").first.inner_text().strip(), "cart totals differ")
        cart_radii = page.evaluate("""() => ({summary: getComputedStyle(document.querySelector('.summary-card')).borderRadius, row: getComputedStyle(document.querySelector('.cart-row')).borderRadius, coupon: getComputedStyle(document.querySelector('.coupon__input')).borderRadius, btn: getComputedStyle(document.querySelector('.summary-card .btn')).borderRadius})""")
        record("Corners: cart summary 16px, cart row 12px, coupon/button 8px", cart_radii["summary"] == "16px" and cart_radii["row"] == "12px" and cart_radii["coupon"] == "8px" and cart_radii["btn"] == "8px", str(cart_radii))
        page.locator(".cart-mobile-bar__cta").click()
        page.wait_for_url(re.compile(r"/checkout$"))
        wait_rendered(page)
        checkout_bar = page.evaluate("""() => { const el = document.querySelector('.checkout-mobile-bar'); const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return {display: s.display, pos: s.position, bottom: Math.round(b.bottom), vh: window.innerHeight}; }""")
        record("Checkout: sticky mobile place-order bar", checkout_bar["display"] != "none" and checkout_bar["pos"] == "fixed" and abs(checkout_bar["bottom"] - checkout_bar["vh"]) <= 2, str(checkout_bar))
        layout = page.evaluate("""() => { const f = document.querySelector('.checkout-layout .checkout-form').getBoundingClientRect(); const s = document.querySelector('.checkout-layout .checkout-summary').getBoundingClientRect(); return {formX: Math.round(f.x), formBottom: Math.round(f.bottom), summaryX: Math.round(s.x), summaryY: Math.round(s.y), vw: window.innerWidth}; }""")
        record("Checkout: single-column mobile layout", layout["summaryY"] >= layout["formBottom"] - 2 and abs(layout["formX"] - layout["summaryX"]) <= 2, str(layout))
        record("Checkout: desktop-style bottom buttons hidden on mobile", not page.locator(".checkout-form__actions").is_visible(), "checkout form actions still visible")
        page.locator(".checkout-mobile-bar__cta").click()
        page.wait_for_timeout(250)
        record("Checkout: sticky bar triggers validation", page.locator(".checkout-form .field__error:not([hidden])").count() >= 3 and "/order-confirmation" not in page.url, str(page.locator(".checkout-form .field__error:not([hidden])").count()))
        page.fill('.checkout-form input[name="name"]', "Demo Rider")
        page.fill('.checkout-form input[name="email"]', "rider@example.com")
        page.fill('.checkout-form input[name="phone"]', "9876543210")
        page.fill('.checkout-form input[name="address"]', "12 MG Road, Indiranagar")
        page.fill('.checkout-form input[name="city"]', "Bengaluru")
        page.fill('.checkout-form input[name="state"]', "Karnataka")
        page.fill('.checkout-form input[name="pincode"]', "560038")
        page.locator(".checkout-mobile-bar__cta").click()
        page.wait_for_url(re.compile(r"/order-confirmation\?id="))
        record("Checkout: sticky bar places demo order", "Thank you," in page.locator("h1").first.inner_text(), page.locator("h1").first.inner_text())
        check_clean(page, "Cart/Checkout mobile", errors)

        # ---------- 7b. FAQ accordion + form feedback animations ----------
        page.goto(base + "/faq", wait_until="networkidle")
        wait_rendered(page)
        tr = page.locator(".accordion__trigger").first
        tr.scroll_into_view_if_needed()
        tr.click()
        page.wait_for_timeout(360)
        faq_state = page.evaluate("""() => { const item=document.querySelector('.accordion__item'); const p=item.querySelector('.accordion__panel'); const s=getComputedStyle(p); return {open:item.classList.contains('is-open'), h:Math.round(p.getBoundingClientRect().height), trans:s.transitionProperty, exp:item.querySelector('.accordion__trigger').getAttribute('aria-expanded')}; }""")
        record("FAQ: accordion expands smoothly with height transition", faq_state["open"] and faq_state["h"] > 0 and "grid-template-rows" in faq_state["trans"] and faq_state["exp"] == "true", str(faq_state))
        page.goto(base + "/contact", wait_until="networkidle")
        wait_rendered(page)
        page.locator("form.contact-form button[type='submit']").click()
        page.wait_for_timeout(120)
        err_anim = page.evaluate("""() => { const e=document.querySelector('.field__error:not([hidden])'); return e ? getComputedStyle(e).animationName : null; }""")
        record("Contact: validation errors animate accessibly", err_anim == "rdFadeUp", str(err_anim))
        check_clean(page, "FAQ/Contact animations", errors)

        # ---------- 7c. Navigation scroll reset + Back restore (instant, no smooth-scroll delay) ----------
        page.goto(base + "/", wait_until="networkidle")
        wait_rendered(page)
        page.evaluate("window.scrollTo({ top: 1200, left: 0, behavior: 'instant' })")
        page.wait_for_timeout(60)
        before_y = page.evaluate("Math.round(window.scrollY)")
        page.evaluate("document.querySelector('.cat-showcase__tab[data-slug=\"flashx\"]').click()")
        page.wait_for_url(re.compile(r"/shop/flashx$"))
        wait_rendered(page)
        after_y = page.evaluate("Math.round(window.scrollY)")
        record("Navigation: new route opens at top immediately (no smooth-scroll delay)", before_y >= 1100 and after_y == 0, f"{before_y} -> {after_y}")
        page.go_back()
        wait_rendered(page)
        page.wait_for_timeout(180)
        restored_y = page.evaluate("Math.round(window.scrollY)")
        record("Navigation: browser Back restores prior scroll position immediately", abs(restored_y - before_y) <= 2, f"{before_y} -> back {restored_y}")

        # ---------- 8. Responsive widths 320-430 ----------
        width_failures = []
        for w in WIDTHS:
            wctx = browser.new_context(viewport={"width": w, "height": 800}, is_mobile=True, has_touch=True)
            wpage = wctx.new_page()
            werrors = []
            attach_errors(wpage, werrors)
            for route in RESPONSIVE_ROUTES:
                wpage.goto(base + route, wait_until="domcontentloaded")
                try:
                    wpage.wait_for_function("""() => { const m = document.querySelector('main'); return m && m.children.length > 0 && !document.querySelector('.page-placeholder'); }""", timeout=15000)
                except Exception:
                    width_failures.append(f"{w} {route}: render timeout")
                    continue
                wpage.wait_for_timeout(180)
                overflow = wpage.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                if overflow > 0:
                    width_failures.append(f"{w} {route}: overflowX={overflow}")
                clipped = wpage.evaluate("""() => {
                    const bad = [];
                    for (const el of document.querySelectorAll('a, button, h1, h2, h3, p')) {
                        const s = getComputedStyle(el);
                        if (s.display === 'none' || s.visibility === 'hidden' || el.closest('[hidden]')) continue;
                        const b = el.getBoundingClientRect();
                        if (b.width === 0 || b.height === 0) continue;
                        if (b.right > window.innerWidth + 1.5 && s.position !== 'fixed') {
                            // ignore horizontally scrolled rails
                            let p = el.parentElement, inRail = false;
                            while (p) { const ps = getComputedStyle(p); if (ps.overflowX === 'auto' || ps.overflowX === 'scroll' || ps.overflowX === 'hidden') { inRail = true; break; } p = p.parentElement; }
                            if (!inRail) bad.push(el.tagName + '.' + (el.className || '').toString().slice(0, 30));
                        }
                    }
                    return bad.slice(0, 5);
                }""")
                if clipped:
                    width_failures.append(f"{w} {route}: clipped {clipped}")
            bad_err = [e for e in werrors if "favicon" not in e.lower()]
            if bad_err:
                width_failures.append(f"{w}: console/network {bad_err[:2]}")
            wctx.close()
        record("Responsive: 320-430px zero overflow/clipping/errors", not width_failures, "; ".join(width_failures[:8]))
        results["measurements"]["responsive_widths"] = WIDTHS

        browser.close()

    # ---------- 9. Measure reductions vs recorded before report ----------
    before_path = OUT / "before" / "report.json"
    after_path = OUT / "after" / "report.json"
    reduction = {}
    if before_path.exists() and after_path.exists():
        before = json.loads(before_path.read_text(encoding="utf-8"))
        after = json.loads(after_path.read_text(encoding="utf-8"))
        for route in before:
            if route.startswith("_"):
                continue
            b = before[route]["docHeight"]
            a = after.get(route, {}).get("docHeight")
            if a:
                reduction[route] = {"before": b, "after": a, "reduced_pct": round((b - a) / b * 100, 1)}
        results["measurements"]["scroll_reduction"] = reduction
        if "/" in reduction:
            record("Homepage mobile scroll reduction measured", reduction["/"]["after"] < reduction["/"]["before"], str(reduction["/"]))

    results["total"] = len(results["checks"])
    results["passed"] = sum(1 for c in results["checks"] if c["ok"])
    report_path = OUT / "refine_qa_report.json"
    report_path.write_text(json.dumps(results, indent=2), encoding="utf-8")
    for c in results["checks"]:
        print(("PASS " if c["ok"] else "FAIL ") + c["name"] + ("" if c["ok"] else f" -> {c['detail']}"))
    print(f"\n{results['passed']}/{results['total']} checks passed. Report: {report_path}")
    return 0 if not results["errors"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
