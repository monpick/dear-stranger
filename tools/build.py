#!/usr/bin/env python3
"""Concatenate src/ into a single, dependency-free index.html.

Usage: python3 tools/build.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"


def read(name: str) -> str:
    return (SRC / name).read_text(encoding="utf-8")


def main() -> None:
    shell = read("shell.html")
    data = "\n".join(read(n) for n in ("stamps.js", "i18n.js", "notes.js", "seeds.js"))
    out = (
        shell.replace("@@CSS@@", read("styles.css"))
        .replace("@@MARKUP@@", read("markup.html"))
        .replace("@@DATA@@", data)
        .replace("@@APP@@", read("app.js"))
    )
    target = ROOT / "index.html"
    target.write_text(out, encoding="utf-8")
    print(f"built {target} ({len(out.encode('utf-8'))/1024:.1f} KB)")


if __name__ == "__main__":
    main()
