# RDK — Class Validity

Aplikasi web untuk memantau status kelas kapal (BKI Circular 15-SV-095): jendela waktu survei, reinstatement, scope & checklist,
dashboard armada, agenda/kunjungan survei, memo, dan Bulletin. Next.js 13 (static export) + Tailwind + Supabase. Bisa dipasang sebagai PWA dan
membaca data terakhir tanpa sinyal.

## Menjalankan

```bash
npm ci
cp .env.example .env.local   # isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev                  # http://localhost:3000
```

Tanpa variabel Supabase, aplikasi berjalan dalam **mode demo** (tanpa login, tanpa penyimpanan).

| Perintah | Fungsi |
| --- | --- |
| `npm test` | Tes logika (vitest) |
| `npm run typecheck` | Tipe kode aplikasi dan kode tes |
| `npm run lint` | ESLint |
| `npm run build` | Build statis ke `out/` |

CI (`.github/workflows/ci.yml`) menjalankan tes, tipe, lint, dan build pada setiap push/PR.

## Struktur

- `app/` — halaman: `/` menu, `/fleet` dashboard armada, `/class-validity`, `/bulletin`, `/audit`, `/admin`, `/login`.
- `lib/classValidity/` — aturan dan perhitungan murni (tanpa React/Supabase): `surveyRules`, `statusCalc`, `propulsiCalc`.
- `lib/classValidity/quickScope.ts`, `components/rumus/ScopeRumus.tsx` — tab **Rumus → Scope**: checklist scope survei untuk cek cepat di lapangan, tanpa agenda dan tanpa tanggal. Isi: jenis kapal, umur (atau nomor Renewal), survei (Annual, Intermediate, Renewal, Docking, Propeller Shaft), tanpa penggerak, notasi jangkar. Memakai `computeStatus` dan `ScopeModule` yang sama dengan Class Validity (prop `quick`), jadi aturan scope tidak ada dua versi. Tidak ada yang disimpan; dites di `tests/quickScope.test.ts`.
- `lib/materialCatalog.ts` — satu sumber daftar material dan komponen untuk Rumus (Material → Per produk Circular) dan pelacak Material Bangunan Baru: item Circular → prosedur ITS → material dasar (baja cor, round bar, pipa, pelat). `lib/electricalTests.ts` — uji generator/motor (Vol.IV Tabel 20.1; angka dari Vol.W Sec. 3 T.3.13: tegangan uji belitan, tahanan isolasi, overload, overspeed; kenaikan suhu heat run per kelas isolasi, Tabel 3.25) dan tegangan uji switchboard (Tabel 5.4 dan 5.5). `lib/pumpCasingAcceptance.ts` — angka batas material casing pompa/katup (M13): baja cor (Vol.V Sec. 7), besi nodular dan kelabu (Sec. 8 Tabel 8.1–8.5), paduan tembaga cor (Sec. 11 Tabel 11.10–11.11). `lib/sternTube.ts` — panjang bearing dan uji kekedapan stern tube (M18). ITS Part C yang sudah dimasukkan: H01–H12, M01–M18, E01–E03 (S01–S04 alat keselamatan belum, tidak ada item di Circular 185); acuan ke Rules di luar Vol.III dan Vol.V berstatus "menunggu". Dites di `tests/sternTube.test.ts`, `tests/pumpCasingAcceptance.test.ts` dan `tests/materialProcedures.test.ts`.
- `lib/surveyStatus.ts`, `lib/fleet.ts` — status survei per kapal dan ringkasan armada (satu sumber angka untuk semua halaman).
- `lib/offlineFetch.ts`, `public/sw.js` — cache bacaan data (IndexedDB) dan halaman (service worker). Perubahan data tetap butuh sinyal.
- `lib/optimisticLock.ts` — mencegah dua orang saling menimpa (kolom `version`).
- `lib/backup.ts`, `lib/restore.ts` — cadangan dan pemulihan JSON.
- `lib/uploads.ts`, `lib/fileSniff.ts` — unggah lampiran/gambar; isi file diperiksa, bukan hanya ekstensinya.
- `lib/newbuildingCertDocs.ts` — daftar dokumen sertifikasi Bangunan Baru (Interim dan Permanent, PKBB) dan penjaga tahap Sertifikasi; SQL-nya `sql/nb_doc_status.sql`. Tautan, revisi, penanggung jawab, dan target tanggal per dokumen memakai `sql/nb_doc_detail.sql` (opsional: tanpa SQL itu halaman Dokumen tetap berfungsi, fitur rincian tersembunyi).
- `lib/newbuildingDocExport.ts` — ekspor CSV daftar dokumen sertifikasi.
- `lib/newbuildingActions.ts`, `components/newbuilding/ActionList.tsx` — daftar "Perlu tindakan" di atas Tahapan (dokumen lewat target, uji tangki tidak lulus, angka sea trial di luar acuan, temuan Open, N/A wajib tanpa alasan). Hanya pengingat; fungsi murni, dites di `tests/newbuildingActions.test.ts`.
- `lib/fabricationRules.ts`, `components/rumus/nb/FabricationCalcs.tsx` — hitung penerimaan tahap Fabrication menurut IACS Rec. 47 Rev.10 Corr.1: Dimensional (Tabel 6.9 dan 6.6), Fit-up (alignment Tabel 7.1/7.2, gap Tabel 7.2/7.3/8.x, jarak las Tabel 8.7, tindakan Tabel 9.x), Visual (fairness Tabel 6.10/6.11, deformasi komponen Tabel 6.1/6.2/6.4), Keel deflection (Tabel 6.8), Levelling (twist cubic Tabel 6.6). Fungsi murni, hanya acuan (tidak mengubah status Tahapan); dites di `tests/fabricationRules.test.ts`. Tabel acuannya ada di `lib/newbuildingCriteria.ts`. Item Tahapan Fabrication: Dimensional, Fit up, Pemeriksaan visual, Keel deflection, Levelling, Leak test, Structural test (urutan di `lib/newbuildingStages.ts`; daftar temuan di `lib/newbuildingFindings.ts`).
- `lib/newbuildingInclining.ts`, `components/newbuilding/IncliningTracker.tsx` — tab Inclining di Bangunan Baru: checklist prosedur BKI R-31 (inclining test, 6 halaman) dengan angka acuan (bobot kurang ≤ 2%, surplus ≤ 4%, heel 1° sampai 4°, defleksi pendulum ≥ 15 cm, GM awal ≥ 0,20 m, list awal ≤ 0,5°, minimal 4 beban dan 2 perangkat ukur), foto bukti, dan N/A beralasan. Berlaku untuk semua jenis kapal; hanya pengingat, tidak mengubah status Tahapan. SQL-nya `sql/nb_inclining_status.sql` (meniru `nb_seatrial_status`; jalankan sekali). Tabel ini ikut cadangan dan pemulihan. Dites di `tests/newbuildingInclining.test.ts`.
- `lib/newbuildingBatteries.ts`, `components/newbuilding/BatteryTracker.tsx` — halaman Dokumen di Bangunan Baru (tautan "Daftar baterai", bukan tab alur): daftar baterai layanan esensial dan darurat (Vol.IV Sec. 2 C.8), jatuh tempo perawatan dan shelf life, serta hitung ventilasi Q = 110·I·n (VRLA 25 %). Hanya pengingat. SQL-nya `sql/nb_batteries.sql` (jalankan sekali). Ikut cadangan dan pemulihan. Dites di `tests/newbuildingBatteries.test.ts`.
- `lib/bulkActions.ts` — logika aksi massal (simpan bergelombang, berhenti di kegagalan pertama, pesan hasil, tandai N/A satu grup sea trial, structural test Tidak perlu). Dipakai Dokumen, Sea trial, dan Uji tangki; dites di `tests/bulkActions.test.ts`.
- Foto bukti uji (Sea trial dan Uji tangki): komponen `FindingPhotos` dengan `store={EVIDENCE_STORE}`; SQL-nya `sql/nb_evidence_photos.sql` (opsional: tanpa SQL itu bagian foto bukti tersembunyi). Tabel ini dan `nb_seatrial_status` ikut cadangan dan pemulihan.
- `components/` — UI; `components/classValidity/` untuk modul tab Class Validity.
- `components/newbuilding/CollapsibleRow.tsx` — baris satu-baris untuk item selesai/N/A di pelacak Bangunan Baru (`useRowCollapse`, `CompactRow`, `CollapseButton`); `NbTabs.tsx` — bar pindah antar pelacak satu proyek. Tes tampilan awalnya di `tests/collapsibleRow.test.tsx` (render server, tanpa DOM).
- `lib/attention.ts`, `components/AttentionPanel.tsx` — blok "Perlu perhatian" di beranda: pengingat Bulletin milik pengguna (7 hari ke depan atau terlewat), temuan Open Bangunan Baru (proyek aktif), dan antrean persetujuan untuk admin. Hanya pengingat; tidak tampil bila kosong. Sumber yang gagal dibaca ditulis sebagai catatan, bukan dihitung nol. Dites di `tests/attention.test.ts`.
- `app/bulletin/page.tsx` — halaman Bulletin: hanya keadaan, pemuatan data, dan aksi (simpan, hapus, setujui, draft). Tampilannya dipecah ke `components/bulletin/`: `BulletinList` (daftar), `BulletinDetail` (baca: hero, isi, lampiran, bagikan, komentar, entri terkait), `BulletinForm` (tulis/ubah + pratinjau), `EntryHero`, `ShareBar`, `RelatedEntries`, `BulletinComments`, `BodyText` (teks lama), `shared.ts` (tipe dan konstanta).
- `lib/bulletinMeta.ts` — estimasi waktu baca (200 kata/menit), entri terkait (tag sama = 2, kategori sama selain "Umum" = 1; hanya entri disetujui dan bukan "Hanya saya"), tautan bagikan (hanya entri publik). Dites di `tests/bulletinMeta.test.ts` dan `tests/bulletinView.test.tsx`.
- `lib/bulletinComments.ts`, `components/bulletin/BulletinComments.tsx` — komentar per entri; SQL-nya `sql/bulletin_comments.sql` (opsional: tanpa SQL itu bagian komentar tersembunyi). Hanya pengguna login yang melihat; hanya akun disetujui atau admin yang menulis; hapus oleh penulis atau admin; tidak ada edit. Komentar ikut terhapus bila entrinya dihapus, dan belum ikut cadangan JSON. Dites di `tests/bulletinComments.test.ts`.
- `lib/restoreExtra.ts` — pemulihan Bulletin, komentar Bulletin, pengaturan laporan, dan jenis kapal sendiri (aturan sama dengan `restore.ts`: hanya menambah, hanya milik akun sendiri). Dites di `tests/restoreExtra.test.ts`.
- `lib/offlineQueue.ts`, `lib/offlineQueueStore.ts` — mesin antrean perubahan offline (tambah dengan id buatan klien, ubah dengan version dasar, hapus; peleburan per baris; konflik tidak pernah menimpa). **Belum disambungkan ke layar mana pun**: lihat bagian "Antrean offline" di bawah. Dites di `tests/offlineQueue.test.ts`.
- `supabase/functions/approval-mail/`, `supabase/functions/_shared/approvalMail.ts`, `lib/approvalRun.ts`, `lib/sendMail.ts`, `scripts/send-approvals.ts`, `.github/workflows/approvals.yml`, `sql/approval_notify.sql`, `components/admin/ApprovalMailSwitch.tsx` — email akun disetujui (lihat bagian "Email akun disetujui").
- `lib/checklistDraft.ts` — isian hasil uji dan pilihan material komponen di checklist material (Rumus dan pelacak Material) disimpan di perangkat (localStorage) per prosedur dan per komponen, dipulihkan otomatis saat tab dibuka lagi, dan dibuang setelah 7 hari tanpa perubahan. Tidak masuk database dan tidak terikat kapal. Dites di `tests/checklistDraft.test.ts`.
- `lib/checklistStore.ts` dan `components/rumus/nb/useRemoteRow.ts` — di pelacak Material (ada proyek dan item), hasil checklist dan pilihan material komponen juga disimpan di server, tabel `nb_material_checks` (satu baris per proyek, item, komponen, dan prosedur; kolom `version` dan penguncian edit bersamaan seperti `nb_material_status`). SQL-nya `nb_material_checks.sql`, dijalankan sekali di Supabase → SQL Editor. Opsional: tanpa tabel itu, checklist tetap jalan dengan simpanan perangkat. Data server menang atas simpanan perangkat; tabel ikut cadangan dan pemulihan. Dites di `tests/checklistStore.test.ts`.
- `lib/checklistReport.ts` dan `lib/checklistDocx.ts` — susunan laporan dari checklist material (logika murni) dan ekspornya ke Word (A4 tegak, kepala kapal/lokasi/surveyor untuk diisi tangan). Tombol "Unduh Word" ada di checklist material; checklist kosong juga bisa diunduh sebagai formulir cetak. Dites di `tests/checklistReport.test.ts`.
- `lib/dateFmt.ts` — satu-satunya pemformat tanggal DD/MM/YYYY untuk tampilan pelacak.

## Cadangan dan pemulihan

- **Ikut cadangan (JSON):** kapal, agenda, pembaruan manual, Bulletin, komentar Bulletin, pengaturan laporan, jenis kapal sendiri, riwayat perubahan, semua tabel Bangunan Baru, serta daftar akun (`profiles`) dan `admins` sebagai arsip.
- **Bisa dipulihkan dari aplikasi:** kapal, agenda, pembaruan manual, dan tabel Bangunan Baru. Yang lain hanya ada di file JSON dan dipulihkan manual.
- **Tidak ikut:** berkas di Storage (`bulletin-files`, `bulletin-private`, `newbuilding-photos`); yang tersimpan hanya tautannya.

## Pengingat email mingguan

`lib/reminderDigest.ts` (isi email dan hitungan tenggat laporan, fungsi murni, dites di `tests/reminderDigest.test.ts` dan `tests/reportDigest.test.ts`), `lib/smtpMail.ts` (pengirim SMTP tanpa paket tambahan) dan `scripts/send-reminders.ts` (membaca data, memilih isi, mengirim).
Dijalankan GitHub Actions `.github/workflows/reminders.yml` setiap Senin 08.00 WIB; bisa dijalankan manual (Actions → Pengingat email → Run workflow). Isian manual: **dry_run** (aktif secara bawaan; hanya mencetak) dan **test_to** (mode tes: semua email dialihkan ke alamat itu, maksimal 3, dan saklar utama Admin diabaikan).

**Saklar di halaman Admin** (tabel `app_settings`, hanya admin yang bisa membaca dan mengubah):
- `email_reminders` = `on` / `off`: saklar utama. Tidak ada baris = mati. Bila bukan `on`, atau pengaturan gagal dibaca, tidak ada email yang dikirim.
- `email_reminders_reports` dan `email_reminders_surveys` = `on` / `off`: isi email (laporan, survei). Tidak ada baris = aktif. Keduanya mati = tidak ada email.

Satu email per pemilik data berisi, laporan lebih dulu:
- **Laporan** yang belum selesai: batas = tanggal inspeksi selesai + 7 hari (sama dengan aplikasi). Agenda lama tanpa kunjungan dan lewat batas lebih dari 30 hari dianggap sudah dilaporkan.
- **Survei** yang lewat batas atau batasnya dalam 30 hari. Yang lewat batas lebih dari 1 tahun diringkas menjadi satu baris.
- Tiap bagian menampilkan maksimal 10 baris. Pengingat Bulletin tidak ikut email.

Tidak ada isi, tidak ada email. Hanya akun yang disetujui dan punya email di `profiles` yang menerima; data akun lain tidak pernah masuk ke email seseorang. Bila kapal, agenda selesai, pembaruan manual, atau data laporan gagal dibaca, tidak ada email yang dikirim.

Cara kirim (pilih satu; bila `SMTP_USER` dan `SMTP_PASS` terisi, SMTP yang dipakai):
- **Gmail/SMTP:** secret `SMTP_USER` (alamat Gmail) dan `SMTP_PASS` (App Password, bukan kata sandi Gmail). Opsional `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`.
- **Resend:** secret `RESEND_API_KEY` dan `MAIL_FROM`. Tanpa domain terverifikasi, Resend hanya mengirim ke email pemilik akunnya.

Secret lain (GitHub → Settings → Secrets and variables → Actions): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (kunci service role, **jangan** ditaruh di variabel `NEXT_PUBLIC_*` atau di repo), dan opsional `APP_URL` (tautan "Buka aplikasi", mis. `https://domain-anda`).
Belum ada pengaturan berhenti berlangganan per akun; bila dibutuhkan, tambahkan kolom di `profiles` dan saring di `digestsByOwner`.

## Email akun disetujui

Begitu admin menekan **Setujui**, anggota menerima email berisi tautan ke `/login`. Alurnya:

1. Database Webhook pada tabel `profiles` (event Update) memanggil Edge Function `supabase/functions/approval-mail/index.ts`.
2. Fungsi itu hanya bertindak bila `approved` berubah dari false ke true dan saklar `email_approval` = `on`. Ia **tidak mengirim email sendiri**: ia memicu GitHub Actions `.github/workflows/approvals.yml`.
3. Workflow menjalankan `scripts/send-approvals.ts` (logika di `lib/approvalRun.ts`, dites di `tests/approvalRun.test.ts`). Script mengirim email ke tiap akun disetujui yang `profiles.approval_notified_at`-nya kosong, lewat pengirim yang sama dengan pengingat mingguan (`lib/sendMail.ts`: Gmail/SMTP bila `SMTP_USER` dan `SMTP_PASS` terisi, bila tidak Resend). Penanda diklaim sebelum kirim, jadi tidak ada email ganda; bila kirim gagal, klaim dilepas dan dicoba lagi pada putaran berikutnya.
4. Sekali sehari (08.30 WIB) workflow berjalan sendiri sebagai jaring pengaman bila pemicu terlewat. Email biasanya tiba 1-2 menit setelah Setujui.

Isi email: `supabase/functions/_shared/approvalMail.ts` (fungsi murni, dites di `tests/approvalMail.test.ts`). Mencabut persetujuan mengosongkan penanda, jadi persetujuan berikutnya mengirim email lagi.

Pasang sekali:
1. Supabase → SQL Editor: jalankan `sql/approval_notify.sql` (akun yang sudah disetujui ditandai terkirim; tidak ada email susulan).
2. GitHub → Settings → Secrets and variables → Actions: isi `SMTP_USER` (alamat Gmail) dan `SMTP_PASS` (App Password Gmail, perlu verifikasi 2 langkah aktif). `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `APP_URL` sudah ada dari pengingat.
3. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained: token untuk repo ini saja, izin **Actions: Read and write**. Salin tokennya.
4. Supabase → Edge Functions → fungsi `approval-mail` (isi dengan kode `index.ts`) → Secrets: `WEBHOOK_SECRET` (string acak), `GH_TOKEN` (token tadi), `GH_REPO` (`pemilik/nama-repo`), opsional `GH_REF` (bawaan `main`).
5. Supabase → Database → Webhooks: tabel `profiles`, event **Update**, tipe Supabase Edge Functions → fungsi itu, POST, header `x-webhook-secret` berisi nilai `WEBHOOK_SECRET` yang sama.
6. Halaman Admin → nyalakan **Email akun disetujui** (tanpa baris = mati).

Mencoba: buat akun uji, setujui, lalu lihat GitHub → Actions → "Email akun disetujui" dan Edge Functions → Logs. Jawaban fungsi `skipped` menyebut alasannya. Workflow bisa dijalankan manual dengan `dry_run` untuk pratinjau. Token GitHub fine-grained punya masa berlaku (maksimal 1 tahun); bila kedaluwarsa, fungsi menjawab `GitHub 401` dan jaring pengaman harian tetap mengirim.

## Antrean offline (rencana)

Mesin antrean sudah ada dan dites, tetapi **belum dipakai**. Selama belum disambungkan, aturan lama berlaku: menyimpan perubahan butuh sinyal.
Menyambungkannya mengubah prinsip itu, jadi lakukan satu modul dulu (mis. temuan Bangunan Baru):

1. Tambah/ubah/hapus lewat `enqueue(...)` dan tampilkan hasilnya secara optimistis; kirim dengan `flushQueue(...)` saat online dan di awal aplikasi.
2. Tampilkan penanda "N menunggu dikirim" dan daftar item `konflik`/`gagal` dengan tombol Ulangi, Timpa, dan Buang (`retryItem`, `discardItem`).
3. Tambah baris memakai id buatan klien (`crypto.randomUUID()`); pastikan kolom `id` tabelnya menerima nilai dari klien.
4. Kosongkan antrean saat keluar akun hanya bila sudah kosong; bila masih ada isi, beri peringatan.

## Prinsip yang dijaga

1. **Data tidak lengkap tidak boleh menghasilkan status survei.** Bila kapal, agenda selesai, atau pembaruan manual gagal dibaca,
   dashboard menampilkan galat, bukan angka dari data kosong.
2. **Tabel besar dibaca dengan paging** (`fetchAllRows`), karena Supabase memotong hasil diam-diam di sekitar 1.000 baris.
3. **Aturan survei ditulis di satu tempat** (`lib/classValidity/surveyRules.ts`) dan dijaga tes. Tambah kasus nyata yang sudah
   diverifikasi ke `REAL_CASES` di `tests/fixtures/cases.ts` setiap kali aturan diubah.

## Istilah di layar

Satu daftar supaya bahasa tidak campur. Nama uji dan istilah teknis kelas tetap dalam bahasa Inggris; kata status dan perintah dalam bahasa Indonesia.

- **Tetap Inggris** (nama teknis): Leak test, Structural test, Fit up, Sea trial, Class, Statutory, Interim, Permanent, Open / Closed (status temuan dan gambar).
- **Indonesia:** Belum, Selesai, Lulus, Tidak lulus, Tidak perlu, N/A, Ada, Menyusul, Tambah, Ubah, Arsipkan, Ringkas.
- Jangan pakai singkatan "Leak" / "Struct" atau "uji struktural" untuk nama uji; tulis **Leak test** dan **Structural test**.
- Teks rekap punchlist mengikuti aturan yang sama (lihat `lib/punchlist.ts`).

## Deploy

Hosting statis (Cloudflare Pages). Isi variabel lingkungan di dashboard hosting. Header keamanan (CSP, dll.) ada di `public/_headers`.
Database, RLS, dan bucket Storage (`bulletin-files`, `bulletin-private`) dikelola di Supabase.