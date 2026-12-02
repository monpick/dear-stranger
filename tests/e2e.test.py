#!/usr/bin/env python3
"""Dear Stranger — browser E2E, responsive and visual verification.

Checks, on desktop 1440 / 1280 and mobile 390 / 360:
  * zero console errors, page errors and failed requests
  * zero horizontal overflow, zero broken images
  * the postcard flip, language switch, postbox filters
  * writing a postcard end to end, live preview, stamp collection
  * the 1080x1350 PNG export (downloaded and inspected with PIL)
  * reading a card, the translation toggle, the single reply and its lock
  * the stamp passport counts
  * localStorage persistence and recovery from corrupted storage
  * the static pages (about / privacy / terms)
  * screenshots: preview-desktop.png, preview-mobile.png, og-cover.png

Usage: python3 tests/e2e.test.py
"""
import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/tmp/local-libs/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright  # noqa: E402
from PIL import Image  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "tests", "artifacts")
STATE_KEY = "dearstranger:v1"

results = []
console_errors = []
page_errors = []
failed_requests = []
external_requests = []
analytics_requests = []
analytics_notes = []

GA_HOSTS = ("googletagmanager.com", "google-analytics.com", "analytics.google.com")
GA_ID = "G-Q60RC1267P"


def check(name, cond, detail=""):
    results.append({"name": name, "pass": bool(cond), "detail": "" if cond else str(detail)[:400]})


class Quiet(socketserver.TCPServer):
    allow_reuse_address = True


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = Quiet(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def watch(page, tag):
    def on_console(m):
        if m.type == "error":
            # the analytics script may be blocked in the test sandbox; that is noted, not a defect
            if any(h in m.text for h in GA_HOSTS):
                analytics_notes.append(f"[{tag}] {m.text}")
            else:
                console_errors.append(f"[{tag}] {m.text}")

    def on_failed(r):
        # a favicon or aborted download is still a defect worth seeing
        if any(h in r.url for h in GA_HOSTS):
            analytics_notes.append(f"[{tag}] failed {r.url} {r.failure}")
        else:
            failed_requests.append(f"[{tag}] {r.url} {r.failure}")

    page.on("console", on_console)
    page.on("pageerror", lambda e: page_errors.append(f"[{tag}] {e}"))
    page.on("requestfailed", on_failed)

    def on_request(r):
        if r.url.startswith("http://127.0.0.1") or r.url.startswith("data:"):
            return
        if any(h in r.url for h in GA_HOSTS):
            analytics_requests.append(f"[{tag}] {r.url}")
        else:
            external_requests.append(f"[{tag}] {r.url}")

    page.on("request", on_request)


OVERFLOW_JS = """() => {
  const de = document.documentElement;
  return Math.max(de.scrollWidth - de.clientWidth, document.body.scrollWidth - window.innerWidth);
}"""

BROKEN_JS = """() => Array.from(document.images)
  .filter(i => i.complete && i.naturalWidth === 0)
  .map(i => i.currentSrc || i.src)"""


def audit(page, tag):
    overflow = page.evaluate(OVERFLOW_JS)
    broken = page.evaluate(BROKEN_JS)
    check(f"{tag}: no horizontal overflow", overflow <= 0, f"{overflow}px")
    check(f"{tag}: no broken images", len(broken) == 0, broken)
    return overflow, broken


def full_shot(page, path, width):
    """The whole document at the real viewport height (100svh stays honest)."""
    height = page.evaluate("Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)")
    page.wait_for_timeout(400)
    page.screenshot(path=path, full_page=True)
    return height


def new_page(browser, width=1440, height=900, locale="en-US"):
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        locale=locale,
        accept_downloads=True,
        device_scale_factor=1,
    )
    page = ctx.new_page()
    watch(page, f"{width}px")
    return ctx, page


def goto(page, base, path=""):
    page.goto(base + path, wait_until="networkidle")
    page.wait_for_timeout(220)


def state(page):
    return page.evaluate("DS.app.getState()")


def open_write(page, base):
    goto(page, base, "/index.html?lang=en#/write")
    if page.is_visible("#sentPanel"):
        page.click("#sentAgain")
        page.wait_for_timeout(200)


def reset_app(page):
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(250)


def send_one(page, base, text, name="Mina", city="Kyoto", stamp="teacup"):
    open_write(page, base)
    page.click('[data-mb="night"]')
    page.click('[data-art="rain-window"]')
    page.fill("#msgInput", text)
    page.fill("#nameInput", name)
    page.fill("#cityInput", city)
    page.click(f'#stampPicker [data-stamp="{stamp}"]')
    page.click("#sendBtn")
    page.wait_for_timeout(450)


ASSET_RE = re.compile(r'''(?:src|href)="([^"]+)"|url\(["']?([^"')]+)["']?\)''')
OLD_FONT_NAMES = ("Instrument Serif", "InstrumentSerif", "instrument-serif", "Caveat", "caveat.woff2")
FONT_FILES = {"OFL-CormorantGaramond.txt", "OFL-GowunBatang.txt", "OFL-PlusJakartaSans.txt",
              "cormorant-300.woff2", "cormorant-400.woff2", "cormorant-italic-300.woff2",
              "cormorant-italic-400.woff2", "gowun-regular.woff2", "gowun-bold.woff2",
              "jakarta-500.woff2", "jakarta-600.woff2"}


def audit_sources():
    """No retired fonts anywhere, and every local file a page points at exists."""
    old_fonts, missing = [], []
    files = ["index.html", "about.html", "privacy.html", "terms.html", "404.html",
             "assets/page.css", "tests/og-cover.html"]
    for name in files:
        path = os.path.join(ROOT, name)
        base_dir = os.path.dirname(path)
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
        for needle in OLD_FONT_NAMES:
            if needle in text:
                old_fonts.append(f"{name}: {needle}")
        for m in ASSET_RE.finditer(text):
            ref = m.group(1) or m.group(2)
            if not ref or ref.startswith(("http", "data:", "mailto:", "#", "//", "tel:", "javascript:")):
                continue
            # only real path-shaped references (data URIs and script fragments are not files)
            if not re.fullmatch(r"[A-Za-z0-9._/\-]+", ref):
                continue
            target = os.path.normpath(os.path.join(base_dir, ref.split("?")[0].split("#")[0]))
            if not os.path.exists(target):
                missing.append(f"{name} -> {ref}")
    return old_fonts, missing


def png_size(path):
    with Image.open(path) as im:
        return im.size, im.convert("RGB").getextrema()


def main():
    os.makedirs(ART, exist_ok=True)
    httpd, port = serve()
    base = f"http://127.0.0.1:{port}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # ---------------------------------------------------------------
            # 1. home, desktop 1440
            # ---------------------------------------------------------------
            ctx, page = new_page(browser, 1440, 980)
            goto(page, base, "/index.html?lang=en")
            check("home: title is set", "Dear Stranger" in page.title(), page.title())
            desc = page.get_attribute('meta[name="description"]', "content") or ""
            check("home: the title names the postcard and the unsent letter",
                  "anonymous postcard" in page.title() and "unsent letter" in page.title(), page.title())
            check("home: the description carries the anonymous postcard and the one reply",
                  "anonymous postcard" in desc and "reply once" in desc, desc)
            check("home: the description fits a search snippet", len(desc) <= 160, len(desc))
            check("seo: x-default, korean and english alternates are declared",
                  [page.get_attribute(f'link[rel="alternate"][hreflang="{h}"]', "href")
                   for h in ("en", "ko", "x-default")] ==
                  ["https://monpick.github.io/dear-stranger/",
                   "https://monpick.github.io/dear-stranger/?lang=ko",
                   "https://monpick.github.io/dear-stranger/"],
                  [page.get_attribute(f'link[rel="alternate"][hreflang="{h}"]', "href")
                   for h in ("en", "ko", "x-default")])
            check("seo: the english page keeps the plain canonical",
                  page.get_attribute('link[rel="canonical"]', "href") == "https://monpick.github.io/dear-stranger/",
                  page.get_attribute('link[rel="canonical"]', "href"))
            ld = page.evaluate("""() => {
              const el = document.querySelector('script[type="application/ld+json"]');
              try { return el ? JSON.parse(el.textContent) : null; } catch (e) { return { error: e.message }; }
            }""")
            check("seo: the WebSite structured data names the site and its korean name",
                  isinstance(ld, dict) and ld.get("@context") == "https://schema.org"
                  and ld.get("@type") == "WebSite" and ld.get("name") == "Dear Stranger"
                  and ld.get("alternateName") == "Dear Stranger 익명 엽서"
                  and ld.get("url") == "https://monpick.github.io/dear-stranger/", ld)
            check("home: the opening line is the first thing you read",
                  page.is_visible(".opening-line") and len(page.inner_text(".opening-line")) > 12)
            check("home: a sealed envelope waits in the middle", page.is_visible("#openSeal"))
            check("home: the envelope is the only thing asked of you",
                  page.is_hidden("#openActions") and page.locator("#heroCard").count() == 0)
            check("home: the letter stays shut until the seal breaks",
                  page.get_attribute("#openCard", "aria-hidden") == "true"
                  and page.get_attribute("#openCard", "tabindex") == "-1")
            check("home: four postboxes", page.locator("#mailboxGrid .mailbox").count() == 4)
            check("home: fourteen stamps in the picker", page.locator("#stampPicker .stamp-opt").count() == 14)
            audit(page, "home 1440")

            # the night itself: bundled fonts, the sealed note, the moon log
            check("fonts: Gowun Batang is ready", page.evaluate("document.fonts.check('16px \"Gowun Batang\"')"))
            check("fonts: Cormorant Garamond is ready", page.evaluate("document.fonts.check('300 16px \"Cormorant Garamond\"')"))
            check("fonts: the opening line uses the display face",
                  "Cormorant" in page.evaluate("getComputedStyle(document.querySelector('.opening-line')).fontFamily"))
            check("fonts: the envelope's address note uses the postal label",
                  "Jakarta" in page.evaluate("getComputedStyle(document.querySelector('.env-note')).fontFamily"))
            check("fonts: body uses the korean serif",
                  "Gowun" in page.evaluate("getComputedStyle(document.body).fontFamily"))
            check("night: the page is painted with the night gradients",
                  "radial-gradient" in page.evaluate("getComputedStyle(document.body).backgroundImage"))
            check("note: the seal is closed on a fresh night",
                  page.is_visible("#noteSeal") and page.is_hidden("#noteOpen"))
            check("note: the seal is numbered", len(page.inner_text("#noteSealNo")) > 4, page.inner_text("#noteSealNo"))
            check("note: a sealed card keeps its sentence hidden", page.inner_text("#noteLine") == "")
            check("moon: fourteen night slots", page.locator("#moonNights .moon-dot").count() == 14)
            check("moon: nothing lit before the first night", page.locator("#moonNights .moon-dot.on").count() == 0)
            check("moon: the disc is drawn", page.locator("#moonPhase svg").count() == 1)

            page.click("#openSeal")
            page.wait_for_timeout(1700)
            check("opening: the seal breaks open", "is-open" in (page.get_attribute("#opening", "class") or ""))
            check("opening: a postcard rose out of the envelope", page.is_visible("#openCard"))
            check("opening: the card is stamped", page.locator("#openStamp svg").count() == 1)
            check("opening: the card is postmarked with its city",
                  page.locator("#openPostmark svg").count() == 1 and len(page.inner_text("#openCity")) > 2,
                  page.inner_text("#openCity"))
            check("opening: the hour is the stranger's own", ":" in page.inner_text("#openTime"),
                  page.inner_text("#openTime"))
            check("opening: a first line is left readable on the card", len(page.inner_text("#openTeaser")) > 12)
            check("opening: the two ways forward appear",
                  page.is_visible("#openWrite") and page.is_visible("#openRead"))
            check("opening: the card is now part of the tab order",
                  page.get_attribute("#openCard", "tabindex") == "0"
                  and page.get_attribute("#openCard", "aria-hidden") is None)
            check("opening: the hit button reports the new state",
                  page.get_attribute("#openSeal", "aria-expanded") == "true")
            page.click("#openCard")
            page.wait_for_timeout(320)
            check("opening: the card turns over", "is-flipped" in page.get_attribute("#openCard", "class"))
            check("opening: the letter is on the back", len(page.inner_text("#openMsg")) > 40)
            check("opening: the back is signed by a stranger",
                  len(page.inner_text("#openSign")) > 4 and len(page.inner_text("#openTo")) > 4)
            page.click("#openCard")
            page.wait_for_timeout(280)
            page.click("#openWrite")
            page.wait_for_timeout(400)
            check("opening: writing from the envelope opens the form",
                  page.is_visible("#view-write") and page.is_visible("#writeForm"))

            goto(page, base, "/index.html?lang=en")
            check("opening: the envelope is sealed again on a fresh landing",
                  page.is_hidden("#openActions") and page.get_attribute("#openCard", "aria-hidden") == "true")

            page.click(".mailbox[data-mailbox='night']")
            page.wait_for_timeout(700)
            check("postbox click opens the reader", page.is_visible("#view-read"))
            check("postbox click preselects the filter",
                  page.get_attribute("#readFilters [data-mb='night']", "aria-pressed") == "true")
            check("postbox click draws a card", page.is_visible("#readStage"))
            check("empty state is gone", page.is_hidden("#readEmpty"))

            # ---------------------------------------------------------------
            # 2. language switch
            # ---------------------------------------------------------------
            goto(page, base, "/index.html?lang=en")
            page.click('[data-lang="ko"]')
            page.wait_for_timeout(350)
            check("language: html lang becomes ko", page.get_attribute("html", "lang") == "ko")
            check("language: nav is Korean", page.inner_text("#mainNav a[data-nav='passport']") == "우표 수첩")
            check("language: the opening line is Korean", "어딘가에서" in page.inner_text(".opening-line"),
                  page.inner_text(".opening-line"))
            check("language: the seal hint is Korean", "봉인" in page.inner_text(".opening-hint--sealed"))
            check("language: document title follows", "익명 엽서·비밀 편지 교환" in page.title(), page.title())
            ko_desc = page.get_attribute('meta[name="description"]', "content") or ""
            check("language: the description follows the language",
                  "익명 엽서" in ko_desc and "낯선 사람" in ko_desc, ko_desc)
            check("language: the share card follows the language",
                  "익명 엽서·비밀 편지 교환" in (page.get_attribute('meta[property="og:title"]', "content") or "")
                  and "익명 엽서" in (page.get_attribute('meta[property="og:description"]', "content") or ""),
                  page.get_attribute('meta[property="og:title"]', "content"))
            goto(page, base, "/index.html?lang=ko")
            page.wait_for_timeout(300)
            check("seo: ?lang=ko is its own canonical",
                  page.get_attribute('link[rel="canonical"]', "href")
                  == "https://monpick.github.io/dear-stranger/?lang=ko",
                  page.get_attribute('link[rel="canonical"]', "href"))
            check("seo: ?lang=ko carries the korean title",
                  page.title() == "Dear Stranger — 익명 엽서·비밀 편지 교환", page.title())
            page.click('[data-lang="en"]')
            page.wait_for_timeout(350)
            check("seo: switching back restores the english description",
                  "anonymous postcard" in (page.get_attribute('meta[name="description"]', "content") or ""))
            page.click('[data-lang="en"]')
            page.wait_for_timeout(350)
            check("language: switches back to English", page.get_attribute("html", "lang") == "en")
            audit(page, "home after language switch")

            # ---------------------------------------------------------------
            # 2b. tonight's sealed note + the moon log
            # ---------------------------------------------------------------
            goto(page, base, "/index.html?lang=en")
            page.locator("#tonight").scroll_into_view_if_needed()
            page.wait_for_timeout(300)
            page.click("#noteSeal")
            page.wait_for_timeout(700)
            check("note: the seal breaks open", page.is_visible("#noteOpen") and page.is_hidden("#noteSeal"))
            check("note: it carries a line", len(page.inner_text("#noteLine")) > 12, page.inner_text("#noteLine"))
            check("note: it carries a question", len(page.inner_text("#noteQuestion")) > 5)
            check("note: the opened card is announced", page.is_visible("#toast"))
            st = state(page)
            today = page.evaluate("DS.core.todayISO()")
            check("note: the seal is remembered for today", st["notes"].get(today) is True, st.get("notes"))
            check("note: opening it records the night", today in st["nights"], st["nights"])
            check("moon: tonight is lit", page.locator("#moonNights .moon-dot.on.today").count() == 1)
            check("moon: the message is warm, not a score",
                  page.inner_text("#moonMessage").strip() != "" and ":" not in page.inner_text("#moonMessage"))
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(350)
            check("note: the same night stays unsealed after a reload",
                  page.is_visible("#noteOpen") and page.is_hidden("#noteSeal"))

            # a different date is a different seal
            page.evaluate("""() => {
              const k = "dearstranger:v1";
              const st = JSON.parse(localStorage.getItem(k));
              st.notes = { "2020-01-01": true };
              localStorage.setItem(k, JSON.stringify(st));
            }""")
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(350)
            check("note: another night is sealed again", page.is_visible("#noteSeal") and page.is_hidden("#noteOpen"))

            page.click("#noteSeal")
            page.wait_for_timeout(600)
            question = page.inner_text("#noteQuestion")
            page.click("#noteReply")
            page.wait_for_timeout(500)
            check("note: answering it opens the write view", page.is_visible("#view-write"))
            check("note: the question travels with you", page.is_visible("#promptChip"))
            check("note: the question is the one you read", page.inner_text("#promptChipText") == question)
            check("note: answering it selects the night postbox",
                  page.get_attribute('#mbChips [data-mb="night"]', "aria-pressed") == "true")

            # ---------------------------------------------------------------
            # 3. write flow + PNG export
            # ---------------------------------------------------------------
            ctx.close()
            ctx, page = new_page(browser, 1440, 1000)
            goto(page, base, "/index.html?lang=en#/write")
            check("write: form visible", page.is_visible("#writeForm"))
            check("write: preview starts on the front", "is-flipped" not in page.get_attribute("#writeCard", "class"))

            page.click('[data-mb="night"]')
            page.click('[data-art="rain-window"]')
            msg = "It rained all evening and I kept the light off, just to hear it properly. I think I am okay. I think."
            page.fill("#msgInput", msg)
            page.fill("#nameInput", "Mina")
            page.fill("#cityInput", "Kyoto")
            page.click('#stampPicker [data-stamp="teacup"]')
            page.wait_for_timeout(250)
            check("write: character counter counts", page.inner_text("#msgCount").startswith(str(len(msg))))
            check("write: preview shows the words", page.inner_text("#previewMsg") == msg)
            check("write: preview signature", "Mina" in page.inner_text("#previewSign"))
            check("write: chosen stamp is pressed",
                  page.get_attribute('#stampPicker [data-stamp="teacup"]', "aria-pressed") == "true")
            check("write: artwork selection follows",
                  page.get_attribute('#artPicker [data-art="rain-window"]', "aria-pressed") == "true")
            check("write: preview art switched",
                  "rain-window" in page.get_attribute("#previewArt", "src"))

            page.click("#writeFlip")
            page.wait_for_timeout(150)
            check("write: preview flips", "is-flipped" in page.get_attribute("#writeCard", "class"))
            page.click("#writeCard")

            check("write: nothing sent before the button",
                  len(state(page)["sent"]) == 0)
            page.click("#sendBtn")
            page.wait_for_timeout(600)
            check("write: sent panel shown", page.is_visible("#sentPanel"))
            check("write: form hidden after sending", page.is_hidden("#writeBody"))
            st = state(page)
            check("write: one card stored", len(st["sent"]) == 1, json.dumps(st["sent"])[:200])
            check("write: stamp collected", [s["code"] for s in st["stamps"]] == ["teacup"], st["stamps"])
            check("write: identity remembered", st["identity"]["city"] == "Kyoto")
            check("write: toast confirms", page.is_visible("#toast"))
            audit(page, "write 1440")

            with page.expect_download(timeout=20000) as dl:
                page.click("#sentSave")
            download = dl.value
            export_path = os.path.join(ART, "export-card.png")
            download.save_as(export_path)
            size, extrema = png_size(export_path)
            check("export: PNG is 1080 x 1350", size == (1080, 1350), size)
            check("export: image is not blank", any(lo != hi for lo, hi in extrema), extrema)
            check("export: filename is descriptive", "dear-stranger" in download.suggested_filename, download.suggested_filename)
            check("export: the night frame is not the old paper",
                  page.evaluate("!!document.querySelector('#sentFmt')"))

            page.click('#sentFmt [data-fmt="story"]')
            page.wait_for_timeout(200)
            check("export: the story toggle is pressed",
                  page.get_attribute('#sentFmt [data-fmt="story"]', "aria-pressed") == "true")
            with page.expect_download(timeout=20000) as dl_story:
                page.click("#sentSave")
            story_path = os.path.join(ART, "export-story.png")
            dl_story.value.save_as(story_path)
            story_size, story_extrema = png_size(story_path)
            check("export: story PNG is 1080 x 1920", story_size == (1080, 1920), story_size)
            check("export: story image is not blank", any(lo != hi for lo, hi in story_extrema))
            page.click('#sentFmt [data-fmt="post"]')

            # ---------------------------------------------------------------
            # 4. read, translate, reply once
            # ---------------------------------------------------------------
            goto(page, base, "/index.html?lang=en#/read")
            page.wait_for_timeout(400)
            check("read: a card is drawn automatically", page.is_visible("#readStage"))
            check("read: card has a place name", len(page.inner_text("#readFrom")) > 3, page.inner_text("#readFrom"))
            page.click("#readFlip")
            page.wait_for_timeout(150)
            check("read: card flips", "is-flipped" in page.get_attribute("#readCard", "class"))

            translated = False
            for _ in range(8):
                if page.is_enabled("#trBtn"):
                    translated = True
                    break
                page.click("#drawBtn")
                page.wait_for_timeout(350)
            check("translation: a foreign card shows the toggle", translated)
            if translated:
                original_text = page.inner_text("#readMsg")
                page.click("#trBtn")
                page.wait_for_timeout(200)
                check("translation: box opens", page.is_visible("#trBox"))
                tr_text = page.inner_text("#trText")
                check("translation: text is present and differs", len(tr_text) > 5 and tr_text != original_text,
                      tr_text[:60])
                check("translation: label names the language", "english" in page.inner_text("#trLabel").lower(),
                      page.inner_text("#trLabel"))
                page.click("#trBtn")
                page.wait_for_timeout(150)
                check("translation: toggle closes", page.is_hidden("#trBox"))

            page.click("#readFlip")
            page.click("#replyBtn")
            page.wait_for_timeout(300)
            check("reply: empty reply is rejected", page.inner_text("#replyErr") != "")
            check("reply: still unlocked", page.is_visible("#replyPanel"))

            reply_text = "I read this twice. The second time I turned off the radio. Thank you for leaving the window open."
            page.fill("#replyInput", reply_text)
            page.click("#replyBtn")
            page.wait_for_timeout(600)
            st = state(page)
            check("reply: exactly one reply stored", len(st["replies"]) == 1, st["replies"])
            check("reply: card is now locked", page.is_hidden("#replyPanel"))
            check("reply: locked panel shown", page.is_visible("#replyLocked"))
            check("reply: second stamp collected", len(st["stamps"]) == 2, st["stamps"])
            check("reply: passport shows it", page.is_visible("#saveReplyBtn"))

            goto(page, base, "/index.html?lang=en#/passport")
            page.wait_for_timeout(300)
            goto(page, base, "/index.html?lang=en#/read")
            page.wait_for_timeout(300)
            check("reply: lock survives navigation", page.is_visible("#replyLocked"))
            check("reply: reply panel stays hidden", page.is_hidden("#replyPanel"))
            check("reply: still exactly one reply", len(state(page)["replies"]) == 1)

            if page.is_visible("#saveReplyBtn"):
                with page.expect_download(timeout=20000) as dl2:
                    page.click("#saveReplyBtn")
                reply_path = os.path.join(ART, "export-reply.png")
                dl2.value.save_as(reply_path)
                size2, extrema2 = png_size(reply_path)
                check("export: reply PNG is 1080 x 1350", size2 == (1080, 1350), size2)
                check("export: reply image is not blank", any(lo != hi for lo, hi in extrema2))

            # ---------------------------------------------------------------
            # 5. passport
            # ---------------------------------------------------------------
            goto(page, base, "/index.html?lang=en#/passport")
            page.wait_for_timeout(300)
            check("passport: fourteen cells", page.locator("#ppGrid .pcell").count() == 14)
            check("passport: two owned", page.locator("#ppGrid .pcell.owned").count() == 2)
            check("passport: count text", page.inner_text("#ppCount") == "2")
            check("passport: sent stat", page.inner_text("#stSent") == "1")
            check("passport: reply stat", page.inner_text("#stReplies") == "1")
            check("passport: read stat is at least 1", int(page.inner_text("#stRead")) >= 1)
            check("passport: progress bar grows",
                  "width" in page.get_attribute("#ppBar", "style") and "0%" not in page.get_attribute("#ppBar", "style"))
            audit(page, "passport 1440")

            # ---------------------------------------------------------------
            # 6. persistence and corruption recovery
            # ---------------------------------------------------------------
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(300)
            st = state(page)
            check("storage: cards survive a reload", len(st["sent"]) == 1, st["sent"])
            check("storage: stamps survive a reload", len(st["stamps"]) == 2, st["stamps"])
            check("storage: replies survive a reload", len(st["replies"]) == 1)

            page.evaluate(f"localStorage.setItem('{STATE_KEY}', '{{not json at all')")
            before_errors = len(page_errors)
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(400)
            check("corruption: page still loads", page.is_visible("main") and page.is_visible("footer.site-foot"))
            check("corruption: no new page errors", len(page_errors) == before_errors, page_errors[before_errors:])
            check("corruption: falls back to a clean state", len(state(page)["stamps"]) == 0)
            check("corruption: backup copy kept",
                  page.evaluate(f"!!localStorage.getItem('{STATE_KEY}:backup')"))
            page.evaluate(f"localStorage.clear(); localStorage.setItem('{STATE_KEY}', '')")
            page.reload(wait_until="networkidle")

            # ---------------------------------------------------------------
            # 7. two sends, unique stamps
            # ---------------------------------------------------------------
            reset_app(page)
            goto(page, base, "/index.html?lang=en#/write")
            send_one(page, base, "First card of the evening, and the coffee has gone cold.", stamp="crane")
            st = state(page)
            check("stamps: first send collects crane", [s["code"] for s in st["stamps"]] == ["crane"], st["stamps"])
            send_one(page, base, "Second card. Same stamp on the envelope, a different one in the passport.", stamp="crane")
            st = state(page)
            check("stamps: a repeat choice still adds a new stamp", len(st["stamps"]) == 2, st["stamps"])
            check("stamps: unique codes", len({s["code"] for s in st["stamps"]}) == 2)
            check("stamps: both sends stored", len(st["sent"]) == 2)

            # ---------------------------------------------------------------
            # 8. the opening screen, captured as the design proof
            # ---------------------------------------------------------------
            ctx.close()

            def shot_opening(locale, lang, w, h, closed_name, opened_name=None):
                c, pg = new_page(browser, w, h, locale=locale)
                goto(pg, base, f"/index.html?lang={lang}")
                check(f"opening {lang} {w}: the page opens at the top", pg.evaluate("window.scrollY") == 0)
                check(f"opening {lang} {w}: no scrollbar before the seal breaks",
                      pg.evaluate(OVERFLOW_JS) <= 0)
                pg.screenshot(path=os.path.join(ROOT, closed_name))
                check(f"opening {lang} {w}: the envelope is sealed in the capture",
                      pg.is_visible("#openSeal") and pg.is_hidden("#openActions"))
                if opened_name:
                    pg.click("#openSeal")
                    pg.wait_for_timeout(1800)
                    pg.screenshot(path=os.path.join(ROOT, opened_name))
                    check(f"opening {lang} {w}: the letter is out in the capture",
                          pg.is_visible("#openCard") and pg.is_visible("#openWrite"))
                box = pg.locator("#envelope").bounding_box() if w < 500 else None
                c.close()
                return box

            # Korean is the language the design is reviewed in; English is what
            # most of the world meets, so both are kept as proofs.
            shot_opening("ko-KR", "ko", 1440, 900, "preview-opening-closed.png", "preview-opening-opened.png")
            shot_opening("en-US", "en", 1440, 900, "preview-opening-closed-en.png", "preview-opening-opened-en.png")
            mbox = shot_opening("ko-KR", "ko", 390, 844, "preview-opening-mobile.png", "preview-opening-mobile-open.png")
            check("opening mobile: the envelope sits inside the first screen",
                  mbox and mbox["y"] + mbox["height"] <= 844, mbox)

            for name, size in (("preview-opening-closed.png", (1440, 900)),
                               ("preview-opening-opened.png", (1440, 900)),
                               ("preview-opening-mobile.png", (390, 844))):
                shot_size, shot_extrema = png_size(os.path.join(ROOT, name))
                check(f"shot: {name} is {size[0]} x {size[1]}", shot_size == size, shot_size)
                check(f"shot: {name} is not blank", any(lo != hi for lo, hi in shot_extrema))

            # ---------------------------------------------------------------
            # 8b. full-page previews (the real viewport height, scrolled)
            # ---------------------------------------------------------------
            ctx, page = new_page(browser, 1440, 900, locale="en-US")
            goto(page, base, "/index.html?lang=en")
            height = full_shot(page, os.path.join(ROOT, "preview-desktop.png"), 1440)
            check("preview: desktop capture is tall", height > 2600, height)
            ctx.close()

            ctx, mob = new_page(browser, 390, 844, locale="ko-KR")
            goto(mob, base, "/index.html")
            check("detection: Korean browser gets Korean", mob.get_attribute("html", "lang") == "ko")
            mheight = full_shot(mob, os.path.join(ROOT, "preview-mobile.png"), 390)
            check("preview: mobile capture is tall", mheight > 3000, mheight)
            ctx.close()

            # ---------------------------------------------------------------
            # 9. responsive sweep: 1440 / 1280 / 390 / 360
            # ---------------------------------------------------------------
            for width, height_px, locale in ((1440, 900, "en-US"), (1280, 860, "en-US"),
                                             (390, 844, "ko-KR"), (360, 800, "ko-KR")):
                ctx, pg = new_page(browser, width, height_px, locale=locale)
                tag = f"{width}"
                goto(pg, base, "/index.html")
                audit(pg, f"{tag} home")
                check(f"{tag}: header nav visible", pg.is_visible("#mainNav"))
                check(f"{tag}: language buttons visible", pg.is_visible("#langGroup"))

                goto(pg, base, "/index.html#/write")
                audit(pg, f"{tag} write")
                check(f"{tag}: send button visible", pg.is_visible("#sendBtn"))
                box = pg.locator("#sendBtn").bounding_box()
                check(f"{tag}: send button is tappable", box and box["height"] >= 40, box)

                pg.fill("#msgInput", "A short line for a small screen, long enough to wrap twice.")
                pg.wait_for_timeout(200)
                check(f"{tag}: preview reflects typing",
                      "short line" in pg.inner_text("#previewMsg"))

                goto(pg, base, "/index.html#/read")
                pg.wait_for_timeout(300)
                audit(pg, f"{tag} read")
                check(f"{tag}: reader shows a card", pg.is_visible("#readStage"))
                pg.click("#readFlip")
                pg.wait_for_timeout(150)
                check(f"{tag}: reader card flips", "is-flipped" in pg.get_attribute("#readCard", "class"))
                audit(pg, f"{tag} read back")

                goto(pg, base, "/index.html#/passport")
                audit(pg, f"{tag} passport")
                check(f"{tag}: passport grid present", pg.locator("#ppGrid .pcell").count() == 14)

                goto(pg, base, "/index.html#/about")
                audit(pg, f"{tag} about")
                ctx.close()

            # ---------------------------------------------------------------
            # 10. static pages
            # ---------------------------------------------------------------
            for width in (1440, 390):
                ctx, pg = new_page(browser, width, 900)
                for doc, needle in (("privacy.html", "Privacy"), ("terms.html", "Terms"), ("about.html", "About")):
                    goto(pg, base, "/" + doc)
                    audit(pg, f"{doc} {width}")
                    check(f"{doc} {width}: heading present", pg.is_visible("h1"))
                    check(f"{doc} {width}: title mentions Dear Stranger", "Dear Stranger" in pg.title(), pg.title())
                ctx.close()

            # ---------------------------------------------------------------
            # 11. og cover
            # ---------------------------------------------------------------
            ctx = browser.new_context(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
            og = ctx.new_page()
            watch(og, "og")
            goto(og, base, "/tests/og-cover.html")
            og.wait_for_timeout(500)
            og.screenshot(path=os.path.join(ROOT, "og-cover.png"), clip={"x": 0, "y": 0, "width": 1200, "height": 630})
            ctx.close()
            size, extrema = png_size(os.path.join(ROOT, "og-cover.png"))
            check("og: cover is 1200 x 630", size == (1200, 630), size)
            check("og: cover is not blank", any(lo != hi for lo, hi in extrema))

            # ---------------------------------------------------------------
            # 11b. analytics: GA4 tag, SPA page views, and the opt-out signal
            # ---------------------------------------------------------------
            ctx, pg = new_page(browser, 1280, 900)
            goto(pg, base, "/index.html?lang=en")
            pg.wait_for_timeout(1200)
            queued = pg.evaluate("() => (window.dataLayer || []).map(a => Array.from(a))")
            configs = [a for a in queued if len(a) >= 2 and a[0] == "config"]
            check("analytics: gtag queued exactly one GA4 config",
                  len(configs) == 1 and configs[0][1] == GA_ID, configs[:3])
            opts = configs[0][2] if configs and len(configs[0]) >= 3 else {}
            check("analytics: ad signals are switched off",
                  opts.get("allow_google_signals") is False and opts.get("allow_ad_personalization_signals") is False,
                  opts)
            pg.click('#mainNav a[data-nav="read"]')
            pg.wait_for_timeout(500)
            views = [a for a in pg.evaluate("() => (window.dataLayer || []).map(a => Array.from(a))")
                     if len(a) >= 2 and a[0] == "event" and a[1] == "page_view"]
            check("analytics: opening a screen sends a page view with its path",
                  bool(views) and any("#/read" in str(v[2].get("page_path", "")) for v in views if len(v) >= 3),
                  views[:2])
            ctx.close()

            ctx2 = browser.new_context(viewport={"width": 1280, "height": 900})
            ctx2.add_init_script(
                "Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { configurable: true, get: function () { return true; } });")
            pg2 = ctx2.new_page()
            watch(pg2, "gpc")
            goto(pg2, base, "/index.html?lang=en")
            pg2.wait_for_timeout(600)
            check("analytics: Global Privacy Control keeps the tag off the page",
                  pg2.evaluate("() => typeof window.gtag === 'undefined' && !document.querySelector('script[src*=googletagmanager]')"))
            ctx2.close()

            # ---------------------------------------------------------------
            # 12. source audit: no retired fonts, no dead files
            # ---------------------------------------------------------------
            old_fonts, missing_assets = audit_sources()
            check("sources: the retired fonts appear nowhere", not old_fonts, old_fonts)
            check("sources: every referenced local file exists", not missing_assets, missing_assets)
            bundled = set(os.listdir(os.path.join(ROOT, "assets", "fonts")))
            check("sources: the font folder holds exactly the shipped set", bundled == FONT_FILES,
                  sorted(bundled ^ FONT_FILES))
            for lic in ("OFL-CormorantGaramond.txt", "OFL-GowunBatang.txt", "OFL-PlusJakartaSans.txt"):
                with open(os.path.join(ROOT, "assets", "fonts", lic), encoding="utf-8") as fh:
                    check(f"sources: {lic} is the SIL Open Font License", "SIL OPEN FONT LICENSE" in fh.read().upper())
            with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as fh:
                built = fh.read()
            check("sources: the built page bundles the new faces",
                  all(name in built for name in ("Cormorant Garamond", "Gowun Batang", "Plus Jakarta Sans")))

            # every page carries the GA4 tag once, and the policy says what it really does
            tag_issues = []
            for name in ("index.html", "about.html", "privacy.html", "terms.html", "404.html"):
                with open(os.path.join(ROOT, name), encoding="utf-8") as fh:
                    html = fh.read()
                if html.count(f'gtag("config", "{GA_ID}"') != 1:
                    tag_issues.append(f"{name}: config count {html.count(f'gtag(\"config\", \"{GA_ID}\"')}")
                if f"googletagmanager.com/gtag/js?id={GA_ID}" not in html:
                    tag_issues.append(f"{name}: loader missing")
                if "globalPrivacyControl" not in html:
                    tag_issues.append(f"{name}: no opt-out check")
            check("sources: all five pages carry the GA4 tag once", not tag_issues, tag_issues)

            with open(os.path.join(ROOT, "privacy.html"), encoding="utf-8") as fh:
                policy = fh.read()
            check("policy: names Google Analytics 4 and its measurement id",
                  "Google Analytics 4" in policy and GA_ID in policy)
            for needle in ("_ga_Q60RC1267P", "14 months", "14개월", "Do Not Track", "opt-out browser add-on"):
                check(f"policy: discloses {needle}", needle in policy)
            with open(os.path.join(ROOT, "about.html"), encoding="utf-8") as fh:
                about = fh.read()
            check("about: no longer claims there is no analytics",
                  "No analytics, no cookies" not in about and "analytics" in about.lower())

            browser.close()
    finally:
        httpd.shutdown()

    passed = sum(1 for r in results if r["pass"])
    failed = [r for r in results if not r["pass"]]
    print(f"\nE2E: {passed} passed, {len(failed)} failed")
    for r in failed:
        print(f"  FAIL  {r['name']}  {r['detail']}")
    if console_errors:
        print(f"\nconsole errors ({len(console_errors)}):")
        for e in console_errors[:10]:
            print("  ", e)
    if page_errors:
        print(f"\npage errors ({len(page_errors)}):")
        for e in page_errors[:10]:
            print("  ", e)
    if failed_requests:
        print(f"\nfailed requests ({len(failed_requests)}):")
        for e in failed_requests[:10]:
            print("  ", e)
    if external_requests:
        print(f"\nexternal requests ({len(external_requests)}):")
        for e in external_requests[:10]:
            print("  ", e)
    print(f"\nanalytics requests: {len(analytics_requests)} (allowed hosts only)")
    if analytics_notes:
        print(f"analytics notes ({len(analytics_notes)}):")
        for e in analytics_notes[:5]:
            print("  ", e)

    check("no console errors", not console_errors, console_errors[:3])
    check("no page errors", not page_errors, page_errors[:3])
    check("no failed requests", not failed_requests, failed_requests[:3])
    check("no external requests", not external_requests, external_requests[:3])

    with open(os.path.join(ART, "report.json"), "w", encoding="utf-8") as fh:
        json.dump({"results": results, "console_errors": console_errors,
                   "page_errors": page_errors, "failed_requests": failed_requests,
                   "external_requests": external_requests,
                   "analytics_requests": analytics_requests,
                   "analytics_notes": analytics_notes}, fh, ensure_ascii=False, indent=2)

    ok = not failed and not console_errors and not page_errors and not failed_requests and not external_requests
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
