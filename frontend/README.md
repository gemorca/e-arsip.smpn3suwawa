# Frontend: Deploy ke Vercel

1. Di Apps Script: Deploy > New deployment > Web app (Execute as: Me, Access: Anyone). Salin URL `/exec`.
2. Isi `API_URL` di `js/config.js` dengan URL tersebut.
3. Uji lokal: jalankan `npx serve frontend` (atau buka lewat Live Server), lalu login.
4. Deploy: push repo ke GitHub, import di Vercel, set **Root Directory = `frontend`**, Framework Preset = Other. Tanpa build command.

Catatan: setiap kali kode Apps Script berubah, buat versi baru (Manage deployments > Edit > New version). URL `/exec` tidak berubah.
