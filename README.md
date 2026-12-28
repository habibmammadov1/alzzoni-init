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
| `GET /api/auth/csrf` | – | `{ "headerName", "token" }`; hər `POST`, `PUT`, `DELETE` sorğusundan əvvəl alınır və başlıqda göndərilir |
| `POST /api/auth/login` | `{ "username", "password" }` | `200` istifadəçi və `HttpOnly` sessiya cookie-si, səhvdirsə `401` |
| `GET /api/auth/me` | – | `200` istifadəçi, giriş yoxdursa `401` |
| `POST /api/auth/logout` | – | `200` |

İstifadəçi: `{ "id": 1, "username": "ad", "fullName": "Ad Soyad", "roleName": "ADMIN" }`. Xəta: `{ "message": "..." }`.

## Ekranlar

Təsdiqlənmiş dizaynın bütün səhifələri nümunə məlumatla `src/design/` qovluğundadır və olduğu kimi göstərilir.
Modul hazır olanda onun React səhifəsi `src/App.tsx`-ə əlavə olunur və həmin ünvanda dizayn səhifəsini əvəz edir.

`static-site/` köhnə statik maketdir. Canlı sayt (`gh-pages` branch-ı) ondan yığılıb.

## Planlaşdırma və istehsal modulu (`src/erp`)

Yeni ekranlar `/erp/...` ünvanlarında, planşet ekranı `/tablet` ünvanındadır. Menyuda “Planlaşdırma”, “Təminat” və “Sexlər və nəzarət” qruplarıdır.

- Məlumat hələ nümunədir və yalnız brauzerin `localStorage` yaddaşında saxlanır. Bərpa: Sorğu kitabçaları → Sistem.
- Ekranlar məlumatı `useErp()` ilə oxuyur, dəyişikliyi `run(əmr, məlumat, istifadəçi)` ilə göndərir. Hər ikisi `src/erp/service.ts` faylındadır: backend hazır olanda API çağırışları orada yazılmalıdır.
- `commands.ts` iş qaydalarıdır, `calc.ts` hesablamalardır (MRP, qalıq, norma). Real qaydalar və icazələr backend-də də yoxlanmalıdır.
- Köhnə səhifələr (`/orders`, `/approval`, `/mrp` və s.) öz nümunə məlumatını işlədir, bu modula bağlı deyil.
