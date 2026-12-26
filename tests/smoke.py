"""Playwright smoke + customer-journey test for the RD Essentials approval prototype.

Uses the locally installed Python Playwright package (no project dependencies added).
Starts `npm run preview` automatically unless --base-url is given. Checks every route
for HTTP 200, expected heading, zero console/page errors, failed requests, broken
images and "[object" artifacts; saves full-page screenshots; then drives the customer
journey (search -> shop filters -> product -> wishlist -> cart -> checkout ->
confirmation -> account -> find-my-bike -> configurator -> FAQ/contact/warranty) and
checks 390px mobile overflow + drawer navigation.

Usage:
    npm run build
    python tests/smoke.py
    python tests/smoke.py --base-url http://localhost:4173 --headed
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "output"

# (path, expected text, check-h1?)
ROUTES = [
    ("/", "Performance Meets", True),
    ("/shop", "Shop All Products", True),
    ("/shop/flashx", "FlashX", True),
    ("/product/unknown-prototype-slug", "Product not found", True),
    ("/product/flashx-for-hero-xpulse-200", "FlashX for Hero Xpulse 200", True),
    ("/find-my-bike", "Choose Your Bike.", True),
    ("/configure", "Configure Your Ride.", True),
    ("/merchandise", "Ride in Your Style.", True),
    ("/search", "Search Products.", True),
    ("/wishlist", "My Wishlist.", True),
    ("/cart", "Shopping Cart.", True),
    ("/checkout", "Checkout Details.", True),
    ("/order-confirmation", "No order to show", False),
    ("/login", "Welcome Back.", True),
    ("/register", "Join the Ride.", True),
    ("/reset-password", "Reset Your Password.", True),
    ("/account", "Account", True),
    ("/account/orders", "Account", True),
    ("/support", "Support Centre.", True),
    ("/contact", "Contact Us.", True),
    ("/faq", "Frequently Asked", True),
    ("/installation", "Doorstep Installation.", True),
    ("/warranty", "Warranty Registration.", True),
    ("/policies/shipping", "Shipping", True),
    ("/policies/returns", "Returns & Refunds", True),
    ("/policies/privacy", "Privacy Policy", True),
    ("/policies/terms", "Terms & Conditions", True),
    ("/blog", "RD Essentials Blogs.", True),
    ("/blog/powertronic-maps-features-benefits-and-use-cases", "PowerTRONIC Maps", True),
    ("/about", "Built for the Ride.", True),
    ("/this-route-does-not-exist", "page not found", True),
]

MOBILE_ROUTES = [
    "/",
    "/shop",
    "/product/flashx-for-hero-xpulse-200",
    "/find-my-bike",
    "/configure",
    "/merchandise",
    "/search",
    "/wishlist",
    "/cart",
    "/checkout",
    "/faq",
    "/contact",
    "/support",
    "/installation",
    "/blog",
    "/warranty",
    "/policies/shipping",
    "/about",
    "/account",
    "/login",
    "/order-confirmation",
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


def start_preview(port: int) -> subprocess.Popen:
    npm = shutil.which("npm") or shutil.which("npm.cmd")
    if not npm:
        raise RuntimeError("npm not found on PATH")
    cmd = [npm, "run", "preview", "--", "--port", str(port), "--strictPort"]
    kwargs = {"cwd": str(ROOT), "stdout": subprocess.DEVNULL, "stderr": subprocess.STDOUT}
    if os.name == "nt":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    return subprocess.Popen(cmd, shell=(os.name == "nt"), **kwargs)


def stop_process(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)], capture_output=True, check=False)
    else:
        proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()


def run(base_url: str, headed: bool) -> int:
    failures: list[str] = []
    OUT.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as play:
        browser = play.chromium.launch(headless=not headed)
        # Reduced motion keeps GSAP reveal elements visible immediately so assertions and
        # screenshots are deterministic; the GSAP layer is progressive enhancement.
        context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        page = context.new_page()
        page.set_default_timeout(10000)

        console_errors: list[str] = []
        page_errors: list[str] = []
        failed_requests: list[str] = []

        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        def on_requestfailed(r):
            if r.failure and "ERR_ABORTED" in r.failure:
                return
            failed_requests.append(f"{r.method} {r.url} {r.failure}")

        page.on("requestfailed", on_requestfailed)
        page.on(
            "response",
            lambda r: failed_requests.append(f"{r.status} {r.url}") if r.status >= 400 else None,
        )

        def reset_logs() -> None:
            console_errors.clear()
            page_errors.clear()
            failed_requests.clear()

        def check_clean(step: str) -> None:
            if console_errors or page_errors or failed_requests:
                failures.append(
                    f"{step}: console={console_errors} pageerror={page_errors} failed={failed_requests}"
                )
            reset_logs()

        def check_broken_images(step: str) -> None:
            broken = page.evaluate(
                "Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'))"
            )
            if broken:
                failures.append(f"{step}: broken images {broken}")

        def check_artifacts(step: str) -> None:
            text = page.locator("body").inner_text()
            if "[object" in text:
                failures.append(f"{step}: '[object' artifact in page text")

        def scroll_through() -> None:
            height = page.evaluate("document.documentElement.scrollHeight")
            y = 0
            while y < height and y < 30000:
                y += 850
                page.evaluate("(y) => window.scrollTo(0, y)", y)
                page.wait_for_timeout(70)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(250)

        def expect(cond: bool, msg: str) -> None:
            if not cond:
                failures.append(msg)

        def wait_heading(text: str, timeout: int = 6000) -> bool:
            """Wait for a visible heading containing text (client-side nav renders after URL change)."""
            try:
                page.get_by_role("heading", name=re.compile(re.escape(text), re.I)).first.wait_for(
                    state="visible", timeout=timeout
                )
                return True
            except Exception:
                return False

        # ---------- 1. Direct-load every route ----------
        for path, expected, in_h1 in ROUTES:
            reset_logs()
            resp = page.goto(base_url + path, wait_until="networkidle")
            status = resp.status if resp else None
            expect(status == 200, f"{path}: HTTP {status}")
            headings = page.locator("h1, h2").all_inner_texts()
            if in_h1:
                expect(
                    any(expected.lower() in h.lower() for h in headings),
                    f"{path}: expected heading containing '{expected}', got {headings[:3]}",
                )
            else:
                body = page.locator("body").inner_text()
                expect(expected.lower() in body.lower(), f"{path}: expected text '{expected}' in page")
            expect(len(headings) >= 1, f"{path}: no heading rendered")
            check_artifacts(path)
            scroll_through()
            check_broken_images(path)
            check_clean(path)
            slug = path.strip("/").replace("/", "-") or "home"
            page.screenshot(path=str(OUT / f"{slug}.png"), full_page=True)

        # ---------- 2. Home: static hero + nav click ----------
        reset_logs()
        page.goto(base_url + "/", wait_until="networkidle")
        expect(page.locator(".home-hero--static").count() == 1, "Home: static hero missing")
        expect(page.locator(".home-hero__slide").count() == 0, "Home: extra hero slides still present")
        expect(page.locator(".home-hero__arrow, .home-hero__dot").count() == 0, "Home: carousel controls still present")
        expect(page.locator(".hero-benefits").count() == 0, "Home: hero benefits strip still present")
        expect(page.locator(".hero-strip, .feature-bar").count() == 0, "Home: extra strip present")
        expect(page.locator(".best-sellers, .merch-editorial, .flashx-feature").count() == 0, "Home: removed showcase sections still present")
        expect(page.locator(".cat-showcase").count() == 1, "Home: interactive category showcase missing")
        expect(page.locator(".cat-showcase__tab").count() == 6, "Home: category showcase should list six categories")
        expect(page.locator(".config-showcase").count() == 1, "Home: configurator showcase missing")
        expect(page.locator(".trust-section").count() == 1, "Home: shop with confidence section missing")
        home_order = page.evaluate("Array.from(document.querySelectorAll('main .home > section')).map(s => s.className)")
        expect(len(home_order) == 6 and "home-hero" in home_order[0] and "find-bike" in home_order[1] and "shop-cats" in home_order[2] and "config-showcase" in home_order[3] and "home-blog" in home_order[4] and "trust-section" in home_order[5], f"Home: section order wrong ({home_order})")
        page.locator(".site-nav__link", has_text="Shop").first.click()
        page.wait_for_url(re.compile(r"/shop$"))
        expect(wait_heading("Shop All Products"), "Nav click: /shop heading wrong")
        expect(page.locator('.site-nav__link', has_text="Shop").count() >= 1, "Nav click: Shop nav link missing")
        check_clean("Home hero + nav")

        # ---------- 3. Search overlay -> results ----------
        page.goto(base_url + "/", wait_until="networkidle")
        page.locator('button[aria-label="Search products"]').first.click()
        expect(page.locator("#site-search").first.is_visible(), "Search: panel did not open")
        search_input = page.locator('#site-search input[name="q"]')
        search_input.fill("flashx")
        page.locator(".search-results__item").first.wait_for(state="visible")
        expect(page.locator(".search-results__item").count() >= 1, "Search: no suggestions for 'flashx'")
        search_input.press("Enter")
        page.wait_for_url(re.compile(r"/search\?q=flashx"))
        expect(wait_heading("Results for"), "Search: results heading missing")
        expect(page.locator(".product-card").count() >= 1, "Search: no product cards on results page")
        expect(page.locator("#site-search").first.is_hidden(), "Search: panel stayed open after submit")
        check_clean("Search")

        # ---------- 4. Shop: category pills + filters ----------
        page.goto(base_url + "/shop", wait_until="networkidle")
        expect(page.locator(".product-card").count() >= 12, "Shop: expected at least 12 product cards")
        page.locator(".cat-pills a, .cat-pills button", has_text="FlashX").first.click()
        page.wait_for_url(re.compile(r"/shop/flashx"))
        expect(wait_heading("FlashX"), "Shop: category heading not FlashX")
        flash_cards = page.locator(".product-card").count()
        expect(flash_cards >= 1, "Shop: category has no products")
        page.goto(base_url + "/shop", wait_until="networkidle")
        before = page.locator(".product-card").count()
        page.locator('.shop-filters input[type="checkbox"][name="inStock"]').first.check()
        page.wait_for_timeout(400)
        after = page.locator(".product-card").count()
        expect(0 < after <= before, f"Shop: in-stock filter did not reduce results ({before} -> {after})")
        expect("inStock=1" in page.url, "Shop: filter state not reflected in URL")
        clear = page.locator(".shop-filters__clear")
        if clear.count():
            clear.first.click()
            page.wait_for_timeout(400)
        page.locator(".shop-toolbar select").first.select_option("price-asc")
        page.wait_for_timeout(400)
        expect("sort=price-asc" in page.url, "Shop: sort not reflected in URL")
        check_clean("Shop filters")

        # ---------- 5. Product: variants, tabs, wishlist, add to cart ----------
        page.goto(base_url + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        expect(page.locator(".variant-pill").count() >= 2, "Product: expected multiple variant pills")
        second = page.locator(".variant-pill").nth(1)
        second.click()
        expect("is-active" in (second.get_attribute("class") or ""), "Product: variant pill did not activate")
        tabs = page.locator(".product-tabs__list [role='tab']")
        if tabs.count() >= 2:
            tabs.nth(1).click()
            expect(tabs.nth(1).get_attribute("aria-selected") == "true", "Product: tab did not switch")
        page.locator(".product-hero__wish").click()
        expect("Added to Wishlist" in page.locator(".product-hero__wish").inner_text(), "Product: wishlist toggle text did not update")
        expect(page.locator("[data-wishlist-count]").first.inner_text().strip() == "1", "Product: wishlist badge not 1")
        page.locator(".product-hero__add").click()
        expect(page.locator("[data-cart-count]").first.inner_text().strip() == "1", "Product: cart badge not 1 after add")
        check_clean("Product page")
        page.goto(base_url + "/wishlist", wait_until="networkidle")
        expect(page.locator(".product-card").count() == 1, "Wishlist: saved product not listed")
        check_clean("Wishlist")

        # ---------- 6. Cart: qty + totals ----------
        page.locator('.site-header a[aria-label="Cart"]').first.click()
        page.wait_for_url(re.compile(r"/cart$"))
        page.locator(".cart-row").first.wait_for(state="visible")
        expect(page.locator(".cart-row").count() == 1, "Cart: expected 1 row")
        total_before = page.locator(".summary-card__total dd").first.inner_text()
        page.locator('.cart-row button[aria-label="Increase quantity"]').first.click()
        page.wait_for_timeout(200)
        expect(page.locator("[data-cart-count]").first.inner_text().strip() == "2", "Cart: badge not 2 after qty increase")
        total_after = page.locator(".summary-card__total dd").first.inner_text()
        expect(total_before != total_after, "Cart: total did not change after qty increase")
        check_clean("Cart")

        # ---------- 7. Checkout: validation + place demo order ----------
        page.locator('a[href="/checkout"]').first.click()
        page.wait_for_url(re.compile(r"/checkout$"))
        expect(wait_heading("Checkout Details."), "Checkout: heading missing")
        page.locator(".checkout-form__submit").click()
        page.wait_for_timeout(200)
        expect(page.locator(".checkout-form .field__error:not([hidden])").count() >= 3, "Checkout: empty submit did not show field errors")
        expect("/order-confirmation" not in page.url, "Checkout: empty form navigated away")
        page.fill('.checkout-form input[name="name"]', "Demo Rider")
        page.fill('.checkout-form input[name="email"]', "rider@example.com")
        page.fill('.checkout-form input[name="phone"]', "9876543210")
        page.fill('.checkout-form input[name="address"]', "12 MG Road, Indiranagar")
        page.fill('.checkout-form input[name="city"]', "Bengaluru")
        page.fill('.checkout-form input[name="state"]', "Karnataka")
        page.fill('.checkout-form input[name="pincode"]', "560038")
        page.locator('.checkout-form input[name="saveAddress"]').check()
        page.locator(".checkout-form__submit").click()
        page.wait_for_url(re.compile(r"/order-confirmation\?id="))
        expect(wait_heading("Thank you,"), "Confirmation: thank-you heading missing")
        meta = page.locator(".confirm-meta").first.inner_text()
        expect("RD-DEMO-" in meta, "Confirmation: order number missing")
        expect(page.locator(".confirm-item").count() >= 1, "Confirmation: no ordered items listed")
        expect(page.locator(".order-track").count() >= 1, "Confirmation: demo order timeline missing")
        expect(page.locator("[data-cart-count]").first.inner_text().strip() == "0", "Confirmation: cart badge not cleared")
        scroll_through()
        check_broken_images("Confirmation")
        check_clean("Checkout + confirmation")
        page.screenshot(path=str(OUT / "journey-confirmation.png"), full_page=True)

        # ---------- 8. Auth: register, account orders, login, reset ----------
        page.goto(base_url + "/register", wait_until="networkidle")
        form = page.locator("form").filter(has=page.locator('input[name="confirm"]')).first
        form.locator('input[name="name"]').fill("Demo Rider")
        form.locator('input[name="email"]').fill("rider@example.com")
        form.locator('input[name="password"]').fill("demo1234")
        form.locator('input[name="confirm"]').fill("demo1234")
        form.locator('button[type="submit"]').click()
        page.wait_for_url(re.compile(r"/account$"))
        expect(wait_heading("My Account."), "Account: logged-in heading missing")
        page.goto(base_url + "/account/orders", wait_until="networkidle")
        expect(page.locator(".order-card").count() >= 1, "Account orders: placed demo order not listed")
        expect(page.locator(".order-card .order-track").count() >= 1, "Account orders: order timeline missing")
        expect("rider@example.com" in page.locator("body").inner_text(), "Account orders: user email not shown")
        check_clean("Account orders")
        page.evaluate("localStorage.removeItem('rd_demo_user_v1')")
        page.goto(base_url + "/login", wait_until="networkidle")
        form = page.locator("form").filter(has=page.locator('input[name="password"]')).first
        form.locator('input[name="email"]').fill("rider@example.com")
        form.locator('input[name="password"]').fill("demo1234")
        form.locator('button[type="submit"]').click()
        page.wait_for_url(re.compile(r"/account$"))
        expect(wait_heading("My Account."), "Login: did not reach account")
        page.goto(base_url + "/reset-password", wait_until="networkidle")
        form = page.locator("form").filter(has=page.locator('input[name="email"]')).first
        form.locator('input[name="email"]').fill("rider@example.com")
        form.locator('button[type="submit"]').click()
        page.wait_for_timeout(200)
        expect(page.locator(".auth-msg--ok").count() >= 1, "Reset password: demo message not shown")
        check_clean("Auth")

        # ---------- 9. Find My Bike + My Garage ----------
        page.goto(base_url + "/find-my-bike", wait_until="networkidle")
        page.locator("#bike-picker").get_by_role("button", name="BMW", exact=True).click()
        model_ctl = page.locator("#bike-picker .bike-combo__control").bounding_box()
        year_ctl = page.locator("#bike-picker #bike-year").bounding_box()
        expect(model_ctl and abs(model_ctl["height"] - 52) <= 1, f"Find My Bike: model control height {model_ctl}")
        expect(year_ctl and abs(year_ctl["height"] - 52) <= 1, f"Find My Bike: year control height {year_ctl}")
        page.locator("#bike-picker #bike-model").fill("R 1250 GS")
        page.locator("#bike-picker .bike-combo__option", has_text="R 1250 GS").first.click()
        expect("compatible product" in page.locator("#bike-picker .bike-picker__model-hint").inner_text().lower(), "Find My Bike: verified model hint missing")
        page.locator("#bike-picker .bike-picker__submit").click()
        page.wait_for_url(re.compile(r"/find-my-bike\?make=bmw"))
        expect("compatible" in page.locator(".fmb-count").first.inner_text().lower(), "Find My Bike: count line missing 'compatible'")
        expect(page.locator(".fmb-grid .product-card").count() >= 1, "Find My Bike: no compatible products shown")
        page.locator(".fmb-toolbar select").first.select_option("price-asc")
        page.wait_for_timeout(200)
        saved = page.evaluate("localStorage.getItem('rd_demo_bike_v1') || ''")
        expect("bmw" in saved.lower() and "R 1250 GS" in saved, "My Garage: selection not persisted")
        expect("BMW R 1250 GS" in page.locator(".fmb-banner__title").inner_text(), "Find My Bike: garage banner missing bike")
        brand_toggle = page.locator("#bike-picker .make-chip--all")
        brand_toggle.click()
        expect(page.locator("#brand-panel .brand-tile").count() == 18, "Find My Bike: all-brands panel does not list 18 brands")
        page.fill("#brand-search", "duc")
        expect(page.locator("#brand-panel .brand-tile").count() == 1, "Find My Bike: brand search did not filter")
        page.locator("#brand-panel .brand-tile").first.click()
        expect(not page.locator("#bike-picker #bike-model").is_disabled(), "Find My Bike: model control stayed disabled after brand selection")
        expect(page.locator("#bike-picker #bike-year").is_disabled(), "Find My Bike: year should be disabled before model selection")
        page.locator("#bike-picker #bike-model").fill("Panigale V4")
        page.locator("#bike-picker .bike-combo__option", has_text="Panigale V4").first.click()
        expect(page.locator("#bike-picker #bike-model").input_value() == "Panigale V4", "Find My Bike: searchable model selection failed")
        check_clean("Find My Bike")
        page.screenshot(path=str(OUT / "journey-find-my-bike.png"), full_page=True)

        # Garage visibility persisted across pages + product fitment status + removal.
        page.goto(base_url + "/find-my-bike", wait_until="networkidle")
        expect(page.locator(".fmb-grid .product-card").count() >= 1, "My Garage: saved bike not restored on Find My Bike")
        page.goto(base_url + "/product/dp-brake-pads-for-bmw-r1250gs", wait_until="networkidle")
        fit = page.locator('.product-fit[data-garage-status="compatible"]')
        expect(fit.count() >= 1, "My Garage: compatible fitment status missing on product page")
        page.locator(".garage-toggle").click()
        expect(page.locator("#garage-pop").is_visible(), "My Garage: header popover did not open")
        expect("BMW R 1250 GS" in page.locator("#garage-pop").inner_text(), "My Garage: popover missing saved bike")
        page.locator(".garage-pop__remove").click()
        page.wait_for_timeout(150)
        expect(page.locator('.product-fit[data-garage-status]').count() == 0, "My Garage: fitment status not cleared after removal")
        expect(page.evaluate("localStorage.getItem('rd_demo_bike_v1')") in (None, "null"), "My Garage: removal did not clear storage")
        check_clean("My Garage")

        # ---------- 10. Configurator ----------
        page.goto(base_url + "/configure", wait_until="networkidle")
        page.locator(".config-left").get_by_role("button", name="BMW", exact=True).click()
        page.locator(".config-left #bike-model").fill("R 1250 GS")
        page.locator(".config-left .bike-combo__option", has_text="R 1250 GS").first.click()
        page.wait_for_timeout(250)
        compatible = page.locator('.config-tile[data-status="compatible"]')
        expect(compatible.count() >= 1, "Configurator: no compatible tiles after bike selection")
        compatible.first.locator(".config-tile__toggle").click()
        expect(page.locator(".build-summary__item").count() >= 1, "Configurator: build summary did not add item")
        page.locator(".build-summary__cta").click()
        page.wait_for_url(re.compile(r"/cart$"))
        page.locator(".cart-row").first.wait_for(timeout=5000)
        expect(page.locator(".cart-row").count() >= 1, "Configurator: build not added to cart")
        check_clean("Configurator")
        page.screenshot(path=str(OUT / "journey-cart.png"), full_page=True)

        # Shop filters connected to My Garage (bike saved by configurator).
        page.goto(base_url + "/shop", wait_until="networkidle")
        apply_btn = page.locator(".shop-garage__apply")
        expect(apply_btn.count() == 1, "Shop: My Garage apply control missing")
        apply_btn.click()
        page.wait_for_timeout(250)
        expect("make=bmw" in page.url, f"Shop: garage bike not applied to filters ({page.url})")
        expect(page.locator(".shop-garage__apply.is-active").count() == 1, "Shop: garage filter active state missing")
        check_clean("Shop garage filter")

        # ---------- 11. Merchandise ----------
        page.goto(base_url + "/merchandise", wait_until="networkidle")
        expect(page.locator(".product-card").count() >= 1, "Merchandise: no products listed")
        scroll_through()
        check_broken_images("Merchandise")
        check_clean("Merchandise")

        # ---------- 12. FAQ: accordion + search ----------
        page.goto(base_url + "/faq", wait_until="networkidle")
        trigger = page.locator(".accordion__trigger").first
        expect(trigger.count() >= 1, "FAQ: no accordion items")
        before_expanded = trigger.get_attribute("aria-expanded")
        trigger.click()
        page.wait_for_timeout(200)
        expect(trigger.get_attribute("aria-expanded") != before_expanded, "FAQ: accordion did not toggle")
        faq_input = page.locator(".faq-search__input")
        faq_input.fill("warranty")
        page.wait_for_timeout(250)
        filtered_groups = page.locator(".faq-group").count()
        expect(filtered_groups >= 1, "FAQ: search 'warranty' returned no groups")
        faq_input.fill("zzzzqqqq")
        page.wait_for_timeout(250)
        expect(page.locator(".faq-empty").count() >= 1, "FAQ: no-results empty state missing")
        check_clean("FAQ")

        # ---------- 13. Contact form ----------
        page.goto(base_url + "/contact", wait_until="networkidle")
        cform = page.locator("form.contact-form").first
        cform.locator('button[type="submit"]').click()
        page.wait_for_timeout(200)
        expect(page.locator("form.contact-form .field__error:not([hidden])").count() >= 2, "Contact: empty submit showed no errors")
        cform.locator('input[name="name"]').fill("Demo Rider")
        cform.locator('input[name="email"]').fill("rider@example.com")
        cform.locator('input[name="phone"]').fill("9876543210")
        cform.locator('textarea[name="message"]').fill("Testing the contact form in the local approval prototype.")
        cform.locator('button[type="submit"]').click()
        page.wait_for_timeout(300)
        success = page.locator(".contact-success")
        expect(success.count() >= 1 and success.first.is_visible(), "Contact: success card not shown")
        expect("message received" in success.first.inner_text().lower(), "Contact: success text missing")
        check_clean("Contact")

        # ---------- 14. Warranty registration ----------
        page.goto(base_url + "/warranty", wait_until="networkidle")
        wform = page.locator("form.warranty-form").first
        wform.locator('input[name="name"]').fill("Demo Rider")
        wform.locator('input[name="email"]').fill("rider@example.com")
        wform.locator('input[name="phone"]').fill("9876543210")
        wform.locator('select[name="family"]').select_option("flashx")
        wform.locator('select[name="purchaseSource"]').select_option("Amazon")
        wform.locator('button[type="submit"]').click()
        page.wait_for_timeout(300)
        wsuccess = page.locator(".warranty-success")
        expect(wsuccess.count() >= 1 and wsuccess.first.is_visible(), "Warranty: success card not shown")
        expect("warranty registration received" in wsuccess.first.inner_text().lower(), "Warranty: success text missing")
        check_clean("Warranty")

        # ---------- 15. Policy navigation + support links ----------
        page.goto(base_url + "/policies/shipping", wait_until="networkidle")
        expect(page.locator(".policy-nav a").count() >= 4, "Policies: side nav links missing")
        page.goto(base_url + "/support", wait_until="networkidle")
        expect(page.locator(".support-cards a").count() >= 3, "Support: support cards missing")
        expect(page.locator("#install").count() == 1, "Support: installation section missing")
        page.goto(base_url + "/", wait_until="networkidle")
        expect(page.locator(".announce-bar a[href='/installation']").count() == 1, "Announcement: installation link missing")
        page.goto(base_url + "/installation", wait_until="networkidle")
        expect("Fixed Installation Charges" in page.locator("body").inner_text() and "Rs 999" in page.locator("body").inner_text(), "Installation: charges missing")
        iform = page.locator("form.install-form").first
        iform.locator('button[type="submit"]').click()
        page.wait_for_timeout(200)
        expect(page.locator("form.install-form .field__error:not([hidden])").count() >= 3, "Installation: empty submit showed no errors")
        iform.locator('input[name="name"]').fill("Demo Rider")
        iform.locator('input[name="phone"]').fill("9876543210")
        iform.locator('input[name="email"]').fill("rider@example.com")
        iform.locator('input[name="pincode"]').fill("560034")
        iform.locator('select[name="product"]').select_option("FlashX")
        iform.locator('input[name="bikeMake"]').fill("Royal Enfield")
        iform.locator('input[name="bikeModel"]').fill("Interceptor 650")
        iform.locator('button[type="submit"]').click()
        page.wait_for_timeout(300)
        isuccess = page.locator(".install-booking .contact-success")
        expect(isuccess.count() >= 1 and isuccess.first.is_visible(), "Installation: success card not shown")
        expect("installation request received" in isuccess.first.inner_text().lower(), "Installation: success text missing")
        check_clean("Policies + support + installation")

        # ---------- 16. P1 enhancements ----------
        # 16a. SEO head sync + JSON-LD on a product route, noindex on 404.
        page.goto(base_url + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        seo = page.evaluate(
            """() => ({
                title: document.title,
                desc: (document.querySelector('meta[name="description"]') || {}).content || '',
                robots: (document.querySelector('meta[name="robots"]') || {}).content || '',
                canonical: (document.querySelector('link[rel="canonical"]') || {}).href || '',
                ogTitle: (document.querySelector('meta[property="og:title"]') || {}).content || '',
                jsonld: (document.getElementById('rd-jsonld') || {}).textContent || '',
            })"""
        )
        expect("FlashX" in seo["title"] and "RD Essentials" in seo["title"], f"SEO: product title wrong ({seo['title']})")
        expect(len(seo["desc"]) > 20, "SEO: meta description missing")
        expect("noindex" not in seo["robots"], f"SEO: product robots should be indexable ({seo['robots']})")
        expect(seo["canonical"].endswith("/product/flashx-for-hero-xpulse-200"), f"SEO: canonical wrong ({seo['canonical']})")
        expect("FlashX" in seo["ogTitle"], "SEO: og:title missing product name")
        try:
            import json as _json

            graph = _json.loads(seo["jsonld"]).get("@graph", [])
            types = {node.get("@type") for node in graph}
            expect({"Organization", "WebSite", "Product", "BreadcrumbList"} <= types, f"SEO: JSON-LD graph incomplete {types}")
        except Exception as exc:  # noqa: BLE001
            failures.append(f"SEO: JSON-LD invalid ({exc})")
        page.goto(base_url + "/this-route-does-not-exist", wait_until="networkidle")
        robots404 = page.evaluate("(document.querySelector('meta[name=\"robots\"]') || {}).content || ''")
        expect("noindex" in robots404, f"SEO: 404 page not noindex ({robots404})")
        check_clean("SEO")

        # 16b. Typo-tolerant search fallback.
        page.goto(base_url + "/search?q=flshx", wait_until="networkidle")
        expect(wait_heading("Results for"), "Typo search: results heading missing")
        expect(page.locator(".product-card").count() >= 1, "Typo search: 'flshx' returned no products")
        check_clean("Typo search")

        # 16c. Shop facets: price preset + universal fit.
        page.goto(base_url + "/shop", wait_until="networkidle")
        page.locator(".shop-filters__preset", has_text="Under ₹2,000").first.click()
        page.wait_for_timeout(350)
        expect("priceMax=2000" in page.url, f"Shop preset: priceMax missing from URL ({page.url})")
        preset_pressed = page.locator(".shop-filters__preset", has_text="Under ₹2,000").first.get_attribute("aria-pressed")
        expect(preset_pressed == "true", "Shop preset: aria-pressed not set")
        page.locator(".shop-filters__preset", has_text="Under ₹2,000").first.click()
        page.wait_for_timeout(350)
        page.locator('.shop-filters input[type="checkbox"][name="universal"]').first.check()
        page.wait_for_timeout(350)
        expect("universal=1" in page.url, f"Shop universal filter: not in URL ({page.url})")
        uni_cards = page.locator(".product-card").count()
        expect(uni_cards >= 1, "Shop universal filter: no products")
        check_clean("Shop facets")

        # 16d. Quick view modal adds to cart.
        page.goto(base_url + "/shop", wait_until="networkidle")
        badge_before = int(page.locator("[data-cart-count]").first.inner_text().strip() or "0")
        page.locator('.product-card button[aria-label^="Quick view"]').first.click()
        page.locator(".quick-view").wait_for(state="visible")
        expect(page.locator(".quick-view__title").count() == 1, "Quick view: title missing")
        expect(page.locator(".modal__title").inner_text().strip() == "Quick View", "Quick view: duplicate product title in modal header")
        detail = page.locator(".quick-view__benefits, .quick-view__desc").first
        expect(detail.is_visible() and len(detail.inner_text().strip()) > 10, "Quick view: benefits/description missing")
        page.locator(".quick-view__add").click()
        page.wait_for_timeout(350)
        expect(page.locator(".quick-view").count() == 0, "Quick view: modal did not close after add")
        badge_after = int(page.locator("[data-cart-count]").first.inner_text().strip() or "0")
        expect(badge_after == badge_before + 1, f"Quick view: cart badge did not increase ({badge_before} -> {badge_after})")
        check_clean("Quick view")

        # 16e. Product: PIN check, share, reviews, Complete the Kit.
        page.goto(base_url + "/product/the-switch", wait_until="networkidle")
        page.goto(base_url + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        expect(page.locator(".product-hero__share").count() == 1, "Product: share button missing")
        expect("pending final approval" not in page.locator("body").inner_text().lower(), "Product: pending placeholder text still visible")
        expect(page.locator(".product-hero__rating-link").count() == 1, "Product: hero rating link missing")
        expect(page.locator(".pin-check").count() == 1, "Product: PIN check missing")
        page.fill("#product-pin", "123")
        page.locator(".pin-check__btn").click()
        expect(page.locator(".pin-check__result.is-error").count() == 1, "PIN check: invalid PIN did not show error")
        expect(page.locator("#product-pin").get_attribute("aria-invalid") == "true", "PIN check: aria-invalid not set")
        page.fill("#product-pin", "560001")
        page.locator(".pin-check__btn").click()
        expect(page.locator(".pin-check__result.is-ok").count() == 1, "PIN check: valid PIN did not show estimate")
        expect("demo estimate" in page.locator(".pin-check__result").inner_text().lower(), "PIN check: demo label missing")
        page.locator(".product-hero__rating-link").click()
        page.wait_for_timeout(400)
        reviews_tab = page.locator(".product-tabs__list [role='tab'][data-tab='reviews']")
        expect(reviews_tab.get_attribute("aria-selected") == "true", "Reviews: hero rating link did not open Reviews tab")
        expect(page.locator(".reviews").is_visible(), "Reviews: panel not visible")
        page.locator(".review-form__submit").click()
        expect(page.locator(".review-form__msg.is-error").count() == 1, "Reviews: empty submit showed no error")
        page.locator(".review-form__star").nth(3).click()
        page.fill('.review-form input[name="reviewName"]', "Demo Rider")
        page.fill('.review-form input[name="reviewTitle"]', "Great little upgrade")
        page.fill('.review-form textarea[name="reviewBody"]', "Fitted cleanly and the hazard flash works as described in the demo.")
        page.locator(".review-form__submit").click()
        page.wait_for_timeout(250)
        expect(page.locator(".review").count() == 1, "Reviews: submitted demo review not rendered")
        expect("Demo Rider" in page.locator(".review").first.inner_text(), "Reviews: reviewer name missing")
        expect("(1)" in reviews_tab.inner_text(), f"Reviews: tab count not updated ({reviews_tab.inner_text()})")
        expect("4.0" in page.locator(".product-hero__rating-link").inner_text(), "Reviews: hero rating not updated")
        page.reload(wait_until="networkidle")
        page.locator(".product-tabs__list [role='tab'][data-tab='reviews']").click()
        expect(page.locator(".review").count() == 1, "Reviews: demo review not persisted in browser storage")
        expect(page.locator(".kit__card").count() == 1, "Kit: Complete the Kit section missing")
        kit_items = page.locator(".kit__item").count()
        expect(kit_items >= 2, f"Kit: expected at least 2 items, got {kit_items}")
        badge_before = int(page.locator("[data-cart-count]").first.inner_text().strip() or "0")
        page.locator(".kit__add").click()
        page.wait_for_timeout(350)
        badge_after = int(page.locator("[data-cart-count]").first.inner_text().strip() or "0")
        expect(badge_after == badge_before + kit_items, f"Kit: add-all added {badge_after - badge_before}, expected {kit_items}")
        expect("no bundle discount" in page.locator(".kit__note").inner_text().lower(), "Kit: no-discount note missing")
        page.locator(".product-related").scroll_into_view_if_needed()
        expect(page.locator(".recent__grid").count() == 1, "Recently viewed: section missing after visiting another product")
        check_clean("Product enhancements")

        # 16f. Cart coupon: invalid, apply, discount, remove.
        page.goto(base_url + "/cart", wait_until="networkidle")
        page.fill("#cart-coupon", "NOPE")
        page.locator(".coupon__btn").click()
        expect(page.locator(".coupon__msg.is-error").count() == 1, "Coupon: invalid code showed no error")
        total_before = page.locator(".summary-card__total dd").first.inner_text()
        page.fill("#cart-coupon", "RIDE10")
        page.locator(".coupon__btn").click()
        page.wait_for_timeout(250)
        expect(page.locator(".coupon--applied").count() == 1, "Coupon: applied state not shown")
        expect(page.locator(".summary-card__discount").count() == 1, "Coupon: discount row missing")
        tally_after = page.locator(".summary-card__total dd").first.inner_text()
        expect(tally_after != total_before, "Coupon: total did not change after applying RIDE10")
        page.locator(".coupon__remove").click()
        page.wait_for_timeout(250)
        expect(page.locator(".summary-card__discount").count() == 0, "Coupon: discount row still present after remove")
        expect(page.locator(".summary-card__total dd").first.inner_text() == total_before, "Coupon: total not restored after remove")
        check_clean("Coupon")

        # 16g. Footer newsletter validation.
        page.fill("#footer-newsletter-email", "not-an-email")
        page.locator(".footer-newsletter__btn").click()
        expect(page.locator(".footer-newsletter__msg.is-error").count() == 1, "Newsletter: invalid email showed no error")
        page.fill("#footer-newsletter-email", "rider@example.com")
        page.locator(".footer-newsletter__btn").click()
        expect(page.locator(".footer-newsletter__msg.is-ok").count() == 1, "Newsletter: valid email showed no success message")
        check_clean("Newsletter")

        # ---------- 17. Mobile 390px: overflow + drawer ----------
        page.set_viewport_size({"width": 390, "height": 844})
        for path in MOBILE_ROUTES:
            reset_logs()
            page.goto(base_url + path, wait_until="networkidle")
            overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
            expect(not overflow, f"Mobile 390px overflow on {path}")
            check_clean(f"Mobile {path}")
        for shot in ("/", "/shop", "/product/flashx-for-hero-xpulse-200", "/find-my-bike", "/configure", "/cart", "/checkout", "/faq", "/contact", "/support", "/merchandise", "/about"):
            page.goto(base_url + shot, wait_until="networkidle")
            scroll_through()
            slug = shot.strip("/").replace("/", "-") or "home"
            page.screenshot(path=str(OUT / f"mobile-{slug}.png"), full_page=True)

        page.goto(base_url + "/product/flashx-for-hero-xpulse-200", wait_until="networkidle")
        page.locator(".product-hero__buy").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        expect(not page.locator(".product-mobile-bar").is_visible(), "Mobile: sticky buy bar should hide while inline purchase CTA is visible")
        page.locator(".product-tabs").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        expect(page.locator(".product-mobile-bar").is_visible(), "Mobile: product sticky buy bar should appear after inline CTA scrolls out of view")
        page.goto(base_url + "/", wait_until="networkidle")
        page.locator(".site-header__burger").click()
        page.wait_for_timeout(350)
        expect(page.locator("#mobile-drawer.is-open").count() == 1, "Mobile: drawer did not open")
        expect(page.locator("#mobile-drawer .drawer-garage").count() == 1, "Mobile: garage block missing in drawer")
        page.locator("#mobile-drawer .drawer-link", has_text="Shop").first.click()
        page.wait_for_url(re.compile(r"/shop$"))
        check_clean("Mobile drawer")

        browser.close()

    if failures:
        print("SMOKE FAILED")
        for item in failures:
            print(f" - {item}")
        return 1
    print(
        f"SMOKE PASSED ({len(ROUTES)} routes, home hero/nav, search, shop filters, product variants/wishlist/cart, "
        f"checkout validation + demo order, confirmation, auth/account, find-my-bike, configurator, merchandise, "
        f"FAQ, contact, warranty, policies, SEO/JSON-LD, typo search, shop facets, quick view, PIN check, "
        f"reviews, Complete the Kit, coupons, newsletter, order timeline, {len(MOBILE_ROUTES)} mobile routes, "
        f"drawer, console/network clean)"
    )
    print(f"Screenshots: {OUT}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default=None, help="Use an already running server")
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--headed", action="store_true")
    args = parser.parse_args()

    proc = None
    base_url = args.base_url
    try:
        if not base_url:
            proc = start_preview(args.port)
            base_url = f"http://localhost:{args.port}"
            if not wait_for(base_url + "/"):
                print("Preview server did not start. Did you run `npm run build` first?")
                return 1
        return run(base_url.rstrip("/"), args.headed)
    finally:
        if proc:
            stop_process(proc)


if __name__ == "__main__":
    sys.exit(main())
