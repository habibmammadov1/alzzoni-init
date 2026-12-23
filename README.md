# Alzzoni ERP – frontend

React, TypeScript, Vite. Backend ayrı layihədədir, bu layihə yalnız onun `/api` ünvanlarından istifadə edir.

```bash
npm install
npm run dev
```

Tətbiq http://localhost:5173 ünvanında açılır. `API_URL` verilməyibsə, cavabları `dev/mock-api.ts` verir;
sınaq istifadəçiləri də oradadır. Real backend üçün `.env.example` faylını `.env.local` adı ilə kopyalayın.

## Login API

| Sorğu | Göndərilir | Cavab |
| --- | --- | --- |
| `POST /api/auth/login` | `{ "username", "password" }` | `200` istifadəçi və `HttpOnly` sessiya cookie-si, səhvdirsə `401` |
| `GET /api/auth/me` | – | `200` istifadəçi, giriş yoxdursa `401` |
| `POST /api/auth/logout` | – | `204` |

İstifadəçi: `{ "id": 1, "name": "Ad Soyad", "role": "Administrator" }`. Xəta: `{ "message": "..." }`.

## Ekranlar

Təsdiqlənmiş dizaynın bütün səhifələri nümunə məlumatla `src/design/` qovluğundadır və olduğu kimi göstərilir.
Modul hazır olanda onun React səhifəsi `src/App.tsx`-ə əlavə olunur və həmin ünvanda dizayn səhifəsini əvəz edir.

`static-site/` köhnə statik maketdir. Canlı sayt (`gh-pages` branch-ı) ondan yığılıb.
