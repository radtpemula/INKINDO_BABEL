# FLOW.md — Alur Pengembangan & Pengalaman Website INKINDO BABEL

> Snapshot 4 Desember 2026 berdasarkan laporan Codex hingga main `aa42f27`; Member Portal masih rancangan. Detail aktual perlu diverifikasi terhadap kode bila relevan.

## 1. Alur Tata Letak Beranda Aktual (Homepage Layout Flow)

Berdasarkan implementasi kode pada `app/page.tsx`, seksi beranda disusun dalam satu alur linier yang berkesinambungan dengan ritme latar belakang selang-seling (putih `#FFFFFF` dan abu-abu halus `#F8FAFC`):

```text
Pengunjung Membuka Beranda (/)
  ↓
1. Header / Navbar
   (Topbar kontak, logo INKINDO BABEL, navigasi dinamis maksimal 3 level, tombol Login & Registrasi)
  ↓
2. Hero Section
   (Headline resmi, tombol CTA, kisi blueprint CAD SVG, slideshow background, kartu visual kanan, sub-banner kemitraan)
  ↓
3. StatisticsSection (Latar Putih)
   (4 kartu metrik statistik organisasi dengan animasi count-up berbasis viewport)
  ↓
4. MembershipSteps (Latar Putih)
   (4 langkah lingkaran pendaftaran anggota baru)
  ↓
5. AboutSection (Latar Abu-abu #F8FAFC)
   (Profil organisasi, visi & misi (tanpa kartu kredensial kiri))
  ↓
6. RenewalSteps (Latar Putih)
   (4 langkah lingkaran perpanjangan keanggotaan)
  ↓
7. NewsSection (Latar Putih)
   (Warta & rilis berita terkini dari basis data dengan tautan ke halaman detail artikel)
  ↓
8. SbuRegistration (Latar Abu-abu #F8FAFC)
   (4 langkah lingkaran sertifikasi SBU)
  ↓
9. MemberWorks (Latar Putih)
   (Etalase portofolio karya unggulan anggota dengan tautan ke rute detail slug)
  ↓
10. Partners / Mitra Strategis (Latar Abu-abu #F8FAFC)
    (Seksi TUNGGAL mitra strategis dengan continuous infinite marquee carousel, hover pause, & tombol direktori)
  ↓
11. Footer (Latar Slate Gelap #0F172A)
    (Identitas organisasi, navigasi, alamat lengkap, kontak resmi, tautan media sosial dual-handle, hak cipta)
```

*(Catatan Revisi: Duplikasi seksi mitra di tengah halaman telah dihapus secara permanen pada Tahap 8.4.1. Mitra Strategis kini tampil secara tunggal dan elegan tepat sebelum Footer).*

---

## 2. Alur Navigasi & Arsitektur Halaman Publik

Pohon berikut adalah contoh rute bawaan/statis, bukan daftar menu aktif saat ini. Navbar mengikuti NavigationItem di database; tidak ada fallback otomatis saat kosong. DynamicPage terbit dapat ditautkan melalui CMS.

```text
Halaman Publik:
├── Beranda (/)                                     -> Dynamic Server Component
├── Tentang Kami
│   ├── Profil INKINDO (/tentang-kami/profil)       -> Sub-halaman (PlaceholderLayout)
│   └── Struktur Organisasi (.../struktur-organisasi)-> Sub-halaman (PlaceholderLayout)
├── Regulasi
│   ├── Regulasi INKINDO (/regulasi/inkindo)        -> Sub-halaman (PlaceholderLayout)
│   ├── Jasa Konsultansi (/regulasi/jasa-konsultansi) -> Sub-halaman (PlaceholderLayout)
│   └── Regulasi Terkait (/regulasi/terkait)        -> Sub-halaman (PlaceholderLayout)
├── Berita & Informasi
│   ├── Rilis Berita (/berita-informasi/rilis-berita)     -> Arsip Berita Dinamis (Filter/Search/Pagination)
│   │   └── Detail Berita (.../rilis-berita/[slug])       -> Halaman Detail Dinamis (SEO Metadata, 404 Guard)
│   ├── Karya Anggota (/berita-informasi/karya-anggota)   -> Arsip Galeri Portofolio (Filter/Search/Cards)
│   │   └── Detail Karya (.../karya-anggota/[slug])       -> Halaman Detail Dinamis (Spesifikasi, 404 Guard)
│   └── Agenda, Galeri, Publikasi, dsb.             -> Sub-halaman (PlaceholderLayout)
├── Info Lelang (/info-lelang/lkpp & .../lainnya)   -> Sub-halaman (PlaceholderLayout)
├── Anggota (/anggota/pendaftaran, perpanjangan, terdaftar) -> Sub-halaman (PlaceholderLayout)
├── Mitra Kerja
│   ├── Mitra Terdaftar (/mitra-kerja/terdaftar)    -> Direktori Publik Mitra (Filter/Search/Cards)
│   └── Ketentuan, Daftar, Login                    -> Sub-halaman (PlaceholderLayout)
├── Klinik Konsultasi (/klinik-konsultasi)          -> Sub-halaman (PlaceholderLayout)
├── Hubungi Kami (/hubungi-kami)                    -> Sub-halaman (PlaceholderLayout)
└── Portal Login Anggota (/login)                   -> Placeholder login anggota (rencana Tahap 1)
```

---

## 3. Alur Panel Administrasi Terproteksi (Admin CMS Flow)

```text
Pengguna Mengakses /babel-and-adt atau Sub-rutenya
  ↓
Layout Guard Server (app/babel-and-adt/(protected)/layout.tsx)
Memeriksa cookie 'inkindo_admin_session' via getCurrentAdmin()
  ├── Sesi Tidak Valid / Admin Inaktif / Tanpa Cookie
  │     ↓
  │   Redirect HTTP 307 ke /babel-and-adt/login
  │     ↓
  │   Form Login Admin -> Server Action loginAdminAction() -> Set Cookie HttpOnly -> Redirect ke /babel-and-adt
  │
  └── Sesi Terverifikasi (Admin Aktif)
        ↓
      Render Dashboard Shell (Sidebar, Header, Main Content)
        ├── /babel-and-adt                 -> Ringkasan metrik, termasuk Menu & Submenu
        ├── /babel-and-adt/hero            -> Manajemen Hero Slideshow, Background, & Kartu
        ├── /babel-and-adt/news            -> Manajemen Berita & Publikasi (CRUD & Tiptap Editor)
        ├── /babel-and-adt/partners        -> Manajemen Mitra Kerja (CRUD, Reorder, & Upload-on-Submit)
        ├── /babel-and-adt/member-works    -> Manajemen Karya Anggota (CRUD, Reorder, Featured Toggle)
        ├── /babel-and-adt/navigation      -> CMS navigasi 3 level
        ├── /babel-and-adt/pages           -> CMS DynamicPage dan Tiptap
        ├── /babel-and-adt/settings        -> Pengaturan Website (Identitas, Kontak, Topbar, Footer, Medsos)
        └── /babel-and-adt/admin           -> Manajemen Akun Admin (Khusus SUPER_ADMIN)
```

---

## 4. Alur Upload-on-Submit Terpadu (Mitra, Karya Anggota, Hero, Berita Cover)

Seluruh modul formulir CMS menerapkan alur **Upload-on-Submit** terkoordinasi (`components/admin/deferred-image-upload.ts` dan `use-deferred-image-upload.ts`) untuk menjamin tidak ada berkas orphan yang tercipta saat pemilihan atau penggantian gambar:

```text
Admin Memilih Berkas Gambar (JPEG/PNG/WebP maks 5 MB) pada Modal
  ↓
1. Validasi Awal di Client:
   - Cek ukuran (0 < size <= 5 MB) & tipe MIME resmi
   - Tolak dan reset input jika tidak valid
  ↓
2. Penanganan State Lokal (Belum Ada Upload):
   - selectedFile disimpan di state lokal komponen
   - URL.createObjectURL(file) dibuat untuk pratinjau instan
   - URL object sebelumnya otomatis di-revoke (URL.revokeObjectURL)
  ↓
3. Administrator Mengisi Form & Menekan Tombol "Simpan":
   - Guard synchronous lock (useRef) memblokir klik ganda (double-submit)
   - Seluruh validasi data formulir dijalankan terlebih dahulu
   ├── Jika validasi form gagal:
   │     ↓
   │   Hentikan proses; TIDAK ADA request upload yang dikirim
   │
   └── Jika validasi form lolos:
         ↓
       Kirim request POST ke endpoint upload (/api/admin/*-upload) dengan FormData
         ↓
       Backend Pipeline (Sharp & Storage):
         a. Autentikasi sesi admin aktif (getCurrentAdmin)
         b. In-memory rate limiting (checkUploadRateLimit)
         c. Validasi magic bytes biner asli & ukuran buffer
         d. Sharp decode, validasi dimensi (maks 8192px / 32 MP), rotasi visual otomatis
         e. Stripping metadata sensitif total (EXIF, GPS kamera)
         f. Re-encode terpadu (JPEG mozjpeg, PNG compression 9, WebP q85)
         g. Penulisan atomik via .tmp-[filename] lalu rename
         h. Terbitkan token kepemilikan bertanda tangan: uploadToken (TTL 15 menit)
         i. Return HTTP 201: { success: true, path, data: { publicPath, uploadToken } }
         ↓
       Promosikan publicPath ke state dan kosongkan selectedFile (untuk retry safe)
         ↓
       Eksekusi Server Action Penyimpanan Database (create/update):
         ├── Jika Server Action BERHASIL:
         │     ↓
         │   Database ter-update, bersihkan berkas lama via safeDeleteUnreferencedImage
         │   (hanya jika berkas lama tidak lagi direferensikan record lain)
         │   Tutup modal dan perbarui tabel dashboard
         │
         ├── Jika Server Action GAGAL PASTI (definite_failure, misal slug duplikat):
         │     ↓
         │   Server menerbitkan failure receipt resmi: rollbackToken
         │   Formulir tetap terbuka; berkas baru dipertahankan di form state
         │   ├── Administrator Memperbaiki Form & Klik "Simpan" Ulang (Retry):
         │   │     ↓
         │   │   Langsung panggil Server Action TANPA mengunggah file baru
         │   │
         │   └── Administrator Membatalkan / Menutup Modal:
         │         ↓
         │       Kirim rollbackPendingUploadAction({ module, publicPath, uploadToken, rollbackToken })
         │       Server memverifikasi token & referensi sebelum menghapus berkas orphan
         │
         └── Jika Server Action MENGALAMI TIMEOUT / ERROR TIDAK DIKETAHUI (unknown):
               ↓
             Status dikunci menjadi "unknown" secara permanen (sticky unknown)
             Client DILARANG menghapus berkas; berkas dipertahankan aman
             Dicatat dalam log sebagai [orphan-candidate] non-destruktif
```

---

## 5. Alur Khusus Gambar Inline Editor Tiptap (Berita & DynamicPage)

Gambar inline di dalam berita dan DynamicPage dikelola dengan aturan draft-safety yang ketat untuk mencegah terhapusnya gambar yang sedang diedit:

```text
Admin Membuka Editor Berita atau DynamicPage -> Klik "Sisipkan Gambar" pada Toolbar
  ↓
Pilih berkas JPEG/PNG/WebP, isi Alt (wajib), Caption (opsional), Ukuran, & Alignment
  ↓
Klik "Unggah & Sisipkan" pada Dialog Inline:
  1. POST ke /api/admin/news-inline-upload (Sharp pipeline, max 5 MB, no EXIF)
  2. Endpoint mengembalikan HTTP 201 { publicPath, uploadToken }
  3. Node <figure><img><figcaption> disisipkan ke posisi kursor editor
  4. Sesi editor mencatat berkas pada sessionInlineUploadsRef (path -> uploadToken)
  ↓
Skenario Selama Penulisan & Penyuntingan:
  ├── Administrator Menghapus Node Gambar di Editor (Backspace / Delete):
  │     ↓
  │   File fisik TIDAK LANGSUNG DIHAPUS dari disk!
  │   File tetap utuh untuk mendukung Undo (Ctrl+Z), Redo, atau penyisipan ulang
  │
  ├── Administrator Membatalkan Naskah (Klik "Batal" atau Tutup Modal):
  │     ↓
  │   Panggil rollbackDraftInlineUploadsAction({ uploads, saveOutcome })
  │   HANYA berkas yang terbukti milik sesi draft tersebut dan bebas referensi
  │   yang akan dibersihkan. Jika status simpan tidak pasti, file tetap dipertahankan
  │
  └── Administrator Menekan "Simpan Artikel" (Submit):
        ↓
      Konten artikel disanitasi server (whitelist tag & attribute, isolasi path)
      Server Action create/update menyimpan artikel atau halaman ke basis data MySQL
        ↓
      Pembersihan Pasca-Simpan (cleanupUnusedInlineImagesPostSave):
        1. Bandingkan gambar naskah lama dengan naskah baru
        2. Periksa gambar sesi baru yang diunggah tapi tidak disisipkan ke naskah final
        3. Verifikasi helper referensi gambar lintas NewsArticle dan DynamicPage
        4. Hapus hanya gambar yang benar-benar tidak lagi terpakai di mana pun
```

---

## 6. Alur Penghapusan Data & Reference-Aware Deletion

Ketika sebuah entitas (Mitra, Karya, Hero Slide, atau Berita) dihapus oleh administrator:

```text
Admin Mengonfirmasi Penghapusan pada Dialog Konfirmasi
  ↓
Client Component memanggil Server Action Penghapusan (delete*Action)
  ↓
1. Validasi Hak Akses: verifyActiveAdmin() memastikan sesi admin aktif
  ↓
2. Eksekusi Mutasi Basis Data:
   Baris data dihapus terlebih dahulu dari MySQL (prisma.*.delete)
  ↓
3. Koordinasi Reference-Aware Deletion (safeDeleteUnreferencedImage):
   - Ambil kunci mutex per-path: withImagePathLock(path)
   - Jalankan pemeriksaan referensi lintas tabel:
     * Hero Image: Cek HeroSlide lain dan SiteSetting (hero_bg_image, hero_card_image)
       (Proteksi mutlak: Berkas /images/* tidak boleh dihapus)
     * News Cover: Cek coverImagePath dan pemindaian <img> pada content lintas NewsArticle dan DynamicPage
     * News Inline: Cek referensi gambar pada NewsArticle dan DynamicPage melalui helper aktual
     * Partner / Work: Cek duplikasi logo atau foto karya pada record lain
   ├── Jika berkas MASIH direferensikan record lain (Shared Image):
   │     ↓
   │   Pertahankan berkas fisik; JANGAN DIHAPUS
   │
   ├── Jika kueri basis data mengalami galat (Fail-Safe):
   │     ↓
   │   Kembalikan status true (dianggap masih dipakai); JANGAN DIHAPUS
   │
   └── Jika terbukti TIDAK ADA referensi lain yang menggunakan berkas tersebut:
         ↓
       Hapus berkas fisik secara aman dari public/uploads/
  ↓
4. Revalidasi Cache Publik & Dashboard (safeRevalidate)
```

---

## 7. Status & Tahapan Roadmap Proyek

- **Tahap Selesai (Completed):**
  - Phase 1–5: Prototipe landing page awal
  - Tahap 1–7: Fondasi database, autentikasi, manajemen admin, hero, visual, settings, rilis berita
  - Tahap 8.1: Audit komprehensif fondasi CMS
  - Tahap 8.2: Pengaturan website (identitas, kontak, medsos dual-handle)
  - Tahap 8.4: Manajemen Mitra Kerja & Karya Anggota (CRUD, reorder, direktori publik, infinite marquee)
  - RTE Tahap 1 / 1B: Fondasi format konten, marker versi v1:html, dan sanitizer HTML server-side
  - RTE Tahap 2A / 2B: Editor Tiptap admin, encoding marker v1, dan rendering publik aman
  - RTE Tahap 3: Node gambar inline artikel (upload terproteksi, figure/caption, ukuran responsif)
  - Fase 1–3 Media: Hardening upload terpusat, reference-aware deletion, dan Sharp decode/re-encode
  - Fase M1–M3C: Migrasi database dari SQLite ke MySQL 8.4 Docker (`inkindo_babel_db`), backup logic, dan verifikasi runtime
  - Fase 5C-1: Pola upload-on-submit terpadu untuk Mitra dan Karya Anggota
  - Fase 5C-2: Safe failed-save handling, upload receipt token, dan rollback failure receipt
  - Finalisasi Media: Standardisasi Hero, News Cover, mutex kunci per-path, dan anti-replay JTI
  - Tiptap Inline Lifecycle: Post-save inline cleanup, draft cancel rollback, proteksi shared inline, lolos 11 suite test (214/214)
  - DynamicPage dan NavigationItem 3 level: CMS, PageHero/breadcrumb, publikasi dan reserved routes.
  - Tiptap Advanced: formatting, tabel, checklist, gambar, fullscreen; perbaikan warna publik dan persistence field opsional.
  - Design Refresh: animasi publik/admin, progressive enhancement; 28 suite/380 kasus + cek uploads lulus pada baseline aa42f27.
- **Tahap Sengaja Ditunda (ON HOLD):**
  - **Tahap 8.3 — Manajemen Konten Beranda:** DITUNDA atas keputusan eksplisit pengguna karena kebutuhan klien terkait dinamisasi urutan seksi beranda belum jelas.
- **Tahap Belum Dikerjakan (Upcoming):**
  - Member Portal Tahap 1: registrasi, login/logout, dashboard anggota lokal; audit fondasi sudah selesai, implementasi belum.
  - Tahap lanjutan: profil badan usaha, manajemen anggota admin, dokumen privat, permohonan dan verifikasi.
  - Pengisian placeholder statis sesuai kebutuhan; jangan mengubah route statis secara otomatis.

---

## 8. Catatan Historis: Alur Awal Prototipe Frontend (Arsip)

*(Bagian ini dipertahankan sebagai referensi riwayat fase awal proyek)*

Pada tahap awal pembuatan prototipe, proyek berfokus murni pada keselarasan visual antarmuka terhadap tangkapan layar acuan:
- Alur awal menitikberatkan pada parsing visual 10 seksi linier dengan data statis dari `data/landing.ts`.
- Palet warna awal menggunakan Navy `#14245C` dan Orange `#FF6600`.
- Seiring evolusi proyek menjadi aplikasi resmi INKINDO BABEL, identitas visual diperbarui menjadi Engineering Slate + Burnt Amber, seksi mitra disatukan, database dimigrasikan ke MySQL 8.4 Docker, dan seluruh fondasi full-stack CMS dibangun secara bertahap hingga pengelolaan media terpadu saat ini.


---

## 9. Alur CMS Navigasi & DynamicPage (Aktual)
```text
Admin aktif -> /babel-and-adt/navigation atau /babel-and-adt/pages
  -> Kelola menu maksimal 3 level / buat atau edit DynamicPage
  -> Validasi hierarki, reserved slug, konten dan hak akses server
  -> Simpan ke MySQL -> revalidasi -> navbar dan halaman publik
  -> Menu aktif + halaman published: dapat tampil
  -> Menu nonaktif / halaman draft: tidak tampil pada navigasi publik
```
- Menu dropdown-only # tidak bernavigasi; menu halaman + dropdown memakai tautan dan chevron terpisah. Import menu bawaan manual; tidak ada fallback zombie. Halaman statis tetap terpisah.
- PageHero/breadcrumb dan sidebar ABOUT mengikuti konteks hierarki menu; halaman tanpa tautan tetap memiliki fallback yang sesuai.
- Hapus menu saja tidak menghapus halaman. Hapus halaman harus memeriksa referensi navigasi; penghapusan gabungan hanya untuk relasi aman.
- Form halaman baru disederhanakan ke ABOUT; 5 renderer tetap tersedia. Kosongkan field opsional -> null; field tidak dikirim -> pertahankan nilai. Excerpt kosong tidak merender kotak ringkasan.
- Animasi wrapper ContentRenderer berjalan pada perubahan slug, tidak menganimasikan tiap node Tiptap. Reveal menampilkan konten SSR/no-JS secara default; reduced motion menonaktifkan efek terkait. Runtime browser otomatis belum diverifikasi pada snapshot.
- Dashboard admin menampilkan statistik menu utama/submenu, aktif/nonaktif dari NavigationItem. Dokumen & Peraturan dan Informasi Lelang/Tender tersembunyi sementara melalui hidden flag.

## 10. Alur Member Portal — Rencana Tahap 1 (Belum Diimplementasikan)
```text
Publik -> /anggota/pendaftaran
  -> Isi nama badan usaha, penanggung jawab, email, WhatsApp, password, konfirmasi
  -> Validasi server + rate limit + normalisasi email + hash password
  -> Transaksi atomik MemberCompany dan MemberAccount
  -> Status keanggotaan NOT_REGISTERED (bukan anggota resmi)
  -> Registrasi sukses -> /login
  -> Validasi kredensial + akun aktif + rate limit
  -> Token acak, simpan hash di MemberSession, cookie anggota
  -> /anggota/dashboard (guard sesi server)
  -> Tampilkan data badan usaha sendiri dan status akun/keanggotaan
  -> Logout POST: cabut sesi DB dan cookie anggota -> /login
```
- Jika sesi hilang, expired, dicabut atau akun nonaktif: akses ditolak. Cookie admin tidak berlaku untuk anggota dan sebaliknya. Semua akses data server memakai companyId dari sesi, bukan input client.
- Email dan badan usaha belum terverifikasi; akun baru tidak masuk direktori publik. Gunakan data fiktif. Tidak ada lupa password email, OTP atau integrasi pusat palsu.
- Registrasi dan dashboard anggota tidak mengubah CMS admin. Namespace /anggota dilindungi setelah cek benturan slug.

### Alur lanjutan (usulan, bukan prosedur resmi INKINDO)
Profil badan usaha -> dokumen privat -> draft permohonan -> ajukan -> admin berwenang memeriksa -> revisi / persetujuan simulasi / ditolak -> riwayat status. Persetujuan lokal bukan penerbitan KTA resmi. Pembayaran dan integrasi pusat ditunda.

### Alur implementasi aman
Audit terarah (selesai) -> branch feature/member-portal -> schema/migrasi aditif + auth/UI Tahap 1 -> tes terisolasi inkindo_test_db -> review SQL dan backup MySQL terverifikasi -> izin eksplisit penerapan migrasi utama -> uji manual lokal -> commit/push/merge atas izin. Jangan mengarang kredensial test atau mengubah database utama untuk fixture otomatis.
