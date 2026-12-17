const URL_KATALOG_LOKAL = "data/buku.json";
const URL_OPEN_LIBRARY = "https://openlibrary.org/search.json";

const COVER_ID_DIABAIKAN = new Set([10453339, 6258785, 6044129, 5729851]);

async function ambilKatalogBuku(url = URL_KATALOG_LOKAL) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} (${response.statusText || "Gagal memuat katalog"})`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Format data katalog tidak valid (harus berupa array JSON).");
  }
  return data;
}

function petakanDokumenOpenLibrary(doc) {
  return {
    key: doc.key || "",
    judul: doc.title || "Judul tidak tersedia",
    penulis: Array.isArray(doc.author_name) && doc.author_name.length > 0
      ? doc.author_name.slice(0, 2).join(", ")
      : "Penulis tidak tercatat",
    tahun: doc.first_publish_year || "Tidak tercatat",
    edisi: doc.edition_count || 1,
    coverUrl: doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg?default=false`
      : "",
    tautan: doc.key ? `https://openlibrary.org${doc.key}` : "https://openlibrary.org"
  };
}

async function cariOpenLibrary(query, limit = 6) {
  const kata = (query || "").trim();
  if (!kata) {
    return [];
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9500);

  try {
    const queryParamKey = kata.toLowerCase() === "indonesia" ? "title" : "q";
    const paramsUtama = new URLSearchParams({
      [queryParamKey]: kata,
      has_fulltext: "true",
      limit: "24",
      fields: "key,title,author_name,first_publish_year,edition_count,cover_i,ia"
    });

    const respUtama = await fetch(`${URL_OPEN_LIBRARY}?${paramsUtama.toString()}`, {
      signal: controller.signal
    });

    if (!respUtama.ok) {
      throw new Error(`Open Library HTTP ${respUtama.status}`);
    }

    const payloadUtama = await respUtama.json();
    const docsUtama = Array.isArray(payloadUtama.docs) ? payloadUtama.docs : [];

    const terverifikasi = docsUtama.filter(
      (doc) =>
        Boolean(doc.cover_i) &&
        !COVER_ID_DIABAIKAN.has(Number(doc.cover_i)) &&
        Array.isArray(doc.ia) &&
        doc.ia.length > 0
    );

    const hasil = terverifikasi.slice(0, limit).map(petakanDokumenOpenLibrary);

    if (hasil.length < limit) {
      const paramsCadangan = new URLSearchParams({
        q: kata,
        limit: "24",
        fields: "key,title,author_name,first_publish_year,edition_count,cover_i"
      });
      const respCadangan = await fetch(`${URL_OPEN_LIBRARY}?${paramsCadangan.toString()}`, {
        signal: controller.signal
      });
      if (respCadangan.ok) {
        const payloadCadangan = await respCadangan.json();
        const docsCadangan = Array.isArray(payloadCadangan.docs) ? payloadCadangan.docs : [];
        const kunciSudahAda = new Set(hasil.map((h) => h.key));

        docsCadangan
          .filter(
            (doc) =>
              Boolean(doc.cover_i) &&
              !COVER_ID_DIABAIKAN.has(Number(doc.cover_i)) &&
              (doc.edition_count || 0) >= 3 &&
              !kunciSudahAda.has(doc.key || "")
          )
          .forEach((doc) => {
            if (hasil.length < limit) {
              hasil.push(petakanDokumenOpenLibrary(doc));
              kunciSudahAda.add(doc.key || "");
            }
          });
      }
    }

    return hasil;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Ebook gratis perpus.org tinggal di file yang sama dengan katalog lokal
// (scripts/scrape_perpus.py menggabungkannya ke data/buku.json), dibedakan
// lewat field "sumber": "perpus". Skemanya beda (tanpa cover/stok), jadi
// dirender di seksi terpisah oleh app.js.
async function ambilEbookGratis() {
  const data = await ambilKatalogBuku();
  return data.filter((buku) => buku.sumber === "perpus");
}

window.PerpusAPI = {
  ambilKatalogBuku,
  ambilEbookGratis,
  cariOpenLibrary
};
