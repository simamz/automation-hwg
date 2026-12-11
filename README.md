# QA Mart POS Automation

Automation E2E QA Mart POS untuk desktop Chromium menggunakan Playwright Test, JavaScript CommonJS, dan Page Object Model (POM). Suite mencakup 17 test di 8 file spec, dengan reporter console, Markdown, Playwright HTML, dan Allure Report 3.

## Setup

Gunakan Node.js 24 dan jalankan perintah berikut dari root repository di PowerShell.

```powershell
npm.cmd ci
npx.cmd playwright install chromium
Copy-Item -LiteralPath '.env.example' -Destination '.env' -NoClobber
```

Jika `.env` sudah ada, lengkapi secara lokal dengan variabel dari `.env.example`.

| Variabel | Penggunaan |
| --- | --- |
| `BASE_URL` atau `UI_BASE_URL` | URL UI assessment. Konfigurasi memilih `BASE_URL` terlebih dahulu dan memakai `UI_BASE_URL` jika kosong. |
| `API_BASE_URL` | Opsional untuk validasi API yang terdokumentasi di tahap berikutnya. |
| `QA_MART_TEST_PASSWORD` | Password bersama untuk empat akun assessment. Simpan nilainya di `.env` lokal. |

`test-data/qamart/users.json` menyimpan email, role, status, nama tampilan yang terverifikasi, dan referensi variabel password. Akun default adalah `andi`. `test-data/qamart/sales.json` menyimpan input dan nilai pembanding dari test case, dengan nominal berupa angka rupiah.

## Menjalankan test dan membuka report

```powershell
# Lihat daftar test tanpa eksekusi
npm.cmd test -- --list --reporter=list

# Jalankan seluruh suite, satu spec, atau satu ID
npm.cmd test
npm.cmd run test:spec -- tests/qamart/ui/authentication/login.spec.js
npm.cmd run test:spec -- tests/qamart/ui/authentication/login.spec.js --grep AUTH-001
npm.cmd run test:spec -- tests/qamart/ui/checkout/cash-checkout.spec.js
npm.cmd run test:smoke
npm.cmd run test:regression

# Buka Playwright HTML
npm.cmd run report:html

# Buat dan buka Allure HTML
npm.cmd run report:generate
npm.cmd run report:open
```

| Output | Lokasi dan cara pakai |
| --- | --- |
| Markdown | Setiap eksekusi test dengan konfigurasi standar membuat file baru di `reports/`, termasuk run yang gagal. Format nama `qa-mart-pos-YYYY-MM-DD_HH-mm-ss-SSS.md` memakai waktu mulai dalam WIB. Isinya mencakup ID dan judul test, project, durasi, status, serta step, lokasi sumber, dan pesan error saat gagal. |
| Playwright HTML | Dibuat otomatis di `playwright-report/`. Buka dengan `npm.cmd run report:html` untuk melihat hasil, langkah test, screenshot, dan trace. |
| Allure | Hasil mentah masuk ke `allure-results/`. Jalankan `npm.cmd run report:generate` untuk membuat HTML di `allure-report/`. Arsipkan hasil mentah dari run lama sebelum menjalankan test jika ingin report khusus satu run. |

Folder report dan artefak eksekusi diabaikan Git. Perintah discovery di atas hanya menampilkan daftar test.

## Struktur project

| Path | Fungsi |
| --- | --- |
| `playwright.config.js` | Project desktop Chromium, batas waktu, reporter, screenshot dan trace. |
| `src/fixtures/qamart.fixture.js` | Menyediakan Page Object, akun, data, sesi Sale Andi, helper checkout, dan context manager khusus untuk void. Spec Login tetap memulai sesi signed out. |
| `src/reporters/markdown.reporter.js` | Menulis satu report Markdown per run dengan timestamp WIB. |
| `test-data/qamart/users.json` | Profil akun dan referensi variabel environment. |
| `test-data/qamart/sales.json` | Data produk, input, dan expected result yang sudah diketahui. |
| `src/pages/qamart/ui/` | Page Object untuk login, Sale dan keranjang, pembayaran, struk, dan riwayat. |
| `tests/qamart/ui/` | Spec UI dikelompokkan per fitur. Lihat mapping di bawah. |
| `src/utils/` | Pemformatan nominal integer ke tampilan rupiah UI. |

Pindahkan interaksi dari Codegen ke Page Object dan sediakan objeknya melalui `test.extend()`. Login memakai test ID dari Codegen dan route `/#/sale` yang diverifikasi di environment assessment. Untuk fitur berikutnya, prioritaskan `getByRole()` atau `getByLabel()` untuk kontrol berlabel serta `getByTestId()` saat tersedia. Simpan assertion bisnis di spec dan gunakan `test.step()` untuk tindakan bisnis. Jika satu test mencakup beberapa ID, cantumkan seluruh ID pada judul dan beri step assertion untuk masing-masing ID.

## Isolasi, eksekusi, dan investigasi

- Gunakan browser context baru per test. AUTH-001 dimulai dari keadaan signed out untuk tiap akun dan mengakhiri sesi sesuai alur manual. Untuk spec lain, sediakan login melalui fixture jika precondition membutuhkannya. Simpan storage state lokal di `playwright/.auth/` jika nanti diperlukan.
- Setiap skenario menyiapkan prasyaratnya sendiri. CART-002 mengisi keranjangnya. HIST-001 dan VOID-001 membuat transaksi sendiri dan memakai nomor struk aktual. VOID-001 menyelesaikan penjualan sebagai Andi dan melakukan void dari browser context manager yang terpisah. STK-001 dan VOID-001 membaca stok saat run.
- Mulai dengan satu worker dan `fullyParallel: false` karena akun dan stok dapat dipakai bersama. Jalankan skenario transaksi secara paralel setelah akun, SKU atau stok, dan state transaksi dapat diisolasi antar-worker.
- Batas waktu test 30 detik dan assertion 5 detik. Gunakan assertion yang menunggu kondisi UI dan cek screenshot serta trace saat gagal. Saat menyelidiki kegagalan yang berulang, periksa locator, data awal, dan status transaksi sebelum menaikkan timeout. Hindari `waitForTimeout()`.
- Retry dinonaktifkan karena kegagalan assertion setelah pembayaran dapat menghasilkan transaksi kedua bila skenario diulang. Untuk kegagalan transaksi, periksa dulu apakah struk sudah terbit dan apakah stok telah berubah sebelum menjalankan ulang.
- Cleanup disesuaikan dengan kemampuan environment yang terdokumentasi. Untuk cart, gunakan sesi baru dan pastikan keranjang kosong saat setup. Untuk transaksi selesai, catat nomor struk dan gunakan prosedur reset resmi jika tersedia. Validasi API tambahan hanya memakai GET terdokumentasi untuk data milik test. `.env`, storage state, dan artefak run diabaikan oleh Git.

## Cakupan dan mapping

Path spec di tabel ini relatif terhadap `tests/qamart/ui/`.

| Manual Test Case ID | Fitur | Target Spec | Tag | Status Implementasi |
| --- | --- | --- | --- | --- |
| AUTH-001 | Authentication | `authentication/login.spec.js` | `@smoke @auth @ui` | Implemented, nama lengkap Budi dan manager pending |
| AUTH-002 | Authentication | `authentication/login.spec.js` | `@regression @auth @ui` | Implemented |
| AUTH-003 | Authentication | `authentication/login.spec.js` | `@regression @auth @ui` | Implemented, BUG-001 tereproduksi |
| AUTH-004 | Authentication | `authentication/login.spec.js` | `@regression @auth @ui` | Implemented |
| AUTH-005 | Authentication | `authentication/logout.spec.js` | `@regression @auth @ui` | Planned |
| CAT-001 | Product Catalog | `catalog/product-search.spec.js` | `@regression @catalog @ui` | Implemented |
| CART-001 | Shopping Cart | `cart/shopping-cart.spec.js` | `@regression @cart @ui` | Planned |
| CART-002 | Shopping Cart | `cart/shopping-cart.spec.js` | `@regression @cart @ui` | Implemented |
| CART-003 | Shopping Cart | `cart/shopping-cart.spec.js` | `@regression @cart @ui` | Planned |
| PRICE-001 | Cash Checkout | `checkout/cash-checkout.spec.js` | `@smoke @payment @ui` | Planned |
| PRICE-002 | Promotions & PPN | `promotions/promotion-tax.spec.js` | `@regression @promo @ui` | Implemented |
| PAY-001 | Cash Checkout & Receipt | `checkout/cash-checkout.spec.js` | `@smoke @payment @ui` | Implemented, variasi water dan milk |
| PAY-005 | Cash Checkout & Receipt | `checkout/cash-checkout.spec.js` | `@regression @payment @ui` | Implemented |
| STK-001 | Stock | `stock/stock-deduction.spec.js` | `@regression @stock @ui` | Implemented |
| HIST-001 | Transaction History | `history/reopen-receipt.spec.js` | `@smoke @history @ui` | Implemented |
| VOID-001 | Transaction Void | `void/transaction-void.spec.js` | `@regression @void @ui` | Implemented |
| PAY-002 | Card Checkout | `checkout/non-cash-checkout.spec.js` | `@regression @payment @ui` | Planned |
| PAY-003 | QRIS Checkout | `checkout/non-cash-checkout.spec.js` | `@regression @payment @ui` | Planned |
| PAY-006 | Switch Payment Method | `checkout/switch-payment-method.spec.js` | `@regression @payment @ui` | Planned |
| HIST-005 | Transaction History | `history/equal-value-sales.spec.js` | `@regression @history @ui` | Planned |

## Hasil verifikasi assessment

Run seluruh suite pada 11 Desember 2026 pukul 18.51 WIB menghasilkan **13 passed dan 4 failed dari 17 test**. Login mencakup satu skenario tambahan validasi format email tanpa ID manual. Status implementasi pada tabel di atas menunjukkan ketersediaan spec. Status eksekusi tiap run tersedia di `reports/`.

| Test yang gagal | Temuan |
| --- | --- |
| AUTH-003 · BUG-001 | Akun suspended tetap signed out, tetapi UI hanya menampilkan `Something went wrong.` |
| PRICE-002 | HEMAT10 pada subtotal Rp50.000 menghasilkan diskon Rp0. Pemeriksaan struk promo belum tercapai. |
| PAY-005 · BUG-005 | Pembayaran Rp4.439 ditolak sesuai ekspektasi. Pembayaran pas Rp4.440 juga dianggap kurang dan struk tidak terbit. |
| VOID-001 · BUG-007 | Transaksi berstatus `voided` dan muncul pada filter Voided setelah reload. Stok produk tidak dikembalikan. |

## Gherkin

### Authentication

**AUTH-001** memverifikasi halaman Sale, identitas, dan role untuk setiap akun aktif. Implementasinya terdiri dari tiga test terparameterisasi agar hasil per akun terlihat di report.

```gherkin
Scenario Outline: Open a shift as each active role
  Given sesi desktop baru dalam keadaan signed out
    And halaman Login terbuka
  When pengguna mengisi email dan password valid untuk "<akun>"
    And memilih Login
  Then halaman Sale terbuka
    And identitas pengguna sesuai dengan akun yang digunakan
    And role yang ditampilkan sesuai dengan "<role>"

  Examples:
    | akun    | role    |
    | andi    | cashier |
    | budi    | cashier |
    | manager | manager |
```

**AUTH-002**

```gherkin
Scenario: Reject an incorrect password
  Given halaman Login terbuka dan email aktif Andi tersedia
  When pengguna mengisi email Andi dan password salah
    And memilih Login
  Then login-error menampilkan pesan penolakan yang terlihat dan tidak kosong
    And pengguna tetap di halaman Login
    And akses langsung ke Sale mengarahkan pengguna kembali ke Login
```

**AUTH-003** memverifikasi BUG-001. Pada run assessment, akun tetap signed out dan UI menampilkan `Something went wrong.` sehingga assertion pesan suspended gagal.

```gherkin
Scenario: Reject a suspended cashier
  Given halaman Login terbuka dan kredensial benar untuk akun suspended tersedia
  When pengguna login menggunakan akun suspended
  Then pengguna tetap signed out
    And halaman Login tetap ditampilkan
    And pesan penolakan menjelaskan bahwa akun ditangguhkan
```

**AUTH-004**

```gherkin
Scenario Outline: Submit incomplete credentials
  Given halaman Login terbuka dengan kedua field kosong
  When pengguna mengisi "<input>" dan memilih Login
  Then pengguna tetap di halaman Login
    And pesan validasi muncul untuk "<field>"

  Examples:
    | input                  | field               |
    | kedua field kosong     | email dan password  |
    | hanya email Andi valid | password            |
    | hanya password terisi  | email               |
```

**Validasi format email**

```gherkin
Scenario: Reject a malformed email address
  Given halaman Login terbuka
  When pengguna mengisi email "andi@po" dan password terisi
    And memilih Login
  Then login-email-error menampilkan pesan validasi
    And pengguna tetap di halaman Login
```

**AUTH-005** memverifikasi akses Transactions setelah sesi diakhiri.

```gherkin
Scenario: End a shift and check the previous page
  Given kasir sudah login dan berada di halaman Transactions
  When kasir memilih Log out
    And menekan Back pada browser
    And melakukan refresh
  Then halaman Login ditampilkan
    And kasir harus login kembali untuk mengakses Transactions
```

### Product Catalog

**CAT-001**

```gherkin
Scenario: Find the same product by name and SKU
  Given Andi membuka Sale dengan kategori All dan melihat BEV-001 serta BEV-002
    And stok awal BEV-001 dicatat
  When Andi mencari nama lengkap "Mineral Water 600 ml" lalu mengulang pencarian dengan SKU "BEV-001"
  Then setiap pencarian hanya menampilkan BEV-001 dengan nama, harga Rp4.000, dan stok yang sesuai kartu awal
    And BEV-002 tidak ikut tampil
```

### Shopping Cart

**CART-001**

```gherkin
Scenario: Combine repeated selections of one SKU
  Given keranjang kosong
    And BEV-001 berharga Rp4.000 dengan stok minimal dua unit
  When kasir memilih BEV-001 dua kali
  Then keranjang mencatat dua unit BEV-001
    And nilai baris produk adalah Rp8.000
    And total tanpa promo adalah Rp8.880
```

**CART-002**

```gherkin
Scenario: Change quantity and remove one line
  Given keranjang berisi dua water dengan harga satuan Rp4.000
    And satu tea dengan harga Rp5.000
  When kasir mengurangi quantity water menjadi satu
    And menghapus tea dari keranjang
  Then hanya satu water yang tersisa
    And subtotal adalah Rp4.000
    And PPN adalah Rp440
    And total adalah Rp4.440
```

**CART-003**

```gherkin
Scenario: Remove the last item
  Given keranjang berisi satu item
  When kasir memilih Remove pada baris item tersebut
  Then tampilan keranjang kosong muncul
    And subtotal dan total kembali ke nol
    And pembayaran tidak dapat dilanjutkan
```

### Promotions dan PPN

**PRICE-002**

```gherkin
Scenario: Apply HEMAT10 at the minimum spend and preserve totals on the receipt
  Given keranjang berisi dua BEV-003 dengan subtotal Rp50.000
  When Andi menerapkan HEMAT10
  Then diskon Rp5.000, PPN Rp4.950, dan total Rp49.950 tampil di ringkasan
  When Andi menyelesaikan pembayaran tunai
  Then struk menampilkan diskon, PPN, dan total yang sama
```

### Cash Checkout, Receipt, dan Transaction History

PAY-001 dan HIST-001 masing-masing membuat transaksi sendiri. PAY-001 menggunakan variasi data Codegen. Workbook awal memakai water dan detergent dengan total Rp65.490 dan kembalian Rp4.510.

**PRICE-001**

```gherkin
Scenario: Calculate tax without a promo
  Given keranjang berisi satu water seharga Rp4.000
    And satu detergent seharga Rp55.000
    And tidak ada promo yang diterapkan
  When kasir memeriksa ringkasan penjualan sebelum membayar
  Then subtotal adalah Rp59.000
    And diskon adalah Rp0
    And PPN adalah Rp6.490
    And total pembayaran adalah Rp65.490
```

**PAY-001**

```gherkin
Scenario: Complete a cash sale with change (water and milk variation)
  Given Andi menambahkan tiga water dan dua milk tanpa promo
    And subtotal Rp52.000, PPN Rp5.720, dan total Rp57.720
  When Andi memilih Cash dan memasukkan Rp60.000
  Then kembalian yang dihitung adalah Rp2.280
  When Andi menyelesaikan pembayaran
  Then struk menampilkan nomor struk, total Rp57.720, uang diterima Rp60.000, dan kembalian Rp2.280
  When Andi membuka transaksi berdasarkan nomor struk
  Then riwayat menampilkan satu transaksi Cash berstatus completed dengan total Rp57.720
```

**PAY-005**

```gherkin
Scenario: Reject cash short by one rupiah and accept exact cash
  Given Andi memilih Cash untuk satu water dengan total Rp4.440
  When Andi memasukkan Rp4.439
  Then checkout ditolak dan struk tidak terbit
  When Andi memasukkan Rp4.440 dan menekan Pay
  Then tepat satu transaksi baru tercatat dan struk menunjukkan kembalian Rp0
```

**HIST-001**

```gherkin
Scenario: Reopen a cashier's receipt
  Given Andi memiliki transaksi selesai dengan nomor struk yang diketahui
    And rincian struk saat checkout sudah dicatat
  When Andi membuka Transactions
    And mencari nomor struk tersebut
    And membuka detail transaksi
  Then nomor struk, kasir, produk, quantity, metode pembayaran, dan total sesuai dengan struk saat checkout
```

### Stock dan Transaction Void

**STK-001**

```gherkin
Scenario: Deduct the sold quantity from product stock
  Given stok awal BEV-001 dan BEV-002 sudah dicatat dan mencukupi
  When Andi membeli dua BEV-001 dan satu BEV-002
  Then struk menampilkan quantity sesuai jumlah yang terjual
  When Andi membuka New sale
  Then stok BEV-001 berkurang dua dan stok BEV-002 berkurang satu
```

**VOID-001**

```gherkin
Scenario: Void a completed transaction and restore the sold stock
  Given Andi memiliki transaksi completed baru dan sudah mencatat nomor struk serta stok setelah penjualan
  When manager membuka transaksi berdasarkan nomor struk dan melakukan void dengan alasan "void transaction"
  Then transaksi yang sama berstatus voided setelah riwayat dimuat ulang
    And transaksi tersebut muncul dalam filter Voided
    And stok kembali bertambah sebesar jumlah yang di-void
```

### Card, QRIS, dan Perubahan Metode Pembayaran

**PAY-002**

```gherkin
Scenario: Complete a card sale
  Given satu water memiliki total Rp4.440
    And metode Card tersedia
  When kasir memilih Card
    And mengisi detail pembayaran yang diminta sesuai alur terdokumentasi
    And menyelesaikan pembayaran
  Then struk menampilkan metode Card dan total Rp4.440
    And baris riwayat untuk transaksi yang sama menampilkan Card dan total Rp4.440
```

**PAY-003**

```gherkin
Scenario: Complete a QRIS sale
  Given satu water memiliki total Rp4.440
    And metode QRIS tersedia
  When kasir memilih QRIS
    And menyelesaikan alur pembayaran yang terdokumentasi
    And membuka struk
  Then struk menampilkan metode QRIS dan total Rp4.440
    And baris riwayat untuk transaksi yang sama menampilkan QRIS dan total Rp4.440
```

**PAY-006**

```gherkin
Scenario Outline: Switch payment method before submitting
  Given kasir telah memasukkan nominal Cash yang lebih besar dari total tagihan
  When kasir mengganti metode pembayaran menjadi "<metode_akhir>"
    And menyelesaikan pembayaran dengan metode tersebut
  Then struk mencatat "<metode_akhir>" sebagai metode pembayaran
    And kembalian dari input Cash sebelumnya tidak diterapkan

  Examples:
    | metode_akhir |
    | Card         |
    | QRIS         |
```

### Dua Transaksi dengan Nominal yang Sama

**HIST-005** memverifikasi rincian transaksi saat kasir dan nominalnya sama.

```gherkin
Scenario: Distinguish two sales of equal value
  Given satu kasir memiliki dua transaksi terpisah dengan total yang sama
    And nomor struk serta rincian asli masing-masing transaksi sudah dicatat
  When kasir membuka masing-masing transaksi di riwayat berdasarkan nomor struknya
  Then setiap detail menampilkan nomor struk yang dipilih
    And rincian masing-masing sesuai dengan transaksi asalnya
```

## Data identitas yang masih diperlukan untuk AUTH-001

- Nama tampilan resmi Budi dan manager untuk mengisi `expectedDisplayName`. Saat ini dua test tersebut memeriksa akses Sale, nama yang terlihat dan terisi, serta role yang cocok dengan data akun.
- Konfirmasi apakah akun `manager` mewakili Citra dari workbook. Sumber akun assessment yang tersedia menetapkan role `manager` tanpa konfirmasi nama lengkapnya.
