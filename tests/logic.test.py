#!/usr/bin/env python3
"""Dear Stranger — core logic tests.

Serves the folder on a random port, opens index.html in Chromium, and runs
tests/core-tests.js inside the page. No network access beyond localhost.

Usage: python3 tests/logic.test.py
"""
import functools
import http.server
import os
import socketserver
import sys
import threading

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/tmp/local-libs/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Quiet(socketserver.TCPServer):
    allow_reuse_address = True


def main() -> int:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = Quiet(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    port = httpd.server_address[1]

    page_errors = []
    console_errors = []
    passed = failed = 0
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page()
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on(
                "console",
                lambda m: console_errors.append(m.text)
                if m.type == "error" and "googletagmanager" not in m.text and "google-analytics" not in m.text
                else None,
            )
            page.goto(f"http://127.0.0.1:{port}/index.html?lang=en", wait_until="networkidle")
            page.add_script_tag(path=os.path.join(ROOT, "tests", "core-tests.js"))
            page.wait_for_function("window.DS_TEST !== undefined")
            report = page.evaluate("DS_TEST")
            for row in report["results"]:
                if not row["pass"]:
                    print(f"  FAIL  {row['name']}  {row.get('detail', '')}")
            passed, failed = report["pass"], report["fail"]
            browser.close()
    finally:
        httpd.shutdown()

    print(f"\ncore logic: {passed} passed, {failed} failed")
    if page_errors:
        print("page errors:", page_errors)
    if console_errors:
        print("console errors:", console_errors)
    return 0 if failed == 0 and not page_errors and not console_errors else 1


if __name__ == "__main__":
    sys.exit(main())
