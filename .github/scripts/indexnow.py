"""Notify IndexNow of canonical public pages after a GitHub Pages build."""
import argparse
import json
import re
import subprocess
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
HOST = "synaptikstudio.fr"
BASE = "https://" + HOST


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--all", action="store_true", help="Notify all sitemap URLs")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    urls = sorted({el.text for el in ET.parse(ROOT / "sitemap.xml").findall(
        "{http://www.sitemaps.org/schemas/sitemap/0.9}url/{http://www.sitemaps.org/schemas/sitemap/0.9}loc"
    ) if el.text and urlsplit(el.text).netloc == HOST and el.text.startswith(BASE + "/")})
    keys = [p for p in ROOT.glob("*.txt") if re.fullmatch(r"[a-f0-9]{32}", p.stem)]
    if len(keys) != 1 or keys[0].read_text().strip() != keys[0].stem:
        raise SystemExit("IndexNow key file missing or invalid")
    key = keys[0].stem
    if not args.all:
        result = subprocess.run(["git", "diff", "--name-only", "HEAD^", "HEAD"], cwd=ROOT,
                                text=True, capture_output=True)
        if result.returncode:
            raise SystemExit("Previous commit unavailable; use --all for initial submission")
        changed = set(result.stdout.splitlines())
        urls = [url for url in urls if ((url.removeprefix(BASE + "/") + "index.html")
                in changed) or (url == BASE + "/" and "index.html" in changed)]
    if not urls:
        print("No changed canonical pages to notify.")
        return
    if args.dry_run:
        print("\n".join(urls))
        return
    key_url = BASE + "/" + key + ".txt"
    with urllib.request.urlopen(key_url, timeout=30) as response:
        if response.read().decode().strip() != key:
            raise SystemExit("Live key does not match; notification cancelled")
    payload = json.dumps({"host": HOST, "key": key, "keyLocation": key_url,
                          "urlList": urls}).encode()
    request = urllib.request.Request("https://api.indexnow.org/indexnow", data=payload,
                                     headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(request, timeout=30) as response:
        print(f"IndexNow HTTP {response.status}, {len(urls)} URL(s) notified")


if __name__ == "__main__":
    main()
