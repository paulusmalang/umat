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

## Lagu Misa dan setlist (khusus mode Google Sheets)

Menu **Lagu Misa** menampilkan pustaka lagu dari sebuah folder Google Drive, dan jadwal **Tugas Koor** serta **Latihan Koor** bisa diberi daftar lagu (setlist) per misa.

**1. Siapkan folder di Drive**
- Isi folder: file **PDF** atau **gambar** (JPG, PNG). Format lain diabaikan. File di atas 6 MB juga diabaikan.
- Satu subfolder = satu bagian misa, misalnya `01 Pembukaan`, `02 Tuhan Kasihanilah`, `03 Komuni`. Awalan angka dipakai untuk mengatur urutan dan tidak ditampilkan.
- File yang berada langsung di folder utama masuk bagian **Lain-lain**. Subfolder di dalam subfolder ikut bagian tingkat pertamanya.
- Nomor di awal nama file (misalnya nomor buku nyanyian) tetap ditampilkan sebagai bagian dari judul.
- Folder **tidak perlu dibagikan** ke siapa pun. Skrip membacanya dengan izin Anda, dan hanya file di dalam folder itu yang bisa dibuka lewat aplikasi.

**2. Hubungkan**
1. Buka folder di Drive. Alamatnya berbentuk `https://drive.google.com/drive/folders/XXXXXXXX`. Salin bagian `XXXXXXXX`.
2. Tempel `Code.gs` versi terbaru di Apps Script, lalu isi lagi `APP_URL` dan `FOLDER_LAGU` (isi folder tadi). Menempel kode baru menimpa isian lama, jadi `APP_URL` perlu diisi ulang.
3. Jalankan fungsi `siapkan` (menambah kolom `Lagu` di tab Jadwal) lalu fungsi `ujiLagu`. Setujui izin akses Drive jika diminta. Lihat hasilnya di **Execution log**, berupa jumlah lagu dan nama bagian.
4. **Deploy > Manage deployments > pensil > New version > Deploy.**
5. Unggah `js/lagu.js`, `js/app.js`, `js/backend-sheets.js`, `js/data-tools.js`, `css/app.css`, `index.html`, dan `sw.js` ke GitHub, lalu Ctrl+F5.

**3. Pemakaian**
- **Lagu Misa:** cari judul atau pilih bagian. Klik lagu untuk membaca. Ada tombol lagu sebelumnya dan berikutnya, A− dan A+ untuk memperbesar, dan layar penuh. Di komputer, tombol panah kiri dan kanan serta Esc juga bekerja.
- **Setlist:** buka **Jadwal**, pilih Tugas Koor atau Latihan Koor, klik **Tambah jadwal** atau **Ubah**, lalu isi **Daftar lagu**: ketik judul, klik untuk menambah, atur urutan dengan tombol panah, dan hapus dengan tombol silang. Daftar tampil pada kartu jadwal. Klik judul untuk membuka lagu, lalu pindah antar lagu dengan tombol berikutnya.
- **Daftar lagu di-cache 15 menit.** Setelah mengubah isi folder, admin klik **Segarkan daftar**.

**4. Siapa yang bisa melihat**
- Admin dan umat yang login: bisa.
- Tamu: **tidak** (bawaan). Admin dapat menyalakannya lewat saklar **Lagu Misa untuk tamu** di tab Akun. Lirik lagu biasanya berhak cipta, jadi sebaiknya dibatasi untuk umat yang login.

**Catatan teknis**
- PDF digambar dengan pustaka pdf.js yang dimuat dari internet (cdnjs). Jika gagal dimuat, PDF tampil memakai penampil bawaan browser, atau lewat tombol **Buka PDF di tab baru**. Penampil bawaan di HP Android kadang hanya menampilkan unduhan.
- Setelah dibuka, lagu disimpan sementara di memori browser, jadi membuka ulang atau pindah ke lagu berikut lebih cepat. Lagu berikut dimuat lebih dulu di latar belakang.
- Menu ini tidak muncul di mode Supabase.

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
`tests/mock-server.js` menjalankan `Code.gs` dengan layanan Google tiruan (termasuk Drive). `tests/e2e-sheets.py` menguji alur login, persetujuan, tamu, reset kata sandi, dan impor, sedangkan `tests/e2e-lagu.py` menguji Lagu Misa dan setlist. Jalankan `node tests/mock-server.js` di satu terminal, lalu `python3 tests/e2e-sheets.py` (butuh Playwright) di terminal lain.
