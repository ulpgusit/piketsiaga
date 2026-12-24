# Piket Siaga · ULP Gunungsitoli

Situs statis (tanpa build, tanpa server) untuk GitHub Pages atau hosting statis apa pun.

| File | Isi |
|---|---|
| `index.html`, `style.css`, `app.js` | Halaman publik |
| `schedule.js` | **Data jadwal** (satu-satunya file yang berubah saat jadwal diperbarui) |
| `themes.js`, `tema-idulfitri.css` | Tema acara (Nataru, Idul Fitri), label bawaan, dan hiasan |
| `admin.html`, `admin.css`, `admin.js` | Halaman admin ber-PIN |
| `xlsx-import.js` | Pembaca Excel (.xlsx) di peramban, tanpa pustaka luar |
| `favicon.svg`, `assets/logo.svg` | Logo perisai + pohon natal + petir |
| `favicon-idulfitri.svg`, `assets/logo-idulfitri.svg` | Logo tema Idul Fitri |
| `assets/teknisi-*.png` | Ilustrasi teknisi |
| `assets/template-jadwal-piket.xlsx` | Contoh format Excel untuk impor |

## Fitur halaman publik
- **Piket sekarang**: kartu giliran yang sedang berjalan (otomatis mengikuti jam WIB, termasuk shift Malam yang melewati tengah malam), sisa waktu shift, giliran sebelumnya/berikutnya, koordinator & K3L, tim standby.
- **Jadwal harian**: pilih tanggal → tabel semua area × Pagi/Sore/Malam. Tanggal Natal & Tahun Baru ditandai.
- **Cari petugas**: ketik nama → semua giliran orang itu + giliran berikutnya. Bisa dibagikan sebagai tautan: `index.html?nama=Yasato%20Hulu#cari`.
- **Salin teks** (siap tempel ke WhatsApp), **bagikan kartu gambar** (PNG), **cetak/PDF** per tanggal atau seluruh periode (lengkap dengan penandatangan).
- **Hubungi petugas**: ikon WhatsApp di samping setiap nama (kartu piket, koordinator, tabel harian) membuka chat WhatsApp dengan pesan otomatis berisi shift/tanggal/area; kartu pencarian petugas juga punya tombol Telepon. Nomor diambil dari `contacts` di `schedule.js`.
- Hitung mundur Natal/Tahun Baru, salju, lampu natal (dimatikan otomatis bila perangkat meminta “kurangi gerakan”).

## Memperbarui jadwal (admin)
1. Buka `admin.html` (tautan **Admin** di kaki halaman), masukkan PIN.
2. **Periode & info** → ubah tanggal mulai/selesai, jam shift, standby, penandatangan.
3. Isi jadwal dengan salah satu cara:
   - **Editor jadwal**: ketik di tabel (tampilan *Matriks* seperti Excel atau *Per tanggal*). Blok sel dari Excel bisa disalin lalu ditempel (Ctrl+V). Admin juga memeriksa sel kosong, petugas dobel di giliran yang sama, dan nama yang mirip (kemungkinan salah ketik).
   - **Impor Excel**: unggah .xlsx dengan format yang sama seperti `assets/template-jadwal-piket.xlsx`.
   - **Kontak petugas**: edit nomor WhatsApp, atau impor Excel data karyawan (kolom NAMA & NO. HP). Admin menandai nama di jadwal yang tidak ada di daftar kontak dan menyarankan nama resminya (mis. "Tulus Dawolo" → "Tulus Indah Selvin Mustika Dawolo") dengan tombol **Samakan semua**.
   - **Unduh Excel (jadwal + kontak)** di tab Terbitkan: menghasilkan .xlsx berformat sama dengan template (sheet *Jadwal Piket*) plus sheet *Kontak*. File ini bisa diedit di Excel lalu diunggah kembali lewat **Impor Excel** (jadwal dan kontak terbaca sekaligus) atau tab **Kontak petugas**.
4. **Terbitkan**:
   - **Pratinjau** dulu (hanya terlihat di perangkat Anda).
   - **Unduh schedule.js** lalu ganti file `schedule.js` di repositori/hosting, **atau**
   - **Terbitkan langsung ke GitHub**: isi owner/repo/branch dan *fine-grained personal access token* dengan izin `Contents: Read and write` hanya untuk repositori ini.

Draf tersimpan otomatis di peramban (localStorage) sampai diterbitkan.

## Tema & label
Tab **Tema & label** di admin: pilih tema, atur tanggal 1 Syawal, dan ubah judul atau label (termasuk jabatan koordinator). Pilihan tersimpan di `schedule.js` (`theme`, `eventDate`, `labels`). Contoh tampilan tanpa menerbitkan: `index.html?tema=idulfitri`.

## Arsip periode
Saat periode baru dibuat (atau Excel dengan tanggal yang sama sekali baru diimpor), jadwal lama masuk `archives` di `schedule.js`. Kelola di admin, tab **Periode & info** → **Arsip periode**: lihat, unduh Excel, jadikan aktif lagi, atau hapus. Pengunjung membukanya dari bagian Jadwal harian, atau lewat `index.html?arsip=2026-12-18_2027-01-08`. Nomor kontak tidak ditampilkan di arsip.

## Mengganti PIN
PIN tidak disimpan sebagai teks, melainkan hash SHA-256 dari `piket-siaga:<PIN>` di `admin.js` (konstanta `PIN_HASH`). Untuk PIN baru, jalankan di PowerShell lalu salin hasilnya ke `PIN_HASH`:

```powershell
$s=[Security.Cryptography.SHA256]::Create(); ($s.ComputeHash([Text.Encoding]::UTF8.GetBytes('piket-siaga:PINBARU')) | % { $_.ToString('x2') }) -join ''
```

**Menghubungkan HP admin lain:** di perangkat yang sudah terhubung, buka tab Terbitkan lalu klik **Tampilkan QR**. Pindai dengan kamera HP baru dan masukkan PIN. QR berisi token GitHub, jadi jangan difoto atau dibagikan. Jika bocor, hapus token di GitHub lalu buat yang baru.

**Catatan privasi:** nomor HP di `schedule.js` dapat dilihat siapa pun yang membuka situs. Hanya nama, nomor, dan unit yang disimpan (NIP, email, alamat, agama tidak ikut).

**Catatan keamanan:** karena situs ini statis, PIN hanya mengunci *tampilan admin*. Yang benar-benar melindungi data adalah akses ke repositori/hosting (token GitHub). Jangan simpan token di komputer bersama.

## Menjalankan lokal
Buka `index.html` langsung di peramban sudah cukup untuk halaman publik. Admin (PIN & impor Excel) butuh `https://` atau `localhost`, mis. `python -m http.server` lalu buka `http://localhost:8000/admin.html`.

Untuk menguji tampilan pada waktu tertentu: `index.html?waktu=2026-12-25T10:00`.

## Menerbitkan ke GitHub Pages
Unggah seluruh isi folder ini ke root repositori → Settings → Pages → Deploy from a branch → `main` / root.
