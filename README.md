<div align="center">

<img src="docs/assets/icon.svg" alt="KanFlow Logo" width="72" height="72" />

# KanFlow

Papan Kanban cepat berbasis *offline-first* dengan drag-and-drop pointer maupun keyboard, batas WIP per kolom, impor jadwal tugas otomatis dari kalender LMS Telkom University (`.ics`), serta penyimpanan lokal langsung di browser tanpa perlu akun atau server.

[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![dnd-kit](https://img.shields.io/badge/dnd--kit-Pointer_%2B_Keyboard-18181B?style=flat-square)](https://dndkit.com/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel_Ready-09090B?style=flat-square&logo=vercel&logoColor=white)](vercel.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-52525B?style=flat-square)](LICENSE)

<br />

[**Fitur Utama**](#fitur-utama) · [**Impor LMS `.ics`**](#impor-kalender-lms-telkom-university-ics) · [**Shortcut Keyboard**](#shortcut-keyboard) · [**Menjalankan di Lokal**](#menjalankan-di-lokal)

<br />

<img src="docs/screenshots/board-overview.png" alt="Pratinjau Board KanFlow Desktop" width="100%" />

<sub>Pratinjau workspace desktop KanFlow (1280x800) dengan palet paper-and-ink OKLCH dan 4 tahap default.</sub>

</div>

---

## Pratinjau Fitur

| Modal Detail Tugas | Menu Data Terpadu (`.json` & `.ics`) |
| :---: | :---: |
| <img src="docs/screenshots/task-detail-modal.png" alt="Modal Detail Tugas KanFlow" width="100%" /> | <img src="docs/screenshots/data-dropdown.png" alt="Dropdown Data Import dan Export KanFlow" width="100%" /> |
| <sub>Klik kartu untuk melihat deskripsi lengkap, tenggat waktu, timestamp, dan pindah kolom 1-tap.</sub> | <sub>Satu tombol `Data` dengan deteksi otomatis antara backup `.json` dan kalender LMS `.ics`.</sub> |

---

## Fitur Utama

- **Manajemen Kolom & Soft WIP Limit:** Mulai dari 4 kolom default kosong (`Backlog`, `In Progress`, `Review`, `Done`), tambah/ubah/hapus kolom dengan konfirmasi migrasi tugas yang aman jika kolom masih berisi kartu, serta indikator visual saat jumlah tugas melampaui `wipLimit` (dihitung dari jumlah asli meski filter aktif).
- **CRUD Tugas & Undo 5 Detik:** Buat dan ubah tugas (`Title`, `Description`, `Due date`, prioritas `low` / `medium` / `high`, dan maksimal 3 tag) menggunakan modal native `<dialog>`. Menghapus tugas memunculkan toast *countdown* 5 detik untuk mengembalikan kartu ke kolom dan posisi semula.
- **Pratinjau Hover & Modal Detail Kartu:** Kartu tampil ringkas dengan ikon penanda deskripsi, membuka cuplikan hingga 4 baris saat di-hover atau difokuskan, dan membuka modal detail penuh saat diklik—lengkap dengan dropdown pindah tahap kolom 1-tap untuk kenyamanan di HP.
- **Menu `Data` Terpadu & Auto-Detect Format:** Satu tombol dropdown **Data** menggabungkan **Import** (mendeteksi otomatis file backup `.json` vs. kalender LMS `.ics`) dan **Export** (`.json`) dengan validasi skema runtime (`parseImportedBoard`).
- **Impor Kalender LMS `.ics` Offline:** Mengurai file ekspor iCalendar Moodle / LMS Telkom University langsung di browser tanpa mengirim kredensial atau data ke server mana pun.
- **Drag-and-Drop Pointer & Keyboard:** Didukung `@dnd-kit/core` dan `@dnd-kit/sortable` dengan re-indexing `order` yang konsisten di dalam maupun antar kolom tanpa mengacaukan urutan kartu yang sedang tersembunyi oleh filter.
- **Pencarian Real-Time & Filter Prioritas:** Filter cepat berdasarkan judul atau `#tag` serta tingkat prioritas (`All`, `High`, `Med`, `Low`) dengan ringkasan segmen `Board summary` di header.
- **Responsif di Desktop & HP:** Layout kolom adaptif dengan rail vertikal `Add column` di desktop, isyarat geser (*swipe cue*) + *scroll snap* di layar sempit, target sentuh `36px` pada perangkat layar sentuh, dan input `16px` agar browser mobile tidak auto-zoom.

---

## Impor Kalender LMS Telkom University (`.ics`)

KanFlow dapat menarik jadwal tugas dan kuis dari file kalender LMS secara *offline*:

1. Di LMS Telkom University (Moodle), buka **Calendar → Export calendar → Export (`.ics`)** untuk mengunduh file kalender kamu.
2. Di KanFlow, klik **Data → Import** lalu pilih file `.ics` tersebut (format otomatis dikenali dan modal impor terbuka dengan daftar tugas yang sudah terbaca).
3. Atur preferensi impor (tersimpan otomatis di `kanflow:lms-settings:v1`):
   - **Target column:** Kolom tujuan untuk tugas baru.
   - **Skip past deadlines:** Lewati tenggat waktu yang sudah berlalu.
   - **Time window:** Batasi impor untuk `14`, `30`, `60` hari ke depan, atau `All upcoming`.
   - **Auto-priority by deadline:** Tetapkan prioritas `High` (`<= N hari`), `Med` (`<= N hari`), atau `Low` otomatis berdasarkan sisa waktu.
4. Periksa jumlah `new`, `updates`, dan `filtered` pada panel pratinjau, lalu klik **Import**.

> **Anti-Duplikat (`UID`) & Badge Tenggat:** Setiap event menyimpan `UID` iCalendar pada `task.externalId` (`source: 'lms'`). Saat file `.ics` yang sama atau versi terbaru diimpor ulang, tugas yang sudah ada diperbarui di tempat (judul, deskripsi, tanggal tenggat, dan tag) tanpa membuat duplikat dan tanpa memindahkan posisinya dari kolom `In Progress` / `Done`. Tag mata kuliah diambil dari `CATEGORIES` bersama `#lms`, sedangkan badge tenggat waktu menandai status `Overdue` atau jatuh tempo dalam 48 jam.

---

## Shortcut Keyboard

| Tombol | Konteks | Aksi |
| --- | --- | --- |
| `N` | Global (di luar input) | Buka modal **New task** |
| `/` | Global (di luar input) | Fokus dan pilih kotak pencarian |
| `Esc` | Modal / menu terbuka | Tutup `<dialog>` atau dropdown `Data` aktif dan kembalikan fokus |
| `Esc` | Pencarian aktif / fokus | Kosongkan query pencarian dan lepaskan fokus |
| `Enter` / `Space` | Fokus pada isi kartu | Buka modal detail tugas |
| `ArrowDown` / `ArrowUp` / `Home` / `End` | Dropdown **Data** | Buka dan navigasi menu **Import** / **Export** |
| `Space` / `Enter`, lalu tombol panah | Fokus pada drag handle | Angkat, geser urutan/kolom, dan lepaskan kartu |

---

## Arsitektur & Sistem Desain

- **Pemisahan Headless State & UI:** Logika reducer, sinkronisasi `localStorage` (`kanflow:v1`), validasi skema JSON, dan parser `.ics` berdiri terpisah di `src/store/`, `src/hooks/`, dan `src/utils/`, terpisah total dari komponen presentasional di `src/components/`.
- **Palet OKLCH & Tipografi Workbench:** Dibangun dengan token OKLCH bernuansa kertas-dan-tinta (*paper-and-ink*), font `IBM Plex Sans` + `IBM Plex Mono` (`tabular-nums` untuk seluruh penghitung dan tanggal), satu aksen *burnt terracotta* untuk aksi utama, serta fokus indikator `:focus-visible` berstandar aksesibilitas.
- **Native Web Primitives:** Memanfaatkan `<dialog>` (`showModal()` + fallback `closedby="any"`) dan Popover API (`popover="auto"`, `commandfor`, `focusgroup` lengkap dengan fallback non-anchor & keyboard) sesuai panduan *Modern Web Guidance*.

---

## Tech Stack

- **Framework & Bahasa:** React 19, TypeScript 7 (`strict: true`), Vite 8
- **Drag & Drop & Ikon:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `lucide-react`
- **Styling & Tipografi:** Custom CSS Tokens (OKLCH), `IBM Plex Sans`, `IBM Plex Mono`
- **Kualitas Kode & Hosting:** `oxlint`, `tsc --noEmit`, Vercel SPA (`vercel.json`)

---

## Struktur Proyek

```text
kanflow/
├── docs/
│   ├── assets/icon.svg               # Logo vektor KanFlow
│   └── screenshots/                  # Screenshot UI desktop terverifikasi
├── src/
│   ├── components/
│   │   ├── Board.tsx                 # DndContext, collision detection, DragOverlay & rail
│   │   ├── ColumnLane.tsx            # Kolom droppable, SortableContext, WIP & empty state
│   │   ├── ColumnModal.tsx           # Form tambah/edit kolom dan WIP limit
│   │   ├── DeleteColumnModal.tsx     # Dialog migrasi atau hapus isi kolom
│   │   ├── HeaderBar.tsx             # Brand, summary segmen, search, filter & menu Data
│   │   ├── LmsImportModal.tsx        # Dropzone .ics, aturan tersimpan & pratinjau diff
│   │   ├── Modal.tsx                 # Wrapper native <dialog> + fallback light-dismiss
│   │   ├── TaskCard.tsx              # Kartu sortable dengan drag handle & pratinjau hover
│   │   ├── TaskDetailModal.tsx       # Modal detail tugas penuh + pindah kolom 1-tap
│   │   ├── TaskModal.tsx             # Form tambah/edit tugas + tanggal tenggat & tag
│   │   └── ToastBar.tsx              # Notifikasi toast & countdown Undo 5 detik
│   ├── hooks/
│   │   ├── useFilteredBoard.ts       # Selector memoized pencarian, prioritas & WIP
│   │   └── useKeyboardShortcuts.ts   # Listener shortcut global (N, /, Esc)
│   ├── store/
│   │   ├── boardReducer.ts           # Reducer murni task, kolom, DnD, LMS & undo
│   │   ├── seedData.ts               # 4 kolom default kosong saat pertama kali dibuka
│   │   ├── storage.ts                # Guard localStorage, preferensi LMS & export JSON
│   │   └── useBoardStore.ts          # Hook store dengan auto-sync localStorage
│   ├── styles/
│   │   ├── tokens.css                # Token OKLCH, skala tipe, radius & motion
│   │   └── global.css                # Layout responsif, dialog, popover & scrollbar
│   ├── types/
│   │   └── kanban.ts                 # Definisi tipe domain & validator skema JSON
│   ├── utils/
│   │   └── icsParser.ts              # Parser RFC 5545 .ics tanpa dependensi eksternal
│   ├── App.tsx                       # Orkestrasi state, auto-detect import & modal
│   └── main.tsx                      # Entry point aplikasi
├── index.html                        # Metadata dokumen & preconnect font
├── package.json                      # Dependensi & skrip build/lint
├── vercel.json                       # Konfigurasi deployment static SPA di Vercel
└── vite.config.ts                    # Konfigurasi Vite
```

---

## Menjalankan di Lokal

1. Clone repositori dan install dependencies:
   ```bash
   git clone https://github.com/GregoriusStvn/kanflow.git
   cd kanflow
   npm install
   ```
2. Jalankan server development:
   ```bash
   npm run dev
   ```
3. Cek TypeScript strict mode & linter:
   ```bash
   npx tsc --noEmit
   npm run lint
   ```
4. Build & pratinjau hasil produksi:
   ```bash
   npm run build
   npm run preview
   ```

---

## Deploy ke Vercel

Repository ini sudah menyertakan [`vercel.json`](./vercel.json) dengan preset Vite (`npm run build` → `dist`). Cukup hubungkan repo `GregoriusStvn/kanflow` di Vercel lalu klik **Deploy**.

> **Catatan Penyimpanan:** Karena bersifat *offline-first* tanpa backend, seluruh data board dan pengaturan impor LMS disimpan terpisah di `localStorage` pada masing-masing browser pengguna. Gunakan **Data → Export (`.json`)** dan **Data → Import** untuk memindahkan data antar perangkat.

---

## Lisensi

Dirilis di bawah lisensi **MIT**. Lihat [`LICENSE`](./LICENSE) untuk detail lengkapnya.
