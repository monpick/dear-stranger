#!/usr/bin/env python3
"""Export the stamps and postmark as standalone SVG files from the built app.

The app renders stamps from the same source strings, so the files on disk and
the stamps on screen can never drift apart.

Usage: python3 tools/export-svg.py
"""
import functools
import http.server
import os
import socketserver
import threading
from pathlib import Path

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/tmp/local-libs/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "stamps"


class Quiet(socketserver.TCPServer):
    allow_reuse_address = True


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = Quiet(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    port = httpd.server_address[1]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle")
        codes = page.evaluate("DS.STAMPS.map(s => s.code)")
        for code in codes:
            svg = page.evaluate("c => DS.stampSvg(c)", code)
            (OUT / f"{code}.svg").write_text(svg, encoding="utf-8")
            print("wrote", f"assets/stamps/{code}.svg", len(svg), "bytes")
        postmark = page.evaluate("""() => DS.postmarkSvg('2026.12.01', 'World Post')""")
        (ROOT / "assets" / "postmark.svg").write_text(postmark, encoding="utf-8")
        print("wrote assets/postmark.svg")
        browser.close()
    httpd.shutdown()


if __name__ == "__main__":
    main()
