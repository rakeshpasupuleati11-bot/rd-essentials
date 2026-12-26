"""Exhaustive catalogue fitment audit for Find My Bike / My Garage.

Starts the Vite dev server, loads the full catalogue in the browser, then checks every
brand x model x verified year combination against the real product fitment data:
  - 18 brands, each with a loadable motorcycle image
  - year options only come from catalogue fitment years (nothing fabricated)
  - filtered year matches are a subset of all-year matches and obey year overlap
  - every match is universal or matches the selected make + model
  - model summary counts equal actual match counts
"""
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
PORT = 5199

AUDIT_JS = r"""
async () => {
  const data = await import('/src/data/index.js');
  await data.loadFullCatalogue();
  const makes = data.getMakes();
  const issues = [];
  let modelCount = 0;
  let yearCombinationCount = 0;
  let totalMatches = 0;
  let zeroMatchModels = [];
  const images = {};

  for (const make of makes) {
    if (!make.image) issues.push(`${make.id}: missing image path`);
    try {
      const res = await fetch(make.image);
      images[make.id] = res.ok;
      if (!res.ok) issues.push(`${make.id}: image failed (${res.status})`);
    } catch (e) {
      images[make.id] = false;
      issues.push(`${make.id}: image error ${e.message}`);
    }
    if (!make.models || !make.models.length) issues.push(`${make.id}: no models`);

    for (const model of make.models) {
      modelCount += 1;
      const label = `${make.label} ${model}`;
      const anyMatches = data.getFitmentMatches({ make: make.id, model, year: 'any' });
      const summary = data.getModelSummary(make.id, model);
      if (summary.count !== anyMatches.length) issues.push(`${label}: summary count ${summary.count} != ${anyMatches.length}`);
      totalMatches += anyMatches.length;
      if (!anyMatches.length) zeroMatchModels.push(label);

      for (const p of anyMatches) {
        if (p.category === 'merchandise') issues.push(`${label}: merchandise product matched (${p.slug})`);
        if (!p.universal) {
          if (!p.fitment.makes.some((m) => m.key === make.id)) issues.push(`${label}: matched product missing make (${p.slug})`);
          if (!data.modelMatches(p.fitment.bikeText, model)) issues.push(`${label}: matched product fails model match (${p.slug})`);
        }
      }

      const yearOptions = data.getYearOptions(make.id, model);
      if (!yearOptions.length || yearOptions[0].value !== 'any') issues.push(`${label}: year options missing Any year`);
      for (const opt of yearOptions.slice(1)) {
        yearCombinationCount += 1;
        const range = data.parseYearValue(opt.value);
        if (!range) { issues.push(`${label}: invalid year option ${opt.value}`); continue; }
        const filtered = data.getFitmentMatches({ make: make.id, model, year: opt.value });
        if (!filtered.length) issues.push(`${label} ${opt.value}: year filter returns zero products`);
        const anySlugs = new Set(anyMatches.map((p) => p.slug));
        let supportsOption = false;
        for (const p of filtered) {
          if (!anySlugs.has(p.slug)) issues.push(`${label} ${opt.value}: filtered product not in any-year set (${p.slug})`);
          if (!p.universal && p.fitment.years && !(p.fitment.years.min <= range.max && range.min <= p.fitment.years.max)) {
            issues.push(`${label} ${opt.value}: product years do not overlap (${p.slug})`);
          }
          if (!p.universal && p.fitment.years && p.fitment.years.min === range.min && p.fitment.years.max === range.max) supportsOption = true;
        }
        if (!supportsOption) issues.push(`${label} ${opt.value}: year option not backed by a product fitment range`);
      }
    }
  }

  return {
    brands: makes.length,
    models: modelCount,
    yearCombinations: yearCombinationCount,
    totalModelProductMatches: totalMatches,
    zeroMatchModels,
    images,
    issues,
  };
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


def start_dev() -> subprocess.Popen:
    npm = shutil.which("npm") or shutil.which("npm.cmd")
    cmd = [npm, "run", "dev", "--", "--port", str(PORT), "--strictPort", "--bypass-lock"]
    kwargs = {"cwd": str(ROOT), "stdout": subprocess.DEVNULL, "stderr": subprocess.STDOUT}
    if sys.platform == "win32":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    return subprocess.Popen(cmd, shell=(sys.platform == "win32"), **kwargs)


def existing_dev() -> str | None:
    for url in ("http://127.0.0.1:5173", f"http://127.0.0.1:{PORT}"):
        try:
            with urllib.request.urlopen(url + "/", timeout=2) as resp:
                if resp.status == 200:
                    return url
        except Exception:
            pass
    return None


def stop(proc: subprocess.Popen | None) -> None:
    if proc is None or proc.poll() is not None:
        return
    if sys.platform == "win32":
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        proc.terminate()


def main() -> int:
    base = existing_dev()
    proc = None
    if not base:
        proc = start_dev()
        base = f"http://127.0.0.1:{PORT}"
    try:
        if not wait_for(base + "/"):
            print("Dev server did not start")
            return 1
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.goto(base + "/find-my-bike", wait_until="networkidle")
            result = page.evaluate(AUDIT_JS)
            browser.close()
    finally:
        stop(proc)

    print(json.dumps(result, indent=2))
    if result["brands"] != 18:
        print(f"FAIL: expected 18 brands, found {result['brands']}")
        return 1
    if result["issues"]:
        print(f"FITMENT AUDIT FAILED ({len(result['issues'])} issues)")
        return 1
    print(
        f"FITMENT AUDIT PASSED: {result['brands']} brands, {result['models']} models, "
        f"{result['yearCombinations']} year options, {result['totalModelProductMatches']} model-product matches, "
        f"{len(result['zeroMatchModels'])} models with no listed fitment (valid empty state)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
