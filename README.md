# Piket Siaga Nataru · ULP Gunungsitoli

Situs statis untuk GitHub Pages. Tidak memerlukan build step atau backend: `index.html`, `style.css`, `app.js`, `schedule.js`, dan `assets/` bisa dipublikasikan langsung dari root repositori.

## Menjalankan lokal

Buka `index.html` di browser. Beberapa fitur browser lebih konsisten saat dijalankan melalui server lokal, misalnya `python -m http.server`.

## Memperbarui jadwal

Edit `schedule.js`. Tambahkan satu objek ke `schedules` untuk setiap tanggal yang sudah dicek. Bentuknya:

```js
{ date: '2026-12-19', areas: [
  { name: 'GH Faekhu', shifts: { Pagi: 'Nama petugas', Sore: 'Nama petugas', Malam: 'Nama petugas' } }
] }
```

Filter dan cetak PDF hanya menyertakan baris yang tersedia di `schedules`. Jadwal untuk seluruh tanggal **18 Desember 2026–8 Januari 2027** dan 10 area telah ditranskripsi dari kedua foto. Karena sumbernya foto, mohon periksa ulang ejaan nama yang tampak kurang jelas. Jam shift mengikuti konfirmasi: Pagi 08.00–16.00, Sore 16.00–22.00, Malam 22.00–08.00 WIB.

## Menerbitkan ke GitHub Pages

Unggah isi folder `outputs` ke repositori, lalu pilih Settings → Pages → Deploy from a branch dan folder root.

Logo/favikon SVG dan tujuh ilustrasi teknisi dengan variasi pose tersimpan di `assets/`.


