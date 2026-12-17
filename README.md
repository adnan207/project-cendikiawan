# Perpustakaan Cendikiawan

Aplikasi web terpadu **Perpustakaan Cendikiawan** yang mengintegrasikan materi *Pemrograman Desain Web* (Pertemuan 1–16), Kisi-Kisi UTS, *Buku Ajar Pemrograman Web 1*, dan *Buku Pemrograman Web Dasar untuk Pemula* karya Dendy Kurniawan.

## Struktur Folder

```text
project cendikiawan/
├── css/
│   └── style.css                 Token warna selaras logo, mode gelap, hover zoom, CSS Grid & tabel
├── data/
│   ├── buku.json                 Katalog 12 buku lokal untuk Fetch API
│   └── ebook-gratis.json         6.893 ebook Perpus.org + field cover (scripts/scrape_perpus.py)
├── scripts/
│   └── scrape_perpus.py          Scraper endpoint publik GET perpus.org/api/get/ebook/list
├── img/
│   ├── covers/bk-*.jpg           Sampul asli 12 buku koleksi lokal
│   └── logo-cendikiawan.png      Logo resmi Perpustakaan Cendikiawan
├── js/
│   ├── api.js                    Wrapper Fetch asinkron (data/buku.json & Open Library API)
│   └── app.js                    State-render controller, validasi form, event delegation, localStorage
├── vendor/bootstrap/             Bootstrap 5.3.3 ter-commit (css/js) agar deploy statis tetap jalan tanpa build
├── .gitignore
├── index.html                    Halaman utama semantik + Bootstrap 5.3.3 lokal
├── package.json                  Konfigurasi npm (bootstrap@5.3.3 & script serve)
├── wireframe.html                Wireframe low-fidelity grayscale (Pertemuan 2)
└── README.md
```

## Ringkasan Materi yang Diimplementasikan

- **P1 & P9–P11 (Setup & npm)**: Dependensi lokal `bootstrap@5.3.3` via `npm`, pemisahan folder bersih, `.gitignore` mengabaikan `node_modules/`.
- **P2 (UI/UX & Wireframing)**: Skema warna selaras logo resmi (`#003866`, `#00508C`, `#F8FAFC`), skala tipografi `rem`, target sentuh minimum `44px × 44px`, dan halaman [wireframe.html](wireframe.html).
- **P3 & Buku Web 1 (HTML5 Semantik)**: Skip-link (`visually-hidden-focusable`), `<header>`, `<nav>`, satu `<main>`, satu `<h1>` berurutan ke `<h2>`/`<h3>`, `<figure>`/`<figcaption>`, `<fieldset>`/`<legend>`, dan `<table>` semantik (`<caption>`, `<thead>`, `<tbody>`, `<tfoot>`, `scope`, `colspan`).
- **P4–P5 & Buku Dendy (CSS3 & Responsif)**: `* { box-sizing: border-box; }`, hover zoom sampul buku, zebra striping `nth-child`, Mode Gelap (`[data-bs-theme="dark"]` & `.dark`), serta Mobile-First CSS Grid (`1` -> `2` -> `3` kolom).
- **P6–P7 & Kisi UTS (JS DOM & Validasi)**: Penghitung kehadiran & bookmark persisten (`localStorage`), filter/pencarian/urutan di memori (`filter`, `includes`, `sort`), validasi ganda (`novalidate`, `preventDefault`, `.value.trim()`, regex email) yang error-nya hilang otomatis saat `input`.
- **P9–P10 (Komponen Bootstrap 5.3.3)**: Sticky Navbar, Hero Carousel 3 slide dengan sampul asli, Carousel Catatan Kurasi Koleksi, Grid kartu `col-12 col-md-6 col-lg-4 h-100`, Modal Peminjaman dinamis (`#modalPinjam`), Modal Detail (`#modalDetail`), Offcanvas `Rak Saya`, Toast notifikasi, dan Accordion FAQ.
- **P11–P12 (Fetch API & State)**: Mengambil `data/buku.json` via `async`/`await` + `try`/`catch` + 3 state antarmuka (Loading, Error + tombol Muat Ulang, Empty state), event delegation (`.closest()`), dan integrasi **Open Library Search API** berfilter scan fisik (`has_fulltext=true` & `ia`).

## Cara Menjalankan Proyek

Karena `fetch()` ke `data/buku.json` membutuhkan protokol HTTP (tidak berjalan melalui `file://`), jalankan server lokal dari folder proyek:

```bash
npm install
npm start
```

Atau jalankan server HTTP Python bawaan:

```bash
python -m http.server 8080
```

Lalu buka `http://localhost:3000` (untuk `npm start`) atau `http://localhost:8080` di browser.

## Catatan Desain & Verifikasi

- Seluruh aset visual (`img/covers/*.jpg`, `img/logo-cendikiawan.png`) dan library CSS/JS (`vendor/bootstrap/`, salinan ter-commit dari `bootstrap@5.3.3`) bersifat lokal sehingga fitur katalog inti tetap berjalan 100% saat offline dan saat deploy statis (mis. Vercel) tanpa tahap build. Jangan rujuk `node_modules/` dari HTML — folder itu di-gitignore dan tidak ikut ter-deploy.
- Bagian **Arsip Global** menghubungi `https://openlibrary.org/search.json` dengan batas waktu 9,5 detik dan menampilkan peringatan ramah jika koneksi internet sedang terputus.
- Bagian **Ebook Gratis** membaca file terpisah `data/ebook-gratis.json`: `scripts/scrape_perpus.py` mengambil record dari endpoint publik `GET https://www.perpus.org/api/get/ebook/list` (yang dimuat halaman <https://www.perpus.org/ebook-gratis>). Setiap entri dilengkapi field `cover` dari pola `og:image` halaman detail perpus.org (`https://image-v2.free-ebook.my.id/sketch/{slug}/{slug}-min.jpg?v=23`); entri yang memang tidak punya cover di sumber otomatis jatuh ke monogram judul di UI. Pencarian, filter kategori, dan pemuatan bertahap 24 kartu; tautan membuka halaman baca di Perpus.org. Perbarui data dengan `python scripts/scrape_perpus.py`.
