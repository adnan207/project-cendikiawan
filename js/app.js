document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEYS = {
    tema: "pc_tema_gelap",
    favorit: "pc_buku_favorit",
    pinjaman: "pc_daftar_pinjaman",
    kunjungan: "pc_jumlah_kunjungan"
  };

  const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const state = {
    semuaBuku: [],
    kataKunci: "",
    kategori: "Semua",
    urutan: "judul-asc",
    hanyaTersedia: false,
    temaGelap: bacaStorage(STORAGE_KEYS.tema, false),
    favorit: bacaStorage(STORAGE_KEYS.favorit, []),
    pinjaman: bacaStorage(STORAGE_KEYS.pinjaman, []),
    kunjungan: Number(bacaStorage(STORAGE_KEYS.kunjungan, 1)) || 1,
    queryApiTerakhir: "web design",
    semuaEbook: [],
    kataKunciEbook: "",
    kategoriEbook: "Semua",
    jumlahEbookTampil: 24
  };

  const el = {
    btnTema: document.getElementById("btnTema"),
    badgeJumlahRak: document.getElementById("badgeJumlahRak"),
    statTotalBuku: document.getElementById("statTotalBuku"),
    statTersedia: document.getElementById("statTersedia"),
    statFavorit: document.getElementById("statFavorit"),
    statKunjungan: document.getElementById("statKunjungan"),
    btnCatatKunjungan: document.getElementById("btnCatatKunjungan"),

    inputCari: document.getElementById("inputCari"),
    selectKategori: document.getElementById("selectKategori"),
    selectUrut: document.getElementById("selectUrut"),
    cekTersedia: document.getElementById("cekTersedia"),
    btnRefreshKatalog: document.getElementById("btnRefreshKatalog"),
    btnCobaLagi: document.getElementById("btnCobaLagi"),
    btnResetFilter: document.getElementById("btnResetFilter"),

    loadingState: document.getElementById("loadingState"),
    errorState: document.getElementById("errorState"),
    errorMessage: document.getElementById("errorMessage"),
    emptyState: document.getElementById("emptyState"),
    daftarBuku: document.getElementById("daftarBuku"),
    direktoriRak: document.getElementById("direktoriRak"),

    formPinjam: document.getElementById("formPinjam"),
    pinjamNama: document.getElementById("pinjamNama"),
    pinjamEmail: document.getElementById("pinjamEmail"),
    pinjamBuku: document.getElementById("pinjamBuku"),
    pinjamInfoBadge: document.getElementById("pinjamInfoBadge"),
    pinjamDurasi: document.getElementById("pinjamDurasi"),
    modalPinjam: document.getElementById("modalPinjam"),

    modalDetailLabel: document.getElementById("modalDetailLabel"),
    detailBukuBody: document.getElementById("detailBukuBody"),

    listFavorit: document.getElementById("listFavorit"),
    listPinjaman: document.getElementById("listPinjaman"),
    btnHapusFavorit: document.getElementById("btnHapusFavorit"),
    btnHapusPinjaman: document.getElementById("btnHapusPinjaman"),

    formApiSearch: document.getElementById("formApiSearch"),
    inputApiCari: document.getElementById("inputApiCari"),
    topikCepatApi: document.getElementById("topikCepatApi"),
    apiLoading: document.getElementById("apiLoading"),
    apiError: document.getElementById("apiError"),
    apiErrorMsg: document.getElementById("apiErrorMsg"),
    btnApiRetry: document.getElementById("btnApiRetry"),
    apiResults: document.getElementById("apiResults"),

    statEbookGratis: document.getElementById("statEbookGratis"),
    inputEbookCari: document.getElementById("inputEbookCari"),
    selectEbookKategori: document.getElementById("selectEbookKategori"),
    ebookLoading: document.getElementById("ebookLoading"),
    ebookError: document.getElementById("ebookError"),
    ebookErrorMsg: document.getElementById("ebookErrorMsg"),
    ebookEmpty: document.getElementById("ebookEmpty"),
    daftarEbook: document.getElementById("daftarEbook"),
    btnEbookMore: document.getElementById("btnEbookMore"),
    ebookInfoTampil: document.getElementById("ebookInfoTampil"),
    btnRefreshEbook: document.getElementById("btnRefreshEbook"),
    btnEbookCobaLagi: document.getElementById("btnEbookCobaLagi"),

    formKontak: document.getElementById("formKontak"),
    kontakNama: document.getElementById("kontakNama"),
    kontakEmail: document.getElementById("kontakEmail"),
    kontakTopik: document.getElementById("kontakTopik"),
    kontakPesan: document.getElementById("kontakPesan"),
    kontakSetuju: document.getElementById("kontakSetuju"),
    alertKontak: document.getElementById("alertKontak"),

    toastNotifikasi: document.getElementById("toastNotifikasi"),
    toastBody: document.getElementById("toastBody")
  };

  function bacaStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function simpanStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
    }
  }

  function tampilkanToast(pesan) {
    el.toastBody.textContent = pesan;
    if (window.bootstrap && window.bootstrap.Toast) {
      window.bootstrap.Toast.getOrCreateInstance(el.toastNotifikasi).show();
    }
  }

  function terapkanTema() {
    const tema = state.temaGelap ? "dark" : "light";
    document.documentElement.setAttribute("data-bs-theme", tema);
    document.body.classList.toggle("dark", state.temaGelap);
    el.btnTema.textContent = state.temaGelap ? "Mode Terang" : "Mode Gelap";
    el.btnTema.setAttribute("aria-pressed", String(state.temaGelap));
  }

  function hitungStokTersisa(buku) {
    const sedangDipinjam = state.pinjaman.filter((item) => item.bukuId === buku.id).length;
    return Math.max(0, buku.stok - sedangDipinjam);
  }

  function formatRupiah(angka) {
    return `Rp${Number(angka || 0).toLocaleString("id-ID")}`;
  }

  function buatElemen(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function perbaruiStatistik() {
    const total = state.semuaBuku.length;
    const siapDipinjam = state.semuaBuku.filter((b) => hitungStokTersisa(b) > 0).length;

    el.statTotalBuku.textContent = String(total);
    el.statTersedia.textContent = String(siapDipinjam);
    el.statFavorit.textContent = String(state.favorit.length);
    el.statKunjungan.textContent = String(state.kunjungan);
    el.badgeJumlahRak.textContent = String(state.favorit.length + state.pinjaman.length);
  }

  function isiOpsiSelectPinjam() {
    el.pinjamBuku.innerHTML = "";
    state.semuaBuku.forEach((buku) => {
      const sisa = hitungStokTersisa(buku);
      const option = document.createElement("option");
      option.value = buku.id;
      option.textContent = `${buku.judul} (${sisa > 0 ? `Stok ${sisa}` : "Habis"})`;
      option.disabled = sisa === 0;
      el.pinjamBuku.appendChild(option);
    });
    perbaruiBadgeInfoPinjam();
  }

  function perbaruiBadgeInfoPinjam() {
    const dipilih = state.semuaBuku.find((b) => b.id === el.pinjamBuku.value);
    if (!dipilih) {
      el.pinjamInfoBadge.textContent = "Pilih buku tersedia";
      return;
    }
    const sisa = hitungStokTersisa(dipilih);
    el.pinjamInfoBadge.textContent = `Rak ${dipilih.rak} (Stok ${sisa})`;
  }

  function dapatkanBukuTersaring() {
    const query = state.kataKunci.trim().toLowerCase();

    const hasil = state.semuaBuku.filter((buku) => {
      const cocokTeks =
        !query ||
        buku.judul.toLowerCase().includes(query) ||
        buku.penulis.toLowerCase().includes(query) ||
        buku.kategori.toLowerCase().includes(query);

      const cocokKategori = state.kategori === "Semua" || buku.kategori === state.kategori;
      const cocokStok = !state.hanyaTersedia || hitungStokTersisa(buku) > 0;

      return cocokTeks && cocokKategori && cocokStok;
    });

    hasil.sort((a, b) => {
      if (state.urutan === "tahun-desc") return b.tahun - a.tahun;
      if (state.urutan === "stok-desc") return hitungStokTersisa(b) - hitungStokTersisa(a);
      return a.judul.localeCompare(b.judul, "id");
    });

    return hasil;
  }

  function renderKatalog() {
    const daftar = dapatkanBukuTersaring();
    el.daftarBuku.innerHTML = "";

    if (daftar.length === 0 && state.semuaBuku.length > 0) {
      el.emptyState.classList.remove("d-none");
      return;
    }
    el.emptyState.classList.add("d-none");

    const fragment = document.createDocumentFragment();

    daftar.forEach((buku) => {
      const sisa = hitungStokTersisa(buku);
      const isFavorit = state.favorit.includes(buku.id);

      const col = buatElemen("div", "col-12 col-md-6 col-lg-4");
      const card = buatElemen("article", "card h-100 book-card shadow-sm");

      const wrap = buatElemen("div", "img-zoom-wrap");
      const img = document.createElement("img");
      img.src = buku.cover;
      img.alt = `Sampul buku ${buku.judul}`;
      img.className = "book-cover";
      img.loading = "lazy";
      img.addEventListener("error", () => {
        wrap.innerHTML = "";
        const monogram = buatElemen("div", "api-cover-monogram", buku.judul.trim().slice(0, 2).toUpperCase());
        wrap.appendChild(monogram);
      });
      wrap.appendChild(img);

      const body = buatElemen("div", "card-body d-flex flex-column");

      const metaTop = buatElemen("div", "d-flex justify-content-between align-items-center gap-2 mb-2");
      metaTop.appendChild(buatElemen("span", "book-meta-category", buku.kategori));
      metaTop.appendChild(
        buatElemen(
          "span",
          sisa > 0 ? "badge text-bg-success" : "badge text-bg-danger",
          sisa > 0 ? `Tersedia (${sisa})` : "Sedang Dipinjam"
        )
      );

      const title = buatElemen("h3", "h5 editorial-serif card-title fw-bold mb-1", buku.judul);
      const author = buatElemen("p", "small text-body-secondary mb-2", `${buku.penulis}, ${buku.tahun}`);
      const desc = buatElemen("p", "card-text small flex-grow-1", buku.deskripsi);
      const rakInfo = buatElemen(
        "p",
        "small fw-semibold mb-3 text-body-secondary",
        `Rak ${buku.rak} (Denda ${formatRupiah(buku.nilaiDendaPerHari)}/hari)`
      );

      const actions = buatElemen("div", "d-flex flex-wrap gap-2 mt-auto");

      const btnDetail = buatElemen("button", "btn btn-outline-secondary btn-sm btn-detail touch-target", "Detail");
      btnDetail.type = "button";
      btnDetail.dataset.id = buku.id;
      btnDetail.setAttribute("data-bs-toggle", "modal");
      btnDetail.setAttribute("data-bs-target", "#modalDetail");

      const btnFav = buatElemen(
        "button",
        isFavorit
          ? "btn btn-dark btn-sm btn-favorit touch-target"
          : "btn btn-outline-secondary btn-sm btn-favorit touch-target",
        isFavorit ? "Tersimpan" : "Simpan"
      );
      btnFav.type = "button";
      btnFav.dataset.id = buku.id;
      btnFav.setAttribute("aria-pressed", String(isFavorit));

      const btnPinjam = buatElemen("button", "btn btn-primary btn-sm flex-grow-1 btn-pinjam touch-target", sisa > 0 ? "Pinjam Buku" : "Stok Habis");
      btnPinjam.type = "button";
      btnPinjam.dataset.id = buku.id;
      btnPinjam.dataset.judul = buku.judul;
      if (sisa > 0) {
        btnPinjam.setAttribute("data-bs-toggle", "modal");
        btnPinjam.setAttribute("data-bs-target", "#modalPinjam");
      } else {
        btnPinjam.disabled = true;
      }

      actions.append(btnDetail, btnFav, btnPinjam);
      body.append(metaTop, title, author, desc, rakInfo, actions);
      card.append(wrap, body);
      col.appendChild(card);
      fragment.appendChild(col);
    });

    el.daftarBuku.appendChild(fragment);
  }

  function renderRakSaya() {
    el.listFavorit.innerHTML = "";
    if (state.favorit.length === 0) {
      el.listFavorit.appendChild(buatElemen("li", "list-group-item text-body-secondary small px-0", "Belum ada buku yang disimpan."));
    } else {
      state.favorit.forEach((idBuku) => {
        const buku = state.semuaBuku.find((b) => b.id === idBuku);
        const li = buatElemen("li", "list-group-item px-0 d-flex justify-content-between align-items-center gap-2");
        const info = buatElemen("div");
        info.appendChild(buatElemen("div", "fw-semibold small", buku ? buku.judul : idBuku));
        info.appendChild(buatElemen("div", "text-body-secondary small", buku ? `Rak ${buku.rak}` : ""));

        const btnHapus = buatElemen("button", "btn btn-outline-danger btn-sm btn-hapus-fav", "Hapus");
        btnHapus.type = "button";
        btnHapus.dataset.id = idBuku;

        li.append(info, btnHapus);
        el.listFavorit.appendChild(li);
      });
    }

    el.listPinjaman.innerHTML = "";
    if (state.pinjaman.length === 0) {
      el.listPinjaman.appendChild(buatElemen("li", "list-group-item text-body-secondary small px-0", "Belum ada pinjaman aktif."));
    } else {
      state.pinjaman.forEach((pinjam) => {
        const li = buatElemen("li", "list-group-item px-0 d-flex justify-content-between align-items-start gap-2");
        const info = buatElemen("div");
        info.appendChild(buatElemen("div", "fw-semibold small", pinjam.judul));
        info.appendChild(
          buatElemen(
            "div",
            "text-body-secondary small",
            `${pinjam.nama} (${pinjam.durasi} hari, ${pinjam.tanggal})`
          )
        );

        const btnKembalikan = buatElemen("button", "btn btn-outline-success btn-sm btn-kembalikan", "Selesai");
        btnKembalikan.type = "button";
        btnKembalikan.dataset.idPinjam = pinjam.idPinjam;

        li.append(info, btnKembalikan);
        el.listPinjaman.appendChild(li);
      });
    }
  }

  async function muatKatalog() {
    el.loadingState.classList.remove("d-none");
    el.errorState.classList.add("d-none");
    el.errorState.classList.remove("d-flex");
    el.emptyState.classList.add("d-none");
    el.daftarBuku.innerHTML = "";

    try {
      const data = await window.PerpusAPI.ambilKatalogBuku();
      state.semuaBuku = data;
      isiOpsiSelectPinjam();
      perbaruiStatistik();
      renderKatalog();
      renderRakSaya();
    } catch (error) {
      el.errorMessage.textContent = error.message;
      el.errorState.classList.remove("d-none");
      el.errorState.classList.add("d-flex");
    } finally {
      el.loadingState.classList.add("d-none");
    }
  }

  function dapatkanEbookTersaring() {
    const query = state.kataKunciEbook.trim().toLowerCase();
    return state.semuaEbook.filter((buku) => {
      const cocokKategori = state.kategoriEbook === "Semua" || buku.kategori === state.kategoriEbook;
      const cocokTeks =
        !query ||
        buku.judul.toLowerCase().includes(query) ||
        buku.tags.some((tag) => tag.name.toLowerCase().includes(query));
      return cocokKategori && cocokTeks;
    });
  }

  function renderEbookGratis() {
    const hasil = dapatkanEbookTersaring();
    const tampil = hasil.slice(0, state.jumlahEbookTampil);
    el.daftarEbook.innerHTML = "";
    el.ebookEmpty.classList.toggle("d-none", hasil.length > 0 || state.semuaEbook.length === 0);

    const fragment = document.createDocumentFragment();
    tampil.forEach((buku) => {
      const col = buatElemen("div", "col-12 col-md-6 col-lg-4");
      const card = buatElemen("article", "card h-100 book-card shadow-sm");
      const body = buatElemen("div", "card-body d-flex flex-column");

      const wrapCover = buatElemen("div", "img-zoom-wrap");
      const buatMonogram = () => {
        wrapCover.innerHTML = "";
        const monogram = buatElemen("div", "api-cover-monogram", buku.judul.trim().slice(0, 2).toUpperCase());
        monogram.setAttribute("aria-hidden", "true");
        wrapCover.appendChild(monogram);
      };
      if (buku.cover) {
        const imgCover = document.createElement("img");
        imgCover.src = buku.cover;
        imgCover.alt = `Sampul buku ${buku.judul}`;
        imgCover.className = "book-cover";
        imgCover.loading = "lazy";
        imgCover.addEventListener("error", buatMonogram);
        wrapCover.appendChild(imgCover);
      } else {
        buatMonogram();
      }

      const metaTop = buatElemen("div", "d-flex justify-content-between align-items-center gap-2 mb-2");
      metaTop.appendChild(buatElemen("span", "book-meta-category", buku.kategori));
      if (buku.updatedAt) {
        metaTop.appendChild(buatElemen("span", "small text-body-secondary", buku.updatedAt.slice(0, 10)));
      }

      body.append(
        metaTop,
        buatElemen("h3", "h5 editorial-serif card-title fw-bold mb-2", buku.judul)
      );

      if (buku.tags.length > 0) {
        const tagsWrap = buatElemen("div", "d-flex flex-wrap gap-1 mb-3");
        buku.tags.slice(0, 3).forEach((tag) => {
          tagsWrap.appendChild(buatElemen("span", "badge text-bg-secondary", tag.name));
        });
        body.appendChild(tagsWrap);
      }

      const link = buatElemen("a", "btn btn-primary btn-sm mt-auto touch-target", "Baca di Perpus.org");
      link.href = buku.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      body.appendChild(link);

      card.append(wrapCover, body);
      col.appendChild(card);
      fragment.appendChild(col);
    });
    el.daftarEbook.appendChild(fragment);

    const masihAda = hasil.length > tampil.length;
    el.btnEbookMore.classList.toggle("d-none", !masihAda);
    el.ebookInfoTampil.textContent = hasil.length === 0
      ? ""
      : `Menampilkan ${tampil.length} dari ${hasil.length} judul`;
  }

  async function muatEbookGratis() {
    el.ebookLoading.classList.remove("d-none");
    el.ebookError.classList.add("d-none");
    el.ebookError.classList.remove("d-flex");
    el.ebookEmpty.classList.add("d-none");

    try {
      const data = await window.PerpusAPI.ambilEbookGratis();
      state.semuaEbook = data;
      state.jumlahEbookTampil = 24;
      el.statEbookGratis.textContent = String(data.length);

      const kategoriUnik = [...new Set(data.map((buku) => buku.kategori))].sort((a, b) =>
        a.localeCompare(b, "id")
      );
      const terpilih = state.kategoriEbook;
      el.selectEbookKategori.innerHTML = '<option value="Semua">Semua Kategori</option>';
      kategoriUnik.forEach((kategori) => {
        const option = document.createElement("option");
        option.value = kategori;
        option.textContent = kategori;
        el.selectEbookKategori.appendChild(option);
      });
      el.selectEbookKategori.value = kategoriUnik.includes(terpilih) ? terpilih : "Semua";
      state.kategoriEbook = el.selectEbookKategori.value;

      renderEbookGratis();
    } catch (error) {
      el.ebookErrorMsg.textContent = error.message;
      el.ebookError.classList.remove("d-none");
      el.ebookError.classList.add("d-flex");
    } finally {
      el.ebookLoading.classList.add("d-none");
    }
  }

  async function muatArsipGlobal(query) {
    state.queryApiTerakhir = query;
    el.apiLoading.classList.remove("d-none");
    el.apiError.classList.add("d-none");
    el.apiError.classList.remove("d-flex");
    el.apiResults.innerHTML = "";

    try {
      const hasil = await window.PerpusAPI.cariOpenLibrary(query, 6);
      if (hasil.length === 0) {
        el.apiResults.appendChild(
          buatElemen("div", "col-12 text-center text-body-secondary py-3", "Tidak ditemukan hasil di Open Library untuk kata kunci tersebut.")
        );
        return;
      }

      const fragment = document.createDocumentFragment();
      hasil.forEach((item) => {
        const col = buatElemen("div", "col-12 col-md-6 col-lg-4");
        const card = buatElemen("article", "card h-100 editorial-card");
        const body = buatElemen("div", "card-body d-flex gap-3 align-items-start");

        const coverSlot = buatElemen("div", "api-cover-slot flex-shrink-0");
        const buatInisialSampul = () => {
          coverSlot.innerHTML = "";
          const badge = buatElemen(
            "div",
            "api-cover-monogram",
            item.judul.trim().slice(0, 2).toUpperCase()
          );
          badge.setAttribute("aria-label", `Inisial sampul ${item.judul}`);
          coverSlot.appendChild(badge);
        };

        if (item.coverUrl) {
          const img = document.createElement("img");
          img.src = item.coverUrl;
          img.alt = `Sampul ${item.judul}`;
          img.width = 72;
          img.height = 104;
          img.className = "api-cover-thumb";
          img.loading = "lazy";
          img.addEventListener("error", buatInisialSampul);
          coverSlot.appendChild(img);
        } else {
          buatInisialSampul();
        }

        const info = buatElemen("div", "flex-grow-1");
        info.appendChild(buatElemen("h3", "h6 editorial-serif fw-bold mb-1", item.judul));
        info.appendChild(buatElemen("p", "small text-body-secondary mb-1", item.penulis));
        info.appendChild(
          buatElemen("p", "small text-body-secondary mb-2", `Terbit: ${item.tahun} (${item.edisi} edisi)`)
        );

        const labelSumber = item.tautan.includes("books.google")
          ? "Lihat di Google Books"
          : "Lihat di Open Library";
        const link = buatElemen("a", "btn btn-outline-primary btn-sm", labelSumber);
        link.href = item.tautan;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        info.appendChild(link);

        body.append(coverSlot, info);
        card.appendChild(body);
        col.appendChild(card);
        fragment.appendChild(col);
      });

      el.apiResults.appendChild(fragment);
    } catch (error) {
      el.apiErrorMsg.textContent = error.name === "AbortError"
        ? "Koneksi ke Open Library melebihi batas waktu."
        : error.message;
      el.apiError.classList.remove("d-none");
      el.apiError.classList.add("d-flex");
    } finally {
      el.apiLoading.classList.add("d-none");
    }
  }

  el.btnTema.addEventListener("click", () => {
    state.temaGelap = !state.temaGelap;
    simpanStorage(STORAGE_KEYS.tema, state.temaGelap);
    terapkanTema();
    tampilkanToast(state.temaGelap ? "Mode Gelap diaktifkan." : "Mode Terang diaktifkan.");
  });

  el.btnCatatKunjungan.addEventListener("click", () => {
    state.kunjungan += 1;
    simpanStorage(STORAGE_KEYS.kunjungan, state.kunjungan);
    perbaruiStatistik();
    tampilkanToast(`Kunjungan tercatat (${state.kunjungan}).`);
  });

  el.inputCari.addEventListener("input", (e) => {
    state.kataKunci = e.target.value;
    renderKatalog();
  });

  el.selectKategori.addEventListener("change", (e) => {
    state.kategori = e.target.value;
    renderKatalog();
  });

  el.selectUrut.addEventListener("change", (e) => {
    state.urutan = e.target.value;
    renderKatalog();
  });

  el.cekTersedia.addEventListener("change", (e) => {
    state.hanyaTersedia = e.target.checked;
    renderKatalog();
  });

  el.btnResetFilter.addEventListener("click", () => {
    state.kataKunci = "";
    state.kategori = "Semua";
    state.urutan = "judul-asc";
    state.hanyaTersedia = false;
    el.inputCari.value = "";
    el.selectKategori.value = "Semua";
    el.selectUrut.value = "judul-asc";
    el.cekTersedia.checked = false;
    renderKatalog();
  });

  el.btnRefreshKatalog.addEventListener("click", muatKatalog);
  el.btnCobaLagi.addEventListener("click", muatKatalog);

  if (el.direktoriRak) {
    el.direktoriRak.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-filter-rak");
      if (!btn) return;
      const kat = btn.dataset.kategori || "Semua";
      state.kategori = kat;
      state.kataKunci = "";
      state.hanyaTersedia = false;
      el.selectKategori.value = kat;
      el.inputCari.value = "";
      el.cekTersedia.checked = false;
      renderKatalog();
      document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth" });
    });
  }

  el.daftarBuku.addEventListener("click", (e) => {
    const btnPinjam = e.target.closest(".btn-pinjam");
    if (btnPinjam) {
      const idBuku = btnPinjam.dataset.id;
      el.pinjamBuku.value = idBuku;
      perbaruiBadgeInfoPinjam();
      return;
    }

    const btnFav = e.target.closest(".btn-favorit");
    if (btnFav) {
      const idBuku = btnFav.dataset.id;
      const idx = state.favorit.indexOf(idBuku);
      if (idx >= 0) {
        state.favorit.splice(idx, 1);
        tampilkanToast("Dihapus dari daftar Favorit.");
      } else {
        state.favorit.push(idBuku);
        tampilkanToast("Ditambahkan ke Rak Saya (Favorit).");
      }
      simpanStorage(STORAGE_KEYS.favorit, state.favorit);
      perbaruiStatistik();
      renderKatalog();
      renderRakSaya();
      return;
    }

    const btnDetail = e.target.closest(".btn-detail");
    if (btnDetail) {
      const buku = state.semuaBuku.find((b) => b.id === btnDetail.dataset.id);
      if (!buku) return;
      el.modalDetailLabel.textContent = buku.judul;
      el.detailBukuBody.innerHTML = "";

      const headerWrap = buatElemen("div", "d-flex flex-column flex-sm-row gap-3 mb-3 align-items-center align-items-sm-start");
      const thumb = document.createElement("img");
      thumb.src = buku.cover;
      thumb.alt = `Sampul ${buku.judul}`;
      thumb.width = 110;
      thumb.className = "rounded shadow-sm border object-fit-contain flex-shrink-0";
      headerWrap.appendChild(thumb);

      const list = buatElemen("dl", "row mb-0 small flex-grow-1");
      const pairs = [
        ["Penulis", buku.penulis],
        ["Penerbit / Tahun", `${buku.penerbit} (${buku.tahun})`],
        ["ISBN", buku.isbn],
        ["Kategori", buku.kategori],
        ["Lokasi Rak", buku.rak],
        ["Tebal", `${buku.halaman} halaman`],
        ["Sisa Stok", `${hitungStokTersisa(buku)} eksemplar`],
        ["Denda Telat", `${formatRupiah(buku.nilaiDendaPerHari)} / hari`],
        ["Ringkasan", buku.deskripsi]
      ];
      pairs.forEach(([label, val]) => {
        list.appendChild(buatElemen("dt", "col-sm-4 text-body-secondary", label));
        list.appendChild(buatElemen("dd", "col-sm-8", val));
      });
      headerWrap.appendChild(list);
      el.detailBukuBody.appendChild(headerWrap);
    }
  });

  el.listFavorit.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-hapus-fav");
    if (!btn) return;
    state.favorit = state.favorit.filter((id) => id !== btn.dataset.id);
    simpanStorage(STORAGE_KEYS.favorit, state.favorit);
    perbaruiStatistik();
    renderKatalog();
    renderRakSaya();
  });

  el.listPinjaman.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-kembalikan");
    if (!btn) return;
    state.pinjaman = state.pinjaman.filter((p) => p.idPinjam !== btn.dataset.idPinjam);
    simpanStorage(STORAGE_KEYS.pinjaman, state.pinjaman);
    isiOpsiSelectPinjam();
    perbaruiStatistik();
    renderKatalog();
    renderRakSaya();
    tampilkanToast("Buku ditandai sudah dikembalikan.");
  });

  el.btnHapusFavorit.addEventListener("click", () => {
    state.favorit = [];
    simpanStorage(STORAGE_KEYS.favorit, []);
    perbaruiStatistik();
    renderKatalog();
    renderRakSaya();
    tampilkanToast("Daftar bookmark dikosongkan.");
  });

  el.btnHapusPinjaman.addEventListener("click", () => {
    state.pinjaman = [];
    simpanStorage(STORAGE_KEYS.pinjaman, []);
    isiOpsiSelectPinjam();
    perbaruiStatistik();
    renderKatalog();
    renderRakSaya();
    tampilkanToast("Riwayat pinjaman aktif dibersihkan.");
  });

  el.pinjamBuku.addEventListener("change", perbaruiBadgeInfoPinjam);

  [el.pinjamNama, el.pinjamEmail, el.pinjamDurasi].forEach((input) => {
    input.addEventListener("input", () => {
      input.setCustomValidity("");
      input.classList.remove("is-invalid");
    });
  });

  el.formPinjam.addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = el.pinjamNama.value.trim();
    const email = el.pinjamEmail.value.trim();
    const durasi = Number(el.pinjamDurasi.value);
    const buku = state.semuaBuku.find((b) => b.id === el.pinjamBuku.value);

    el.pinjamNama.setCustomValidity(nama.length >= 2 ? "" : "Nama minimal 2 karakter.");
    el.pinjamEmail.setCustomValidity(REGEX_EMAIL.test(email) ? "" : "Format email tidak valid.");
    el.pinjamDurasi.setCustomValidity(durasi >= 1 && durasi <= 14 ? "" : "Durasi harus 1-14 hari.");

    if (!el.formPinjam.checkValidity() || !buku || hitungStokTersisa(buku) <= 0) {
      el.formPinjam.classList.add("was-validated");
      return;
    }

    const catatanBaru = {
      idPinjam: `PJ-${Date.now()}`,
      bukuId: buku.id,
      judul: buku.judul,
      nama,
      email,
      durasi,
      tanggal: new Date().toLocaleDateString("id-ID")
    };

    state.pinjaman.unshift(catatanBaru);
    simpanStorage(STORAGE_KEYS.pinjaman, state.pinjaman);

    el.formPinjam.reset();
    el.formPinjam.classList.remove("was-validated");
    el.pinjamDurasi.value = "7";

    if (window.bootstrap && window.bootstrap.Modal) {
      window.bootstrap.Modal.getOrCreateInstance(el.modalPinjam).hide();
    }

    isiOpsiSelectPinjam();
    perbaruiStatistik();
    renderKatalog();
    renderRakSaya();
    tampilkanToast(`Peminjaman "${buku.judul}" berhasil dicatat atas nama ${nama}.`);
  });

  [el.kontakNama, el.kontakEmail, el.kontakTopik, el.kontakPesan, el.kontakSetuju].forEach((field) => {
    field.addEventListener("input", () => {
      field.setCustomValidity("");
      field.classList.remove("is-invalid");
    });
  });

  el.formKontak.addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = el.kontakNama.value.trim();
    const email = el.kontakEmail.value.trim();
    const topik = el.kontakTopik.value;
    const pesan = el.kontakPesan.value.trim();
    const setuju = el.kontakSetuju.checked;

    el.kontakNama.setCustomValidity(nama.length >= 3 ? "" : "Nama minimal 3 karakter.");
    el.kontakEmail.setCustomValidity(REGEX_EMAIL.test(email) ? "" : "Email tidak valid.");
    el.kontakTopik.setCustomValidity(topik ? "" : "Pilih keperluan.");
    el.kontakPesan.setCustomValidity(pesan.length >= 10 ? "" : "Pesan minimal 10 karakter.");
    el.kontakSetuju.setCustomValidity(setuju ? "" : "Setujui ketentuan terlebih dahulu.");

    if (!el.formKontak.checkValidity()) {
      el.formKontak.classList.add("was-validated");
      el.alertKontak.classList.add("d-none");
      return;
    }

    el.formKontak.reset();
    el.formKontak.classList.remove("was-validated");
    el.alertKontak.textContent = `Terima kasih, ${nama}! Pesan untuk topik "${topik}" sudah tercatat.`;
    el.alertKontak.classList.remove("d-none");
    tampilkanToast("Formulir kontak berhasil dikirim.");
  });

  el.formApiSearch.addEventListener("submit", (e) => {
    e.preventDefault();
    muatArsipGlobal(el.inputApiCari.value.trim() || "indonesia");
  });

  el.topikCepatApi.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-topik-api");
    if (!btn) return;
    const q = btn.dataset.query;
    el.inputApiCari.value = q;
    muatArsipGlobal(q);
  });

  el.btnApiRetry.addEventListener("click", () => {
    muatArsipGlobal(state.queryApiTerakhir);
  });

  el.inputEbookCari.addEventListener("input", (e) => {
    state.kataKunciEbook = e.target.value;
    state.jumlahEbookTampil = 24;
    renderEbookGratis();
  });

  el.selectEbookKategori.addEventListener("change", (e) => {
    state.kategoriEbook = e.target.value;
    state.jumlahEbookTampil = 24;
    renderEbookGratis();
  });

  el.btnEbookMore.addEventListener("click", () => {
    state.jumlahEbookTampil += 24;
    renderEbookGratis();
  });

  el.btnRefreshEbook.addEventListener("click", muatEbookGratis);
  el.btnEbookCobaLagi.addEventListener("click", muatEbookGratis);

  terapkanTema();
  muatKatalog();
  muatEbookGratis();
  muatArsipGlobal(state.queryApiTerakhir);
});
