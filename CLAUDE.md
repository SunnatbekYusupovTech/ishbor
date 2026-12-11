# CLAUDE.md — Ishzone Skill Portal

> Bu fayl har bir Claude Code sessiyasida avtomatik yuklanadi. Loyihaning umumiy
> konteksti shu yerda — kim prompt bermasin, kontekst yo'qolmaydi.

## Loyiha nima?

**Ishzone** — malaka tasdiqlash (skill assessment) + ish e'lonlari platformasi.
Ish qidiruvchilar xavfsiz, anti-cheat himoyali test topshirib "tasdiqlangan" daraja
(junior/middle/senior) oladi; ish beruvchilar vakansiya joylaydi. Barchasi bitta
e'lonlar sahifasida ko'rinadi va daraja/yo'nalish bo'yicha filtrlanadi.

## Texnologiyalar

**Monorepo** (npm workspaces): `backend` + `frontend`.

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3,
  shadcn/ui (Radix), next-intl (uz/ru/en), next-themes, lucide-react, socket.io-client
- **Backend:** Express 4, TypeScript, Mongoose 8 (MongoDB), Socket.io, JWT
  (`jsonwebtoken`), Zod validatsiya, helmet, cors. Test: Vitest + supertest +
  mongodb-memory-server.

## Papka tuzilishi

```
backend/src/
  config/      env, db, catalog (stack→texnologiyalar)
  controllers/ auth, user, job, test
  middleware/  authenticate, validate, errorHandler
  models/      User, Job, Question, Session
  routes/      index → /auth /test /jobs /users (+ /health)
  services/    scoringService (ballash)
  sockets/     antiCheat (real-time)
  validation/  Zod sxemalar (jobSchemas, testSchemas)
  data/        questions (savollar bazasi)
  scripts/     seed
frontend/src/
  app/[locale]/ page (landing), jobs (e'lonlar), jobs/new, login, leaderboard, test, layout
  components/   landing/*, JobCard, JobDetailDialog, rating, badges, SiteNav,
                QuestionCard, Timer, ResultCard, AntiCheat*, ui/*
  hooks/        useCountdown, useHeartbeat, useAntiCheat, useExamLockdown, useFullscreen
  lib/          api (fetch klient), socket, utils (cn)
  i18n/         routing, navigation, request
  messages/     uz.json, ru.json, en.json
```

## Ishga tushirish

```bash
npm run dev              # backend (5000) + frontend (3000) birga
npm run build            # ikkalasini build qiladi
npm run lint             # ikkalasini lint qiladi
npm run seed -w backend  # demo ma'lumot (employer@ishzone.uz / seeker@ishzone.uz, parol: password123)
npm run test -w backend  # Vitest
```
Muhit o'zgaruvchilari: `backend/.env` (namuna: `backend/.env.example`),
`frontend/.env.local` (namuna: `frontend/.env.local.example`).

## Muhim konvensiyalar

- **API javob formati:** `{ success, data }` yoki xatoda `{ success: false, error: { message, details } }`. Frontend `lib/api.ts` `payload.data` ni qaytaradi.
- **Auth:** JWT `localStorage`da `ishzone_token` kaliti ostida (`tokenStore`). REST va Socket.io bir xil token ishlatadi.
- **i18n:** har yangi matn **uz/ru/en uchtala** `messages/*.json` ga qo'shilishi shart. Komponentda `useTranslations('namespace')`.
- **Path alias:** ikkala tomonda ham `@/` → `src/`.
- **Rollar:** `User.role` = `employer | seeker` (admin panel uchun `admin` roli keyin qo'shiladi).
- **Import qilinadigan tiplar:** `frontend/src/types/domain.ts` (Job, Me, LeaderboardEntry, Catalog, JobRating...).

## Yaqinda qilingan ishlar

- **Ish beruvchi lentasi — vakansiyalar o'rniga ishchilar (2026-12-11):**
  rol `employer` bo'lsa `/jobs` ishchilarning rezyumelarini ko'rsatadi, tablari
  "Ishchilar" va "Mening vakansiyalarim" (o'z vakansiyalari — arizalarga shu
  yerdan kiriladi). Mehmon va seeker uchun lenta o'zgarmagan. Backend: `GET /jobs`ga
  ixtiyoriy `postedBy` filtri (yangi model/massiv yo'q, test:
  `jobController.postedBy.test.ts`). Rol jonli almashtirilsa lenta reload'siz
  moslashadi. Batafsil: `frontend/CLAUDE.md` → "Marshrutlar → jobs/page.tsx".

- **Landing'ga scroll animatsiyalari (2026-12-11):** AOS uslubidagi
  `data-aos`/`data-aos-delay`/`data-aos-duration` atributlari — lekin `aos`
  kutubxonasisiz (yangi dependency yo'q): CSS (`globals.css` → "Landing
  motion") + bitta `IntersectionObserver` (`components/landing/ScrollReveal.tsx`).
  Hero sahifa ochilganda o'z intro'sini o'ynaydi (`data-intro`, faqat CSS).
  JS'siz va `prefers-reduced-motion`da hech narsa yashirilmaydi. Hero
  nav'idagi Kirish/Ro'yxatdan o'tish tugmalariga yon tomondan "supuriladigan"
  hover foni qo'shildi. Batafsil: `frontend/CLAUDE.md` → "components/landing".

- **Alohida `/login` va `/register` sahifalari (2026-12-10):** bitta `/login`
  sahifasidagi register/login tablari ikki alohida sahifaga ajratildi, ikkalasi
  landing uslubidagi `components/auth/AuthShell` ichida (dashboard qobig'isiz,
  `SiteChrome`). Ro'yxatdan o'tish havolalari endi `/register`ga, kirish —
  `/login`ga; eski `?mode=register` → `/register`. `?next=` endi
  `safeInternalPath` bilan tekshiriladi (open-redirect yopildi). Yangi `auth`
  kalitlari (uz/ru/en): `loginHeading`, `registerHeading`, `noAccount`,
  `haveAccount`, aside matnlari va h.k. Shu bilan birga landing hero'si bitta
  ekran balandligiga keltirildi — matnlar birinchi ekranda scroll'siz ko'rinadi.
- **Bosh sahifa (landing) + e'lonlar `/jobs`ga ko'chdi (2026-12-10):** `/` endi
  mehmonlar uchun landing — Ishzone nima, odam saytda nima qila olishi va
  imkoniyatlar (7 bo'lim: hero, nima uchun, qanday ishlaydi, halol test va
  darajalar, imkoniyatlar, ish beruvchilarga, yakuniy CTA + footer). Tizimga
  kirgan foydalanuvchi `/` ni ochsa `/jobs`ga yo'naltiriladi (server tomonda,
  `ishzone_authed` UI belgisi bo'yicha). E'lonlar lentasi `app/[locale]/page.tsx`
  → `app/[locale]/jobs/page.tsx` (`git mv`, kod o'zgarmagan); unga ishora
  qilgan havolalar (sidebar, header qidiruvi `/jobs?q=`, `jobs/[id]` breadcrumb,
  `jobs/new`, `messages`, `role-select`, `u/[handle]`, login'dan keyingi default)
  va backend Google callback'i (mavjud akkaunt → `/jobs?googleAuth=1`) yangilandi.
  Yangi: `components/landing/*`, `public/landing/*.jpg`, `landing` namespace
  (uz/ru/en). Batafsil: `frontend/CLAUDE.md` → "Marshrutlar" va "Asosiy
  komponentlar".
- **E'lon detal sahifasi + chat badge jonli yangilanishi (2026-08-11):**
  chat suhbatining `job` banneri `/jobs/<id>`ga ishora qilardi, lekin bu route
  yo'q edi — 404 berardi. Yangi `frontend/src/app/[locale]/jobs/[id]/page.tsx`:
  `api.getJob(id)` → `JobDetailDialog` **`mode="page"`** prop bilan — **modal
  emas**, modalning to'liq mazmuni (hero karta, reyting, tavsif, kontakt,
  action bar: Respond/Arizalar/Contact/Heart/More) sahifaning o'zida inline
  render bo'ladi; yuqorida breadcrumb `jobs.backToAll` orqaga link.
  `JobDetailDialog` endi ikkita rejimni bitta komponentda birlashtiradi:
  `dialog` (default, feed overlay) va `page` (overlaysiz; Radix title/description
  o'rniga `h1`/`p`, body scroll cheklovi faqat dialog rejimida, action-flag'lar
  mount'da yuklanadi). Shuningdek header'dagi **o'qilmagan chat badge'i**
  endi refresh'ni kutmaydi: `markConversationRead` muvaffaqiyatli bo'lganda
  `window`ga **`CHAT_READ_EVENT`** (`lib/chatSocket.ts` export) yuboriladi,
  `useChatUnread` shuni tinglab `listConversations`ni qayta chaqiradi (socket'ning
  `chat:read`i faqat **boshqa** ishtirokchiga boradi — o'quvchining o'z badge'i
  eskirib qolardi). Qo'shimcha: dialog'da ariza yuborilgan e'lon uchun tugma
  endi qisqa **`chat.applied`** ("Ariza yuborildi" ✓ `CheckCircle2`) — bosilganda
  `goToMessages()` bilan to'g'ridan-to'g'ri `/messages?convo=<id>`ga o'tadi;
  eski uzun "Ariza yuborilgan — xabarlarga o'tish" (`chat.goToMessages`) keyi
  olib tashlandi. Batafsil: `frontend/CLAUDE.md` → "Marshrutlar → jobs/[id]" va
  "Asosiy komponentlar → JobDetailDialog / useChatUnread".

- **Multi-select stacklar (2026-08-11):** `Job.stack` endi legacy (ixtiyoriy)
  maydon — asosiy maydon `Job.stacks: JobStack[]` (min 1, max 4). Eski
  hujjatlar `stack`dan fallback qiladi, migratsiya kerak emas. Backend:
  `createJobSchema.stacks`, `listJobsSchema.stack` endi comma-list
  (`?stack=frontend,backend`; filterda `$or: [{stacks:{$in}}, {stack:{$in}}]`
  — eski single-stack hujjatlar ham mos keladi), `listJobs` query-builder'i
  bitta `$and` massiviga qayta yozildi, serializatsiya `stacks` massivi +
  `stack: stacks[0]` (back-compat), `rating.verificationLevel` — e'lonning
  tanlangan stacklari orasidan **eng yuqori** tier. Seeker rezyumesi uchun
  tanlanganlardan **kamida bittasi** tasdiqlangan bo'lishi shart
  (`bestTier`); `resolvedLevel` = o'sha eng yuqori tier (`tierToJobLevel`).
  Frontend: `Job.stacks`/`CreateJobInput.stacks`, e'lon berish formasi
  **multi-select chip tanlagich** (`MultiPills`), e'lonlar sahifasida stack
  filtri ham multi-select (`?stack=a,b`, `MultiFilterGroup`), `JobCard`/
  `JobDetailDialog`/`RightSidebar` e'lonning **barcha** stack badge'larini
  ko'rsatadi. Yangi `post` kalitlari: `stackSelectHint`, `errStackRequired`
  (uz/ru/en).

- **Google orqali kirgan yangi hisoblar uchun rol tanlash (2026-08-11):**
  email/parol registratsiyasi "seeker/employer?"ni oldindan so'raydi, lekin
  OAuth oqimi yagona redirect edi — shu sabab Google orqali yangi ro'yxatdan
  o'tgan foydalanuvchi endi **`/role-select`** sahifasiga tushadi
  (`GET /auth/google/callback` `created` bo'lsa `/role-select?googleAuth=1`ga,
  aks holda `/`ga (2026-12-10dan: `/jobs`ga) redirect qiladi; `RoleSelectPage` `useCurrentUser`ning
  `googleAuth` markerini kutib, keyin `api.updateMe({ role })` bilan saqlaydi).
  Bundan tashqari rol endi **istalgan payt o'zgartiriladi**: `PATCH /auth/me`
  `role` maydonini qabul qiladi (faqat `employer|seeker`, `admin` emas),
  header'dagi avatar dropdown'ida rol bejligi bosilganda `RoleSelectDialog`
  ochiladi (yashil `Ish qidiruvchi` / ko'k `Ish beruvchi`), hisob sozlamalari
  kartasida ham `RolePicker` bor. Uchala sirt ham bitta `RolePicker`
  komponentini ishlatadi. Yangi `auth` kalitlari: `roleSelectTitle`,
  `roleSelectSubtitle`, `roleContinue`, `roleSkip`, `roleSeeker`/`roleEmployer`
  + `role*Hint`, `pleaseWait` (uz/ru/en).

- **Yashirilgan e'lonlar filtri + soni (2026-08-11):** e'lonlar sahifasidagi
  sidebar "Filtrlar" kartasiga `Yashirilganlar (N)` toggle'u qo'shildi — N
  soni `useHiddenJobs`dan real-time. Bosilganda feed faqat yashirilgan
  e'lonlarni ko'rsatadi (URL `?hidden=1`, `savedOnly` bilan bir xil naqsh):
  header'da "Yashirilgan e'lonlar · N" + "Barchasini qaytarish"
  (`hiddenJobs.clear()`) + "Barcha e'lonlar" (chiqish); har qator —
  ixcham `HiddenJobRow` (sarlavha + kompaniya + `Qaytarish` tugmasi,
  `hiddenJobs.unhide`). Bo'sh holat uchun alohida `hiddenEmpty` matni.
  `filtered` pipeline'da `hiddenOnly` rejimi hidden-setni ko'rsatishga
  invert qiladi (boshqa filtrlar/hidden-drop-qilish qatlami chetlab
  o'tiladi). Yangi `jobs` kalitlari: `sidebarHidden`, `hiddenViewTitle`,
  `hiddenEmpty`, `unhide`, `restoreAll`, `backToAll` (uz/ru/en).
- **More menyu + shikoyat (report) + kompaniya yashirish (2026-08-11):**
  e'lon kartasidagi `More` tugmasi endi ochiladigan dropdown — `Yashirish`
  (fade-out + Undo-toast), `Kompaniyani yashirish` (butun kompaniya
  e'lonlarini `lib/companyBlacklist.ts` localStorage orqali filtrdan
  chiqaradi, Undo bilan) va qizil `Shikoyat qilish` (yangi `ReportDialog`
  + `POST /jobs/:id/report` → `JobReport` modeli, moderatsiya uchun
  saqlanadi, e'longa tegmaydi). `reason.*` kalitlari next-intl nestingiga
  o'tkazildi (yassi `reason.spam` → `reason: { spam }`) — console'dagi
  `INVALID_KEY` xatosi shu bilan hal bo'ldi. Feed'dagi `Respond`/`Contact`
  tugmalari h-12 flex-1, 50/50 bo'lindi. Batafsil:
  `frontend/CLAUDE.md` → "Asosiy komponentlar".

- **E'lon detal modali — hh.uz-uslubidagi hero-karta (2026-08-11):**
  `JobDetailDialog` strukturasi yangilandi (ranglar/matnlar emas, faqat layout):
  yuqorida rol bejligi → sarlavha → kompaniya → yashil maosh → **spec qatorlari**
  (Daraja/Yo'nalish/Joylashuv — `LevelBadge`/`StackBadge`/location), o'rtada
  scroll tana (reyting, tavsif, kontakt), **pastda sticky harakat paneli**:
  `Respond` (asosiy — Ariza yuborish/Xabarlarga o'tish/Arizalar (N)/Kirish),
  `Contact` (och ko'k, faqat `canApply && canMessage`), `Heart` (saqlash),
  `More` (`…` — hover'da qora bubble-tooltip, bosilganda `onHide` + dialog
  yopiladi). Dialog boshqariladigan `open` state'ga o'tkazildi (More bilan
  yopish uchun); `JobCard` o'z `onHide`ini dialogga uzatadi. Yangi matn kerak
  emas edi — barcha keyinglar mavjud `jobs`/`chat` namespace'laridan. Batafsil:
  `frontend/CLAUDE.md` → "Asosiy komponentlar".
- **Live chat + arizalar — brauzerda E2E sinovdan o'tkazildi (2026-08-10):**
  `scripts/chat-e2e-test.py` (Playwright, tizimdagi Chrome) 45/45 tekshiruv bilan
  to'liq oqimni sinaydi: seeker ariza yuboradi → employer "Arizalar" panelida
  to'liq formani ko'radi → Qabul qiladi → suhbatda javob yozadi → seeker o'qilgan
  belgilarini (single/double check) ko'radi → xabarlar reload'da saqlanadi.
  Shu sinovda topilgan haqiqiy bug: "Ariza yuborilgan — xabarlarga o'tish"
  tugmasi suhbatga deep-link bermasdi (`detail` ariza yuborilishidan oldin
  olingan edi) — `JobDetailDialog` endi apply javobidagi `conversationId`ni
  ishlatadi. Sinov hisoblari (Atlas dev bazasida, `scripts/setup-test-accounts.js`
  bilan yaratiladi): `test-employer@ishzone.uz` / `test-seeker@ishzone.uz`,
  parol `TestPass123!`; test e'lon: "React Developer - Live Chat Test".
  Playwright: `pip install playwright` (Chrome channel).
- **Live chat + arizalar (request) tizimi (Sardor, 2026-08-10):** ish beruvchi ↔
  ish qidiruvchi **real-time chat** (`/messages` sahifasi, `/chat` socket
  namespace, MongoDB'da `Conversation`+`Message` modellari) va **ariza oqimi**
  (`Application` modeli, `POST /jobs/:id/apply`) — bitta tizim: ariza yuborilganda
  avtomatik suhbat ochiladi va arizaning matni suhbatning birinchi xabari bo'ladi.
  Employer e'lonida "Arizalar (N)" paneli — har arizada ishchining **TO'LIQ
  formasi** (skills, verificationLevels, portfolio, sharhlar, location, ...)
  ko'rinadi (`buildSeekerCard`). Header/sidebar'da o'qilmaganlar badge'i
  (socket eventlarida jonli yangilanadi), o'qilgan belgilari (`CheckCheck`),
  Qabul/Rad etish (seeker'ga live xabar boradi). Batafsil:
  `backend/CLAUDE.md` → "Live chat + arizalar", `frontend/CLAUDE.md` →
  "Marshrutlar → messages".
- **Google OAuth localhost `redirect_uri_mismatch` tuzatildi (2026-08-10):**
  `googleRedirectUri(req)` helper'i — prod'da `GOOGLE_REDIRECT_URI` env'ini,
  dev'da so'rovdan hosil qilingan `http://localhost:5000/api/auth/google/callback`ni
  ishlatadi (authorize + token exchange ikkalasida bir xil). Google Cloud
  Console'da localhost URI'ni "Authorized redirect URIs"ga qo'shish hali ham
  shart — `.env.example`da aniq ko'rsatilgan. Eslatma: local `.env`'da
  `GOOGLE_REDIRECT_URI` va `FRONTEND_URL` localhost'ga qaratilgan bo'lishi kerak.
- **Parolni tiklash (forgot/reset password) — Gmail SMTP orqali (Sardor):**
  login sahifasidagi "Parolni unutdingizmi?" endi ishlaydi — yangi ikki bosqichli
  sahifa `frontend/src/app/[locale]/forgot-password/page.tsx` (email → 6 xonali
  kod + yangi parol). Backend: `PasswordResetCode` modeli (kod faqat SHA-256
  hash holida saqlanadi), `utils/otp.ts`, `utils/mailer.ts` (nodemailer + Gmail
  SMTP App Password — domen tasdiqlash shart emas), `POST /auth/forgot-password`
  / `POST /auth/reset-password` (`authController.ts`, generic javob — email
  enumeration'dan himoya, `passwordResetRateLimiter` 5/15min). Yangi env:
  `SMTP_USER`, `SMTP_APP_PASSWORD`, `SMTP_FROM_NAME` (ixtiyoriy — sozlanmasa
  faqat shu ikki endpoint ishlamaydi, qolgan API buzilmaydi — `groqApiKey`/
  `cloudinary` bilan bir xil naqsh). Shu jarayonda topilgan haqiqiy bug:
  `login/page.tsx` "Kirish" (login) rejimida `Link` komponentini ishlatardi,
  lekin import qilmagan edi — TypeScript buni ushlamadi (Next dev-server
  type-check qilmasdan transpile qiladi), shuning uchun faqat foydalanuvchi
  "Kirish" tabini bosganda (ro'yxatdan o'tishda emas) `ReferenceError: Link
  is not defined` bilan komponent qulab tushardi — aynan "sign in
  ishlamayapti" bugi shu edi. Tuzatildi (`Link` endi `@/i18n/navigation`dan
  import qilinadi). Batafsil: `backend/CLAUDE.md` → "Parolni tiklash".
- **Rasm yuklash Cloudinary'ga ko'chirildi (Sardor):** avval avatar/muqova/
  portfolio rasmlari backend konteynerining o'z diskiga (`/uploads`)
  yozilardi — Railway/Vercel fayl tizimi efemer bo'lgani uchun Volume
  ulanmagan bo'lsa har restart/deploy'da barcha rasmlar yo'qolardi. Endi
  `services/imageStorage.ts` rasmlarni tashqi, doimiy xotiraga —
  Cloudinary'ga — yuklaydi; bazada endi to'liq (absolyut) Cloudinary URL'i
  saqlanadi, `/uploads` statik marshruti va Railway Volume/entrypoint
  murakkabligi butunlay olib tashlandi. Yangi env: `CLOUDINARY_CLOUD_NAME`,
  `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (`groqApiKey` kabi ixtiyoriy
  — sozlanmasa faqat yuklash endpointi ishlamaydi, qolgan API buzilmaydi).
  Orfan-yuklamalarni tozalash sweeperi endi Cloudinary Admin API orqali
  ishlaydi. Batafsil: `backend/CLAUDE.md` → "Rasm yuklash (upload) — Cloudinary".
- **Auth tokenlar localStorage'dan httpOnly cookie'ga ko'chirildi:** access
  (`ishzone_token`) va refresh (`ishzone_refresh_token`) tokenlar endi backend
  tomonidan `Set-Cookie` bilan `HttpOnly` + (prodda) `Secure` +
  `SameSite=Lax/None` sifatida o'rnatiladi — frontend JS ularni umuman
  o'qimaydi/yozmaydi (XSS orqali token o'g'irlash imkoni yo'qoladi).
  `register`/`login`/`refresh` javob body'sidan `token`/`refreshToken`
  maydonlari olib tashlandi. Backend: `utils/cookies.ts` (yangi), `app.ts`
  (`cookie-parser`), `authenticate`/`optionalAuthenticate` va
  `sockets/antiCheat.ts` endi cookie'dan o'qiydi (socket — xom `Cookie`
  header, `cookie` npm paketi bilan parse). Frontend: `lib/api.ts` har bir
  `fetch`da `credentials: 'include'`; `tokenStore` endi haqiqiy token emas —
  faqat `js-cookie` bilan yozilgan, httpOnly BO'LMAGAN `ishzone_authed` UI
  belgisi (sinxron "loginmi-yo'qmi" tekshiruvi uchun, xavfsizlik uchun emas);
  `lib/socket.ts#createAntiCheatSocket` endi token emas, faqat `sessionId`
  qabul qiladi (`withCredentials: true`). Batafsil: `backend/CLAUDE.md` →
  "Auth tokenlar — httpOnly cookie'da", `frontend/CLAUDE.md` → "Auth token".
- **3-ustunli dashboard qobig'i (Sardor):** eski bitta gorizontal `SiteNav`
  (nav linklar + avatar-dropdown) **chap sticky nav-sidebar** (`LeftSidebar`,
  mobil'da off-canvas) + **yupqa header** (`TopHeader` — logo/global qidiruv/
  bildirishnoma/avatar) + **o'ng widget-panel**ga (`RightSidebar` — faqat `/`
  va `/u/*`da: verifikatsiya xulosasi, saqlangan e'lonlar, tezkor havolalar)
  bo'lindi. Barchasi `frontend/src/components/dashboard/`da. E'lonlar
  sahifasining filtr/faoliyat/promo bloklari **`SidebarSlotContext`** orqali
  (yangi context+hook) `LeftSidebar`ga "push" qilinadi — sahifaning o'zi
  hech qanday state/hook/API chaqirig'ini yo'qotmadi, faqat render joyi
  o'zgardi. `api.me()` endi bitta joyda (`hooks/useCurrentUser.ts`) chaqiriladi
  (avval har komponent alohida so'rov yuborardi). Admin panel bundan tegilmadi
  (o'zining yalang'och `<main>`i saqlanib qoldi). Batafsil:
  `frontend/CLAUDE.md` → "Dashboard qobig'i".
- **Profil sahifalarini birlashtirish (Sardor):** ilgari alohida bo'lgan
  shaxsiy `/profile` (ism/email/parol, verifikatsiya darajalari, akkountni
  o'chirish) va ommaviy `/u/[handle]` (about/portfolio/sharhlar) sahifalari
  bitta **`u/[handle]/page.tsx`**ga birlashtirildi — stacklar (yangi
  `StacksSection`, hammaga ko'rinadi), portfolio, sharhlar va hisob
  sozlamalari (yangi `AccountSection`, faqat egasiga) endi bitta sahifada,
  har biri anchor `id` bilan (`#stacks`/`#portfolio`/`#reviews`/`#account`).
  `/profile` endi shunchaki `/u/<o'z-handle>`ga yo'naltiruvchi thin redirect
  (eski havolalar buzilmasin deb). `SiteNav`dagi `UserMenu` dropdown'da yagona
  "Profile" o'rniga to'rtta anchor-link (Mening yo'nalishlarim/loyihalarim/
  sharhlarim/Hisob sozlamalari). Backendga tegilmagan — ikkalasi ham bir xil
  `PATCH /auth/me`ga yozar edi. Batafsil: `frontend/CLAUDE.md` → "Marshrutlar".
- **Rasm yuklash (drag & drop + kompyuterdan tanlash):** avatar, profil
  muqovasi va portfolio rasmlari endi **URL orqali emas, to'g'ridan-to'g'ri
  kompyuterdan** qo'yiladi — faylni tashlab (drag & drop), bosib tanlab yoki
  clipboard'dan `Ctrl+V` bilan. URL qo'yish imkoniyati saqlanib qoldi
  (ochiladigan maydon). Backend: `POST /api/uploads/image` +
  `services/imageStorage.ts` (magic-byte tekshiruvi — `Content-Type`ga
  ishonilmaydi; SVG ataylab rad etiladi; fayl nomi doim `randomUUID`),
  fayllar `/uploads` ostida faqat o'qish uchun beriladi. Eski rasmlar
  almashtirilganda/o'chirilganda darhol, saqlanmasdan tashlab ketilganlari
  esa `services/uploadCleanup.ts` sweeper'i bilan (24 soatlik grace period)
  tozalanadi. Frontend: `components/profile/ImageDropzone.tsx` +
  `lib/images.ts#resolveImageUrl`. Yangi env: `UPLOAD_DIR`,
  `MAX_UPLOAD_BYTES`. **Railway deploy:** fayl tizimi efemer — yuklangan
  rasmlar saqlanishi uchun backend servisiga **Volume** ulash shart (app
  `RAILWAY_VOLUME_MOUNT_PATH`ni avtomatik o'qiydi). Root→node huquq muammosi
  `docker-entrypoint.sh` (su-exec) bilan hal qilingan. Batafsil:
  `backend/CLAUDE.md` → "Rasm yuklash" / "Railway deploy", `README.md` →
  "Deploying on Railway".
- **Frilanser profili sahifasi (`/u/<handle>`) — yangi modul:** ommaviy,
  tizimga kirmasdan ham ko'rinadigan profil sahifasi. Bo'limlar: muqova +
  dumaloq avatar + ism/@username + onlayn holat + asosiy mutaxassislik +
  ko'nikma teglari (`ProfileHeader`), "O'zim haqimda", ijtimoiy tarmoqlar
  (faqat to'ldirilganlari ko'rsatiladi), portfolio (cheksiz ish, adaptiv
  grid, qo'shish/tahrirlash/o'chirish), o'ng sidebar (mamlakat, til,
  **mahalliy vaqt** — `timezone`dan real-time, ro'yxatdan o'tgan sana,
  "Profilni tahrirlash"), sharhlar (avatar + ism + reyting + matn + sana,
  bo'sh holat uchun alohida dizayn). Barcha qo'shish/tahrirlash/o'chirish
  tugmalari **faqat profil egasiga** ko'rinadi (`isOwner`), va serverda ham
  har bir mutatsiya `userId` bo'yicha filtrlanadi — himoya UI'da emas,
  so'rov filtrida. Yangi modellar: `PortfolioItem`, `Review`; `User`ga
  `username`/`avatarUrl`/`coverUrl`/`specialization`/`skills`/`about`/
  `socials`/`country`/`language`/`timezone`/`lastSeenAt` qo'shildi.
  Batafsil: `backend/CLAUDE.md` → "Frilanser profili",
  `frontend/CLAUDE.md` → "Marshrutlar".
- **6-pog'onali yo'nalish-bo'yicha malaka darajasi (Sardor):** `User.verificationLevel`
  (bitta, 4 qiymat) o'rniga `verificationLevels` — **har yo'nalish** (frontend/backend/
  fullstack/mobile) uchun alohida, 7 qiymatli `Tier` (none/junior/strong-junior/middle/
  strong-middle/senior/strong-senior; 1/3/5 o'tilgan texnologiya = junior/middle/senior,
  juft sonlar = "strong" varianti). `Session.direction` saqlanadi, `finalizeSession`
  faqat o'sha yo'nalishni yangilaydi. `primaryDirection` — foydalanuvchi profilida
  o'zi tanlaydigan "men kimman" (faqat ko'rsatish uchun). Profil sahifasida har
  yo'nalish uchun width-based progress bar (`DirectionProgress`). Resume joylash
  endi **tanlangan stack**ka mos darajaga qarab ochiladi (`jobs/new`). Batafsil:
  `backend/CLAUDE.md` → "Modellar", `frontend/CLAUDE.md` → "Marshrutlar".
- **QA/anti-cheat test hisobi + trilingual AI savol tarjimasi + mobil responsive
  (Sardor):** `qa@ishzone.uz` (`User.isQaTester`) — cooldown va "faol sessiya bor"
  qo'riqchilaridan mustasno, `POST /test/auto-complete` bilan sessiyani darhol
  5/5 yakunlaydi (test/page.tsx'da "QA: Avtomatik tugatish" tugmasi) — anti-cheat
  oqimini uz/ru/en'da tez-tez sinash uchun. Batafsil: `backend/CLAUDE.md` →
  "Test (assessment) engine". AI orqali generatsiya qilingan savollar endi
  Groq'dan bitta chaqiruvda EN+RU+UZ tarjima bilan keladi. Mobil UI: e'lonlar
  sahifasi sidebar'i va header menyu endi mobil'da to'liq ekranli (full
  width+height), chapdan slayd bilan ochiladigan/yopiladigan (animate-in/out,
  duration-300) overlay; breakpointlar bir bosqichga siljitildi (`sm→md→lg→xl`);
  e'lon kartalari 320px gacha wrap bo'ladigan qilib moslashtirildi.
- **AI orqali savol generatsiyasi + anti-cheat/anti-abuse mustahkamlash (Sardor):**
  `backend/src/scripts/generateQuestions.ts` (`npm run generate-questions`) —
  Groq (bepul) orqali savollar generatsiya qilib, o'zining
  `POST /api/webhooks/questions` webhook'iga yuboradi (`X-Webhook-Secret`
  bilan himoyalangan, `node-cron` bilan o'z-o'zini rejalashtiradi). Qo'shimcha:
  `TEST_ATTEMPT_COOLDOWN_MINUTES` (skript orqali score-oracle hujumidan
  himoya), global + test-specific rate-limit, `navigator.webdriver` bot
  aniqlash, `debugger`-trap DevTools aniqlash, admin sessiyalar sahifasida
  shubhali (IP o'zgargan / juda tez tugagan) sessiyalarni belgilash.
  Batafsil: `backend/CLAUDE.md` → "Test (assessment) engine".
- **Kengaytirilgan filtrlar:** `Job` modeliga `location`, `salaryMin`/`salaryMax` qo'shildi.
  Server-side keyword qidiruv (title, company, description, postedByName), location filter,
  salary range filter, sort (newest/oldest/salary_asc/salary_desc). Frontendda barcha yangi
  filtrlar UI ga qo'shildi (joylashuv inputi, maosh min/max, sort select, kengaytirilgan filtrlar toggle).
- **Admin panel (yangi modul):**
  - Backend: `adminOnly` middleware, `adminController` (stats, users CRUD, jobs CRUD, sessions,
    questions), `adminRoutes`
  - Frontend: Dashboard, Users, Jobs, Sessions, Questions sahifalari
  - `User` modeliga `admin` roli qo'shildi
  - `SiteNav` da faqat adminlarga ko'rinadigan Admin linki
- **hh.uz-uslubidagi redizayn** (Fazilov): dizayn-token'lar **ko'k `primary`** (harakat
  aksenti, `#0069f5`) + **qizil `brand`** (faqat logo/xato, `#d6001c`), `success` yashil
  maosh uchun. Onest + JetBrains Mono (`next/font`), radius `0.75rem`. Batafsil:
  `frontend/CLAUDE.md` → "Dizayn tili".
- **E'lonlar sahifasi — hh.uz job-board layout:**
  - Yuqorida keng qidiruv + rol segmenti; pastda **ikki ustun** — chapda sticky sidebar
    vidjetlar (Faoliyatingiz/Saqlanganlar, Filtrlar, Saqlangan qidiruvlar preset'lari,
    malaka-promo, mehmon-kirish), o'ngda **bitta ustunli keng karta lentasi**.
  - `SiteNav` header: qizil `ish` logo, `Toshkent` city pill, saqlanganlar (yurak+counter),
    bildirishnoma qo'ng'irog'i (empty-state popover).
  - `JobCard`: keng "orol" karta — ko'k `BadgeCheck` verifikatsiya, `EyeOff` yashirish +
    `Heart` saqlash, ko'k `Bog'lanish`; bosilganda `JobDetailDialog`.
  - **Saqlanganlar:** `lib/favorites.ts` (localStorage + `useSyncExternalStore`) — header,
    kartalar va sidebar counteri sinxron.
  - **Reyting:** `jobController` egasining test natijalarini `populate` qiladi;
    `components/rating.tsx` yulduz + avatar.
  - Yangi fayllar: `lib/favorites.ts`, `components/rating.tsx`, `components/JobDetailDialog.tsx`.
- **Responsive + i18n + UX tuzatishlar (butun sayt):**
  - **Test savollari lokalizatsiyasi:** ingliz kanonik (ballash indeks bo'yicha), RU/UZ
    tarjimalar `backend/src/data/questionTranslations.ts` da (texnologiya + tartib bo'yicha).
    `Question` modeliga `key` + `translations` qo'shildi; `seed.ts` `<tech>-<n>` kalit va
    tarjimalarni biriktiradi; `testController.startTest` `locale` (body yoki
    `Accept-Language`) bo'yicha lokalizatsiya qiladi va **kanonik tartibda** variantlarni
    aynan bir xil `order` bilan aralashtiradi (ballash o'zgarmaydi). **Diqqat:** tarjimalar
    ishlashi uchun `npm run seed -w backend` qayta ishga tushirilishi shart.
  - **Anti-cheat test sahifasiga ulandi:** `useAntiCheat` (REST) + `AntiCheatBanner` +
    `ViolationDialog`; `proctor` namespace uch tilga qo'shildi. Modal ochilganda savol
    taymeri **pauza** qilinadi (modal "Keyingi"ni bosmaydi), hisoblagich backend'dan.
  - **Login/register:** parolni ko'rsatish (ko'z ikonkasi), `confirmPassword`, brauzer
    validatsiyasi o'chirildi (`noValidate`) — maydon ostida lokalizatsiyalangan xatolar.
  - **Buglar:** yashirilgan e'lonlar `lib/hidden.ts` (localStorage); maosh diapazoni
    validatsiyasi (`jobs/new`); "Boshlash" 0 texnologiyada disabled + hint; ICU plural
    (`selectedSummary`, `warningsLeft`); mobil header menyusi (hamburger); mobil-xavfsiz
    `Dialog` (ekran chetlariga tegmaydi, `max-h`).
  - Yangi fayllar: `backend/src/data/questionTranslations.ts`, `frontend/src/lib/hidden.ts`.

## Jamoaviy taqsimot

Loyiha 3 o'quvchiga bo'lingan — batafsil `docs/team/` da:
- **`docs/team/Sardor.md`** — Xavfsizlik & Anti-cheat (eng og'ir yadro)
- **`docs/team/Fazilov.md`** — UI dizayn & Test kontenti (har stack uchun savollar)
- **`docs/team/Hidoyatov.md`** — Admin panel, e'lonlar, filtrlar, narxlar, buglar

Har kim o'z domenining backend + frontend qismini to'liq egallaydi. Umumiy fayllar
(`lib/api.ts`, `types/domain.ts`, `messages/*.json`, `routes/index.ts`) — faqat o'z
bo'limini qo'shadi, kichik va tez-tez PR qiladi.

## Ish tartibi (GitHub)

- `main` himoyalangan — faqat PR orqali; har PR kamida 1 review.
- Branch nomi ish bo'yicha: `feature/...`, `fix/...`, `content/...`.
- Har kuni `git pull origin main`. `.env` fayllar **hech qachon** commit qilinmaydi.
- **PR shabloni:** `.github/pull_request_template.md` — har PR'da checklist avtomatik chiqadi.
- **CODEOWNERS:** `.github/CODEOWNERS` — har papkaga avtomatik reviewer biriktiradi.
  GitHub akkauntlar: Sardor=`@SARDORALOYEV`, Fazilov=`@Kamron5505`, Hidoyatov=`@zone24uzz`.

## 📝 Hujjatlarni yangilab borish (MAJBURIY)

**Har qanday yangi o'zgarish kiritilganda tegishli `.md` fayllar ham shu PR ichida
yangilanishi shart.** Hujjat kod bilan birga yangilanadi — keyinga qoldirilmaydi.

Qachon nima yangilanadi:

| O'zgarish turi | Yangilanadigan fayl |
|---|---|
| Yangi feature / katta o'zgarish | ildiz `CLAUDE.md` → "Yaqinda qilingan ishlar" |
| Backend: yangi endpoint, model, servis, konvensiya | `backend/CLAUDE.md` |
| Frontend: yangi sahifa, komponent, dizayn qoidasi | `frontend/CLAUDE.md` |
| Vazifa bajarildi / yangi vazifa paydo bo'ldi | tegishli `docs/team/*.md` (checklist) |
| Domen egaligi o'zgardi | `docs/team/README.md` |
| Yangi `.env` o'zgaruvchi | `*.env.example` + tegishli CLAUDE.md |

**PR checklist** (har PR tavsifiga qo'shing):
- [ ] Kod o'zgarishi tugadi va lokal test/lint o'tdi
- [ ] Tegishli `CLAUDE.md` / `docs/team/*.md` yangilandi
- [ ] Yangi matn bo'lsa `messages/{uz,ru,en}.json` uchtala tilga qo'shildi

> Claude bilan ishlaganda: kod o'zgartirgandan so'ng doim tegishli `.md` fayllarni
> ham yangila — kontekst keyingi sessiyalarda yo'qolmasligi uchun.

## Gotcha (diqqat)

- MongoDB Atlas'ga bu muhitda **SRV (`mongodb+srv://`) orqali ulanib bo'lmaydi** — DNS
  hal qilinmaydi. To'g'ridan-to'g'ri (non-SRV) ulanish satridan foydalaning.
