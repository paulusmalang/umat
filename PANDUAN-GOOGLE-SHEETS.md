# Panduan: database di Google Sheets

Hasil akhir: situs tetap di GitHub Pages, tetapi semua data tersimpan di satu Google Sheet milik Anda. Sebuah skrip Google Apps Script (`sheets/Code.gs`) menjadi "server" yang membaca dan menulis Sheet itu. Aturan akses (admin, umat, tamu) dijaga oleh skrip tersebut.

**Login:** email dan kata sandi seperti sekarang. Akun disimpan di tab `Pengguna`, kata sandi hanya berupa hash (tidak bisa dibaca). Lupa kata sandi dikirim lewat email Google Anda.

**Kode Supabase tetap ada.** Anda bisa kembali kapan saja dengan mengembalikan `config.js` lama.

## Tahap A. Pindahkan data dari Supabase (lewati jika mulai dari nol)
1. Pastikan situs masih memakai Supabase (`config.js` lama), lalu login sebagai admin.
2. Buka menu **Impor Excel**, cari kartu **Pindah ke Google Sheets**, klik **Unduh file migrasi**. File berisi seluruh data beserta ID dan relasinya, dalam format yang persis sama dengan tab Sheet.
3. Buka drive.google.com, unggah file itu, klik kanan, **Buka dengan > Google Sheets**, lalu **File > Simpan sebagai Google Spreadsheet**. Beri nama, misalnya `Database Umat Santo Paulus`.
4. Periksa tab: `Keluarga`, `Anggota`, `Jadwal`, `Kunjungan`, `Pengguna`, `Riwayat`, `Pengaturan`. Jangan ubah judul kolom di baris 1.

Catatan: akun pengguna ikut tersalin **tanpa kata sandi**. Saat pertama masuk, setiap pengguna klik **Lupa kata sandi** untuk membuat kata sandi baru. Riwayat perubahan lama tidak ikut dipindah.

Mulai dari nol? Buat Google Sheet kosong. Tab dibuat otomatis di Tahap B langkah 5.

## Tahap B. Pasang server (Apps Script)
1. Di Google Sheet tadi buka **Extensions > Apps Script**.
2. Hapus kode contoh, lalu tempel seluruh isi `sheets/Code.gs`.
3. Isi tiga baris di bagian atas:
   - `APP_URL`: alamat situs Anda di GitHub Pages, misalnya `https://nama.github.io/dataumat/`. **Wajib**, karena tautan reset kata sandi dikirim ke alamat ini saja.
   - `EMAIL_ADMIN`: email admin pertama (boleh sama dengan akun Google Anda).
   - `SANDI_ADMIN`: kata sandi admin (minimal 6 karakter).
4. Klik **Simpan** (ikon disket).
5. Pilih fungsi `siapkan` di menu atas, klik **Run**. Pada layar izin: **Review permissions > pilih akun > Advanced > Go to … (unsafe) > Allow**. Peringatan ini normal karena skrip dibuat sendiri.
6. Pilih fungsi `aturAdmin`, klik **Run**. Admin sudah dibuat.
7. **Kosongkan lagi `EMAIL_ADMIN` dan `SANDI_ADMIN`** di kode, lalu Simpan. Jangan biarkan kata sandi tertulis di skrip.
8. Klik **Deploy > New deployment**, ikon roda gigi, pilih **Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - Klik **Deploy**, lalu salin **Web app URL** (berakhiran `/exec`).

"Anyone" berarti alamat itu bisa dipanggil siapa saja, tetapi setiap permintaan data tetap butuh login atau mode tamu. **Sheet-nya sendiri jangan dibagikan** ke siapa pun selain pengurus yang memang perlu mengedit langsung.

## Tahap C. Hubungkan situs
1. Salin isi `config.sheets.contoh.js` ke `config.js`, lalu isi `SHEETS_URL` dengan Web app URL tadi. Dua baris Supabase di bawahnya biarkan.
2. Unggah **seluruh isi folder** ini ke GitHub (folder baru: `sheets/`, `tests/`, dan file `js/backend-sheets.js`), lalu tekan Ctrl+F5 di situs.
3. Simpan salinan `config.js` lama jika ingin bisa kembali ke Supabase.

## Tahap D. Uji
- [ ] Login admin dengan `EMAIL_ADMIN` dan `SANDI_ADMIN` tadi.
- [ ] Data keluarga dan umat tampil sesuai data lama.
- [ ] Akun hasil migrasi: **Lupa kata sandi**, buka tautan di email, buat kata sandi baru, lalu masuk.
- [ ] Daftar akun uji, setujui di tab **Akun**, masuk: hanya satu keluarga yang terlihat.
- [ ] Mode tamu: data tampil tanpa No KK dan tanggal lahir.

## Perawatan
- **Mengubah `Code.gs`:** setelah edit, **Deploy > Manage deployments > ikon pensil > Version: New version > Deploy**. URL tetap sama.
- **Cadangan:** Google Sheets menyimpan riwayat versi (**File > Version history**). Tetap unduh **cadangan lengkap** dari menu Impor Excel tiap bulan.
- **Mengedit langsung di Sheet** boleh, misalnya merapikan data atau menyetujui akun. Jangan ubah judul kolom, jangan sisipkan kolom, dan jangan hapus kolom `ID`.
- **Menyetujui atau mencabut akun** lewat tab Akun di aplikasi, atau ubah kolom `Status` di tab `Pengguna` (`aktif`, `pending`, `ditolak`).

## Batasan yang perlu diketahui
- **Kecepatan:** tiap aksi butuh sekitar 1 sampai 3 detik, lebih lambat dari Supabase. Data dimuat sekali saat masuk dan setelah menyimpan.
- **Kuota Google:** email reset dibatasi sekitar 100 per hari untuk akun biasa, dan skrip punya batas waktu serta jumlah eksekusi harian. Untuk satu lingkungan masih jauh di bawah batas.
- **Keamanan:** perlindungan bergantung pada skrip dan pada siapa yang bisa membuka Sheet. Kata sandi disimpan sebagai hash dengan salt, dan login dikunci 10 menit setelah 5 kali salah. Tingkat keamanannya di bawah Supabase, jadi batasi akses Sheet.
- **Tidak real-time:** perubahan orang lain baru terlihat setelah muat ulang atau setelah Anda menyimpan sesuatu.

## Pemecahan masalah
| Pesan | Arti dan solusi |
|---|---|
| "config.js belum diisi dengan alamat Web App…" | `SHEETS_URL` masih contoh. Isi dengan URL berakhiran `/exec`. |
| "Tidak bisa terhubung ke Google Sheets…" | Internet bermasalah, atau Web app belum di-deploy dengan akses **Anyone**, atau URL salah. |
| "Balasan server tidak valid…" | URL bukan Web app, atau skrip error. Buka URL di browser, harus tampil `API Pendataan Umat aktif`. |
| "Sheet … belum ada. Jalankan siapkan()" | Jalankan fungsi `siapkan` di editor Apps Script. |
| "APP_URL belum diisi" | Isi `APP_URL` di `Code.gs`, simpan, lalu deploy versi baru. |
| "Akun ini berasal dari sistem lama…" | Akun hasil migrasi belum punya kata sandi. Klik Lupa kata sandi. |
| "Terlalu banyak percobaan" | Tunggu 10 menit. |

## Pengujian otomatis (opsional, untuk pengembang)
`tests/mock-server.js` menjalankan `Code.gs` dengan layanan Google tiruan, dan `tests/e2e-sheets.py` menguji alur login, persetujuan, tamu, reset kata sandi, dan impor lewat tampilan. Jalankan `node tests/mock-server.js` di satu terminal, lalu `python3 tests/e2e-sheets.py` (butuh Playwright) di terminal lain.
