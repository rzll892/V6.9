RIZ STUDIO V6.9
Kinetic Sketch, Storyboard & Voice Over Studio

ISI PAKET
- index.html, app.js, style.css, sw.js, manifest.json, icon-192.png, icon-512.png
- README-V6.9.txt, CHANGELOG-V6.9.txt

LANGKAH PENTING SEKALI SAJA: mp4-muxer LOKAL
1. Buka alamat ini di browser dan simpan isinya:
   https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.min.js
2. Simpan sebagai  mp4-muxer.min.js  di folder yang sama dengan index.html.
3. Unggah bersama berkas lain. Aplikasi memakai berkas lokal lebih dulu dan CDN hanya bila berkas tidak ada.
Tanpa langkah ini aplikasi tetap jalan memakai CDN seperti V6.8.

CARA MENJALANKAN
- Unggah semua isi folder ke hosting HTTPS dengan struktur tetap, atau jalankan lewat localhost. Jangan buka index.html langsung dari berkas.
- Setelah deploy, muat ulang dua kali agar Service Worker V6.9 aktif.

TOMBOL REKAM
- HP: bilah besar di atas tab bawah. Komputer: bagian atas halaman.
- Cek MP4: panel Visual > Ekspor MP4 & Cek Dukungan.

KOMPATIBILITAS
- Ekspor MP4 butuh WebCodecs + H.264 (Chrome/Edge terbaru). Audio butuh AudioEncoder; bila tidak ada, Anda akan diberi peringatan setelah unduh.
- Perekaman mikrofon butuh HTTPS atau localhost dan izin pengguna.
- Proyek dan media tersimpan lokal di browser, bukan di cloud.
