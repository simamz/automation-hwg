# QA Mart POS Automation

Automation E2E QA Mart POS untuk desktop Chromium menggunakan Playwright Test, JavaScript CommonJS, Page Object Model (POM), dan Allure Report 3. Spec UI dikelompokkan per fitur.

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
| `BASE_URL` | URL UI environment uji. Untuk setup lama, `UI_BASE_URL` masih diterima apabila `BASE_URL` kosong. |
| `API_BASE_URL` | Opsional untuk validasi API setelah URL dan endpoint GET terdokumentasi. |
| `QA_MART_TEST_PASSWORD` | Password bersama untuk empat akun assessment. Simpan nilainya di `.env` lokal. |

`test-data/qamart/users.json` menyimpan email, role, status, nama tampilan yang terverifikasi, dan referensi variabel password. Akun default adalah `andi`. `test-data/qamart/sales.json` menyimpan input dan nilai pembanding dari test case, dengan nominal berupa angka rupiah.

## Menjalankan test dan membuka report

```powershell
# Cek discovery spec login
npm.cmd run test:spec -- tests/qamart/ui/authentication/login.spec.js --list --reporter=list

# Jalankan semua test atau test login tertentu
npm.cmd test
npm.cmd run test:spec -- tests/qamart/ui/authentication/login.spec.js
npm.cmd run test:spec -- tests/qamart/ui/authentication/login.spec.js --grep AUTH-001
npm.cmd run test:spec -- tests/qamart/ui/checkout/cash-checkout.spec.js
npm.cmd run test:smoke
npm.cmd run test:regression

# Setelah ada hasil test
npm.cmd run report:html
npm.cmd run report:generate
npm.cmd run report:open
```

Setiap eksekusi test dengan konfigurasi standar otomatis membuat file Markdown baru di `reports/`. Contoh nama file `qa-mart-pos-2026-12-11_17-30-42-123.md` memakai waktu mulai dalam WIB. Isinya mencakup ringkasan run, judul dan ID test, project, durasi, status, serta langkah, lokasi sumber, dan pesan error untuk test yang gagal. Folder `reports/` diabaikan Git.

Console dan Playwright HTML menampilkan hasil per test. Allure menampilkan judul yang memuat ID manual dan `test.step()` Given, When, dan Then. Jika report harus mencerminkan satu eksekusi, arsipkan `allure-results/` dari run lama sebelum menjalankan spec. Reporter Allure menambahkan hasil baru ke folder tersebut.

## Struktur project

| Path | Fungsi |
| --- | --- |
| `playwright.config.js` | Project desktop Chromium, batas waktu, reporter, screenshot dan trace. |
| `src/fixtures/qamart.fixture.js` | Menyediakan Page Object, akun, data, sesi Sale Andi, helper checkout, dan context manager khusus untuk void. Spec Login tetap memulai sesi signed out. |
| `test-data/qamart/users.json` | Profil akun dan referensi variabel environment. |
| `test-data/qamart/sales.json` | Data produk, input, dan expected result yang sudah diketahui. |
| `src/pages/qamart/ui/` | Page Object untuk login, Sale dan keranjang, pembayaran, struk, dan riwayat. |
| `tests/qamart/ui/` | Spec UI dikelompokkan per fitur. Lihat mapping di bawah. |
| `src/utils/` | Pemformatan nominal integer ke tampilan rupiah UI. |

Pindahkan interaksi dari Codegen ke Page Object dan sediakan objeknya melalui `test.extend()`. Login memakai test ID dari Codegen dan route `/#/sale` yang diverifikasi di environment assessment. Untuk fitur berikutnya, prioritaskan `getByRole()` atau `getByLabel()` untuk kontrol berlabel serta `getByTestId()` saat tersedia. Simpan assertion bisnis di spec dan gunakan `test.step()` untuk tindakan bisnis. Jika satu test mencakup beberapa ID, cantumkan seluruh ID pada judul dan beri step assertion untuk masing-masing ID.

## Isolasi, eksekusi, dan investigasi

- Gunakan browser context baru per test. AUTH-001 dimulai dari keadaan signed out untuk tiap akun dan mengakhiri sesi sesuai alur manual. Untuk spec lain, sediakan login melalui fixture jika precondition membutuhkannya. Simpan storage state lokal di `playwright/.auth/` jika nanti diperlukan.
- Setiap skenario menyiapkan prasyaratnya sendiri. CART-002 mengisi keranjangnya sendiri. HIST-001 membuat penjualan dalam alur E2E yang sama atau memakai setup miliknya. Ambil nomor struk aktual saat checkout untuk mencari transaksi yang tepat, termasuk saat dua total identik.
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

### Cash Checkout, Receipt, dan Transaction History

PAY-001 dan HIST-001 masing-masing membuat transaksi sendiri. PAY-001 memakai variasi Codegen terbaru dengan tiga water dan dua milk (subtotal Rp52.000, PPN Rp5.720, total Rp57.720, cash Rp60.000, kembali Rp2.280). Gherkin water dan detergent di bawah dipertahankan sebagai referensi workbook awal.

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
Scenario: Complete a cash sale with change
  Given total water dan detergent termasuk PPN adalah Rp65.490
  When kasir membayar tunai sebesar Rp70.000
    And membuka transaksi yang sesuai berdasarkan nomor struk
  Then struk menampilkan kembalian Rp4.510
    And riwayat mencatat satu transaksi tunai berstatus selesai sebesar Rp65.490 untuk nomor struk tersebut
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
