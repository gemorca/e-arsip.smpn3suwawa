# Backend: Deploy

1. Buat Google Spreadsheet kosong baru di drive.google.com (ini jadi database). Buka Ekstensi > Apps Script. Script jadi terikat ke Spreadsheet itu. Akun ini jadi pemilik Drive dan Spreadsheet.
2. Project Settings: centang "Show appsscript.json manifest file". Ganti isinya dengan `appsscript.json` di folder ini.
3. Hapus isi `Code.gs` bawaan (boleh diganti nama jadi `Kode`), tempel seluruh isi `Kode.gs` (satu file saja). Simpan.
4. Jalankan fungsi `setup` sekali dari editor. Setujui izin Drive dan Spreadsheet.
5. Buka Execution log. Catat URL Spreadsheet, folder, dan password admin awal.
6. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Salin URL `/exec`.
7. Uji: buka URL `/exec` di browser. Harus muncul `{"ok":true,...,"status":"online"}`.
8. Setiap perubahan kode: Deploy > Manage deployments > Edit > New version. Update `appsscript.json` juga (layanan Drive v3 diaktifkan di situ untuk pratinjau Word/Excel/PowerPoint). Setelah update, jalankan sembarang fungsi sekali untuk menyetujui izin baru.

## Uji cepat login

```powershell
$b = '{"action":"auth.login","data":{"username":"admin","password":"PASSWORD_AWAL"}}'
Invoke-RestMethod -Method Post -Uri "URL_EXEC" -ContentType "text/plain" -Body $b
```

