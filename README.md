# Vercel Dashboard Bundle

Folder ini berisi versi **statis** dashboard yang siap dipublikasikan ke **Vercel** lewat GitHub.

## Kenapa versi statis

Dashboard utama project ini dibuat dengan `Streamlit`, sedangkan untuk publikasi di Vercel jalur yang paling stabil adalah versi **HTML + CSS + JavaScript + data hasil olah**.

Dengan pendekatan ini:

- tidak perlu runtime Streamlit di Vercel
- deploy dari GitHub lebih ringan
- tampilan web tetap interaktif
- file analisis lanjutan tetap bisa diunduh

## Isi folder

- `index.html`: halaman utama
- `styles.css`: styling publikasi
- `app.js`: logika render chart, tabel, filter, dan unduhan
- `vercel.json`: konfigurasi deploy Vercel
- `data/dashboard-data.json`: bundle data utama untuk web
- `data/*.csv`: file unduhan analisis lanjutan
- `data/analisis_lanjutan_iid_desa.xlsx`: workbook unduhan analisis lanjutan
- `assets/`: gambar pendukung tampilan
- `scripts/build_bundle.py`: script untuk refresh bundle dari folder hasil terbaru

## Cara refresh data

Jalankan dari root project:

```powershell
python .\vercel_dashboard_bundle\scripts\build_bundle.py
```

Script akan:

1. membaca file dari `hasil_indeks_digital_uji2`
2. membuat `data/dashboard-data.json`
3. menyalin file CSV/Excel unduhan
4. menyalin aset gambar yang dipakai tampilan

## Cara deploy ke Vercel

1. Push repository ini ke GitHub.
2. Di Vercel, pilih **Add New Project**.
3. Import repository GitHub Anda.
4. Pada **Root Directory**, arahkan ke:

```text
vercel_dashboard_bundle
```

5. Framework preset bisa dibiarkan sebagai **Other**.
6. Build command tidak perlu diisi.
7. Output directory tidak perlu diubah.
8. Deploy.

## Catatan

- Bundle ini memakai hasil olah yang sudah jadi, jadi cocok untuk publikasi dashboard.
- Jika Anda ingin versi yang memungkinkan upload file mentah dan hitung ulang langsung di web, itu lebih cocok dibuat sebagai aplikasi backend terpisah, bukan bundle statis Vercel ini.
