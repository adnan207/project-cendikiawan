#!/usr/bin/env python3
"""Ambil daftar ebook gratis dari endpoint publik perpus.org ke data/ebook-gratis.json.

Sumber: halaman https://www.perpus.org/ebook-gratis memuat tabel DataTables
(serverSide: false) yang mengambil JSON dari GET /api/get/ebook/list.
Skrip ini mengambil endpoint yang sama, memvalidasi URL publik, lalu
menulisnya ke file JSON terpisah dari katalog lokal (data/buku.json).
Field "cover" dibangun dari pola og:image halaman detail perpus.org:
https://image-v2.free-ebook.my.id/sketch/{slug}/{slug}-min.jpg?v=23
(terverifikasi pada sampel halaman detail; entri tanpa cover di sumber
akan gagal dimuat di UI dan otomatis fallback ke monogram judul).
Jalankan ulang untuk menyegarkan data:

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
OUTPUT = Path(__file__).resolve().parent.parent / "data" / "ebook-gratis.json"
COVER_BASE = "https://image-v2.free-ebook.my.id/sketch"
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
        "perpusId": perpus_id,
        "judul": judul,
        "slug": slug,
        "kategori": str(row.get("scName") or "").strip() or kategori_slug,
        "kategoriSlug": kategori_slug,
        "tags": tags,
        "cover": f"{COVER_BASE}/{slug}/{slug}-min.jpg?v=23",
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
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(hasil, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"{len(rows)} record sumber -> {len(hasil)} ditulis ke {OUTPUT}")


if __name__ == "__main__":
    main()
