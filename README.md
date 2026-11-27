APPS SCRIPT (proyek baru "E-Nilai")        GITHUB PAGES (repositori baru)
├── appsscript.json                        ├── index.html
├── Konfig.gs      (konstanta)             ├── config.js        (URL web app)
├── Skema.gs       (19 tab + header)       ├── css/
├── Database.gs    (akses Sheet, setup)    │   ├── tema.css     (token 5 tema)
├── Auth.gs        (hash, sesi, login)     │   └── komponen.css
├── Pengaturan.gs  (pengaturan sekolah)    └── js/
└── Kode.gs        (router doPost)             ├── app.js       (bootstrap + shell)
                                               ├── api.js, auth.js, router.js
                                               ├── ui.js, tema.js, menu.js
                                               └── halaman/
                                                   ├── login.js, ganti-password.js
                                                   ├── beranda.js, pengaturan.js
                                                   └── tersedia.js
