#!/usr/bin/env python3
"""Ambil daftar ebook gratis dari endpoint publik perpus.org ke data/buku.json.

Sumber: halaman https://www.perpus.org/ebook-gratis memuat tabel DataTables
(serverSide: false) yang mengambil JSON dari GET /api/get/ebook/list.
Skrip ini mengambil endpoint yang sama, memvalidasi URL publik, lalu
menggabungkannya ke data/buku.json bersama katalog lokal (field "sumber":
"lokal" untuk buku lama, "perpus" untuk ebook gratis). Jalankan ulang untuk menyegarkan data:

    pip install requests
    python scripts/scrape_perpus.py
"""
import ipaddress
import json
import socket
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests

PAGE_URL = "https://www.perpus.org/ebook-gratis"
API_URL = "https://www.perpus.org/api/get/ebook/list"
OUTPUT = Path(__file__).resolve().parent.parent / "data" / "buku.json"
USER_AGENT = "PerpustakaanCendikiawan-Script/1.0 (+https://www.perpus.org/ebook-gratis)"
STOP_STATUS_CODES = {401, 403, 429}
MAX_REDIRECTS = 5


def validate_public_url(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme not in {"https"}:
        raise ValueError("Only HTTPS URLs are allowed")
    if parsed.username or parsed.password or not parsed.hostname:
        raise ValueError("Credentials and missing hosts are not allowed")
    port = parsed.port or 443
    addresses = {r[4][0] for r in socket.getaddrinfo(parsed.hostname, port)}
    if not addresses or any(not ipaddress.ip_address(a).is_global for a in addresses):
        raise ValueError("Local and private-network destinations are blocked")
    return url


def fetch_json(url: str) -> dict:
    current = validate_public_url(url)
    headers = {"User-Agent": USER_AGENT, "Accept": "application/json",
               "Referer": PAGE_URL, "X-Requested-With": "XMLHttpRequest"}
    for _ in range(MAX_REDIRECTS + 1):
        current = validate_public_url(current)
        response = requests.get(current, headers=headers, timeout=60, allow_redirects=False)
        if response.status_code in STOP_STATUS_CODES:
            raise RuntimeError(f"Origin denied automated access: HTTP {response.status_code}")
        if response.is_redirect:
            location = response.headers.get("Location")
            response.close()
            if not location:
                raise ValueError("Redirect response has no Location header")
            current = urljoin(current, location)
            continue
        response.raise_for_status()
        return response.json()
    raise ValueError("Redirect limit exceeded")


def petakan(row: dict) -> dict | None:
    perpus_id = str(row.get("id") or "").strip()
    judul = str(row.get("title") or "").strip()
    slug = str(row.get("slug") or "").strip()
    kategori_slug = str(row.get("scSlug") or "").strip()
    if not (perpus_id and judul and slug and kategori_slug):
        return None
    tags = [
        {"name": str(t.get("name") or "").strip(), "slug": str(t.get("slug") or "").strip()}
        for t in (row.get("tags") or [])
        if str(t.get("name") or "").strip()
    ]
    return {
        "sumber": "perpus",
        "perpusId": perpus_id,
        "judul": judul,
        "slug": slug,
        "kategori": str(row.get("scName") or "").strip() or kategori_slug,
        "kategoriSlug": kategori_slug,
        "tags": tags,
        "url": f"https://www.perpus.org/{kategori_slug}/{slug}",
        "updatedAt": str(row.get("updated_at") or "").strip(),
    }


def main() -> None:
    payload = fetch_json(API_URL)
    rows = payload.get("data") if isinstance(payload, dict) else None
    if not isinstance(rows, list) or not rows:
        raise ValueError("Format respons tidak berisi array 'data'.")

    hasil = [item for row in rows if isinstance(row, dict) and (item := petakan(row))]
    hasil.sort(key=lambda b: (b["kategori"].lower(), b["judul"].lower()))

    # Gabung ke buku.json: entri lokal lama dipertahankan apa adanya,
    # entri perpus lama diganti dengan hasil scrape terbaru.
    lokal: list[dict] = []
    if OUTPUT.exists():
        existing = json.loads(OUTPUT.read_text(encoding="utf-8"))
        if isinstance(existing, list):
            lokal = [b for b in existing if isinstance(b, dict) and b.get("sumber") != "perpus"]
    for buku in lokal:
        buku.setdefault("sumber", "lokal")

    gabungan = lokal + hasil
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(gabungan, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"{len(lokal)} lokal + {len(hasil)} perpus ({len(rows)} record sumber) -> {len(gabungan)} ditulis ke {OUTPUT}")


if __name__ == "__main__":
    main()
