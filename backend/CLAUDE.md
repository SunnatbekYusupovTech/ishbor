# CLAUDE.md — Backend (Ishzone API)

> Ildizdagi `/CLAUDE.md` ni ham o'qing — umumiy kontekst o'sha yerda.

## Nima bu

Xavfsiz malaka tasdiqlash (anti-cheat) API + ish e'lonlari backend. Express +
Mongoose + Socket.io + JWT, TypeScript.

## Ishga tushirish

```bash
npm run dev -w backend        # nodemon + tsx (port .env PORT, default 5000)
npm run build -w backend      # tsc + tsc-alias → dist/
npm run seed -w backend       # demo user + e'lonlar
npm run test -w backend       # Vitest (mongodb-memory-server)
npm run typecheck -w backend  # tsc --noEmit
```

## Arxitektura oqimi

`index.ts` → `app.ts` (`createApp`: helmet, cors, json, `/api` routes, error handler)
→ `routes/index.ts` → controller → model. Socket.io — bitta umumiy `Server`
`index.ts`da yaratiladi va ikkala namespace'ga uzatiladi: `sockets/antiCheat.ts`
(default namespace) + `sockets/chatSocket.ts` (`/chat` — live chat). **Diqqat:**
`new Server(httpServer)` ikkita bo'lmasligi kerak (bitta portda ikkita engine
to'qnashadi) — yangi namespace qo'shsang shu bitta io ustiga `.of(...)` och.

- **Xatolar:** `ApiError` (utils) tashlanadi, `middleware/errorHandler` ushlaydi.
  Controllerlar `asyncHandler` bilan o'ralgan.
- **Validatsiya:** Zod sxemalar `validation/`, `middleware/validate` orqali.
- **Security headers:** `helmet` `app.ts`da qattiqlashtirilgan holda ulangan —
  CSP `default-src 'none'` (server faqat JSON qaytaradi, HTML render qilmaydi),
  `crossOriginResourcePolicy: 'cross-origin'` (frontend boshqa origin'dan
  fetch qiladi), HSTS faqat `env.isProduction`da (lokal http'da o'chirilgan).
- **Auth:** `middleware/authenticate` JWT ni tekshiradi, `req.user` ni to'ldiradi
  (`types/express.d.ts`). Token `utils/jwt`.
- **Auth tokenlar — httpOnly cookie'da (localStorage/Bearer header emas):**
  ikkala token ham (`ishzone_token` — access, `ishzone_refresh_token` — refresh)
  `Set-Cookie` orqali `HttpOnly` + (prodda) `Secure` + `SameSite` bilan
  yuboriladi (`utils/cookies.ts#setAuthCookies`/`clearAuthCookies`) — client JS
  hech qachon xom tokenni ko'rmaydi/o'qimaydi, shuning uchun XSS orqali token
  o'g'irlash imkoni yo'q. `register`/`login`/`refresh` javob body'sida endi
  faqat `{ user }` (yoki `refresh`da `{ refreshed: true }`) bor — `token`/
  `refreshToken` maydonlari **olib tashlangan**. `middleware/authenticate` +
  `optionalAuthenticate` endi `Authorization: Bearer` o'rniga
  `req.cookies[ACCESS_COOKIE]`ni o'qiydi (`cookie-parser`, `app.ts`da global
  ulangan). Socket.io handshake ham xuddi shunday — `sockets/antiCheat.ts`
  `handshake.auth.token`ni emas, xom `Cookie` header'ini (`cookie` npm paketi
  bilan) parse qilib access-cookie'ni oladi; klient socket
  `withCredentials: true` bilan ulanadi (`frontend/src/lib/socket.ts`).
  **`SameSite`/`Secure`:** dev'da front+back ikkalasi ham `localhost` (faqat
  port farq qiladi) — bir xil "site", shuning uchun `Lax` + Secure'siz http
  orqali ishlaydi. Prodda (masalan Vercel front + Railway back) domenlar
  butunlay boshqa — **cross-site** — shu holat uchun `SameSite=None` +
  `Secure` shart (`env.isProduction` bo'yicha avtomatik tanlanadi,
  `COOKIE_SAMESITE`/`COOKIE_SECURE` bilan override qilsa bo'ladi).
  CORS `credentials: true` + aniq origin ro'yxati (`env.clientOrigins`, hech
  qachon `*`) — cookie'li cross-origin so'rov faqat shunday ishlaydi.
- **Access + refresh token (muddat/rotatsiya):** access token qisqa muddatli
  (`env.accessTokenTtl`, default 15m). Refresh token **JWT emas** — opaque
  random (`generateRefreshToken`), faqat SHA-256 hash'i `models/RefreshToken.ts`da
  saqlanadi (TTL index, `env.refreshTokenTtlDays`, default 30 kun).
  `POST /auth/refresh` — rotatsiya bilan (eski token darhol bekor qilinadi,
  yangisi qaytariladi, ikkalasi ham yangi cookie sifatida); `POST /auth/logout`
  — bitta refresh tokenni bekor qiladi + ikkala cookie'ni tozalaydi
  (`clearAuthCookies`). Barcha qurilmalardan chiqish `POST /auth/logout-all`
  (authenticated, `RefreshToken.userId`ga `updateMany` + shu qurilmaning
  cookie'lari ham tozalanadi). `DELETE /auth/me` (`deleteMe`) ham hisobni
  o'chirgandan keyin cookie'larni tozalaydi. Bilingan chegara: access token
  o'zining 15 daqiqalik muddati tugagunga qadar boshqa qurilmada ishlayveradi
  (stateless JWT, denylist qilinmagan — ataylab).
- **Parol siyosati:** `authController.ts`dagi `passwordPolicy` (kamida 8 belgi +
  katta/kichik harf + raqam + belgi) faqat `registerSchema`da ishlaydi.
  `loginSchema` — parolni murakkablikka tekshirmaydi (istalgan bo'sh bo'lmagan
  string). Bu **ataylab** shunday: siyosat keyin qattiqlashtirilsa ham, eski
  parol bilan ro'yxatdan o'tgan foydalanuvchilar (masalan `seed.ts`dagi
  `password123`) tizimga kira olishda davom etadi.
- **Rate-limiting:** `middleware/rateLimiter.ts` (`authRateLimiter`) — `/auth/login`
  va `/auth/register` uchun 15 daqiqada 10 urinish, oshsa `429 Too Many Requests`
  (`ApiError.tooManyRequests`). Boshqa endpoint qo'shsang shu paterndan foydalan.
- **"Continue with Google" (`GET /auth/google` → `GET /auth/google/callback`):**
  to'liq OAuth 2.0 **authorization-code redirect flow** — Google Identity
  Services tugma/One-Tap credential oqimi **emas**. Sabab: GIS button ba'zi
  brauzer/embedded-webview'larda (third-party cookie cheklovlari, script
  render bo'lmasligi) ishlamay qolishi mumkin — redirect flow bunday
  cheklovlarga bog'liq emas.
  - `GET /auth/google` — tasodifiy `state` yaratadi (CSRF himoyasi), uni
    qisqa muddatli httpOnly cookie'ga (`GOOGLE_STATE_COOKIE`,
    `utils/cookies.ts#setGoogleOAuthStateCookie`, 5 daqiqa, `/api/auth/google`
    yo'liga scoped) yozadi, brauzerni Google'ning consent screeniga
    redirect qiladi (`GOOGLE_CLIENT_ID` + `GOOGLE_REDIRECT_URI` + `state`).
  - `GET /auth/google/callback` — Google `?code=&state=` bilan qaytaradi.
    `state` cookie'dagi qiymat bilan solishtiriladi (mos kelmasa/yo'q bo'lsa
    rad etiladi); `code` **server-to-server** `POST https://oauth2.googleapis.com/token`ga
    (`GOOGLE_CLIENT_SECRET` bilan — bu haqiqiy sir, hech qachon frontendga
    chiqmaydi) almashtiriladi, qaytgan `id_token` xuddi eski oqimdagidek
    `google-auth-library`ning `OAuth2Client#verifyIdToken` bilan tekshiriladi
    (imzo + `aud === GOOGLE_CLIENT_ID`).
  - Token haqiqiy bo'lsa (`authController.findOrCreateGoogleUser`): `googleId`
    yoki `email` bo'yicha mavjud userni topadi; topilmasa **darhol yangi hisob
    yaratadi** (`role: 'seeker'` — o'rinbosar default, keyingi qadamda
    o'zgartiriladi, parolsiz, `emailVerified: true` — Google email'ni
    allaqachon tasdiqlagan); mavjud email/parol hisobi birinchi marta Google
    bilan kirsa, `googleId` o'sha hujjatga bog'lanadi (dublikat hisob
    yaratilmaydi).
  - Muvaffaqiyatli bo'lsa oddiy `login` bilan bir xil cookie'lar o'rnatiladi,
    so'ng brauzer frontend origin'iga (`env.clientOrigins[0]`) redirect
    qilinadi: **yangi hisob** (OAuth oqimida "seeker/employer?" formasi yo'q
    edi) `?googleAuth=1` bilan `/role-select`ga, mavjud akkaunt esa
    `?googleAuth=1` bilan `/jobs`ga (2026-12-10gacha `/` edi; `/` endi
    mehmonlar uchun landing). Bu **oddiy server redirect**, `lib/api.ts`
    orqali o'tmaydi, shuning uchun `tokenStore.markAuthed()` alohida
    (`frontend/hooks/useCurrentUser.ts`da, quyiga qarang) chaqiriladi. Xato
    bo'lsa (`state` mos kelmasa, foydalanuvchi rad etsa, token almashinuvi
    muvaffaqiyatsiz bo'lsa) `/login?googleError=<reason>`ga redirect qilinadi
    — bu to'liq sahifa navigatsiyasi, JS `catch` bloki emas, shuning uchun
    frontend buni `login/page.tsx`da query-parametr sifatida o'qiydi.
  - `User.passwordHash` endi **ixtiyoriy** (faqat Google orqali yaratilgan
    hisoblarda yo'q) — `utils/password.ts#verifyPassword` `undefined` hash'ni
    har doim rad etadi (parolli kirish bloklanadi, lekin keyinchalik
    `reset-password` orqali parol o'rnatilishi mumkin).
  - Kerakli env: `GOOGLE_CLIENT_ID` (public, frontend'dagi
    `NEXT_PUBLIC_GOOGLE_CLIENT_ID` bilan bir xil), `GOOGLE_CLIENT_SECRET`
    (**sir**, faqat backend), `GOOGLE_REDIRECT_URI` (aynan shu API'ning
    `/api/auth/google/callback`si, Google Cloud Console'da "Authorized
    redirect URIs"ga bayt-bayt mos qo'shilgan bo'lishi shart). Ixtiyoriy env
    (`cloudinary`/`groqApiKey` bilan bir xil naqsh) — sozlanmagan bo'lsa
    faqat `GET /auth/google` 500 qaytaradi, boshqa hech narsa buzilmaydi.
  - **Dev'dagi `redirect_uri_mismatch` (2026-08-10 tuzatish):** `googleRedirectUri(req)`
    helper'i — prod'da `GOOGLE_REDIRECT_URI` env'ini ishlatadi, dev'da esa
    uni so'rovdan hosil qiladi (`${req.protocol}://${req.get('host')}/api/auth/google/callback`,
    ya'ni `http://localhost:5000/...`). Oldingi xato: lokal `.env`'da
    production callback URI'ni o'rnatilgan bo'lsa, `googleAuthStart`
    o'shani jo'natardi → Google consent `400: redirect_uri_mismatch` bilan
    qaytarardi (production ishlaydi, localhost yo'q). Endi ikkala tomonda
    (authorize + token exchange) bir xil `googleRedirectUri(req)` ishlatiladi
    — hech qachon bir-biridan adashmaydi. **Eslatma:** derivation faqat
    handshake ikki uchining mosligini kafolatlaydi; Google Cloud Console'da
    `http://localhost:5000/api/auth/google/callback` hali ham "Authorized
    redirect URIs"ga qo'shilgan bo'lishi shart (mismatch bo'lsa backend log'ida
    aniq ko'rsatiladi). `FRONTEND_URL` ham dev'da `http://localhost:3000`
    bo'lishi kerak — aks holda callback foydalanuvchini production'ga
    qaytaradi.
- **Parolni tiklash (forgot/reset password):** `POST /auth/forgot-password`
  (`{ email }`) → `PasswordResetCode` (yangi model, 6 xonali kod, faqat SHA-256
  hash'i saqlanadi — `utils/otp.ts`, `RefreshToken` bilan bir xil naqsh) yaratadi
  va `utils/mailer.ts` orqali Gmail SMTP bilan emailga yuboradi. Har doim bir xil
  generic javob (email ro'yxatdan o'tganmi-yo'qmi bildirmaydi — email enumeration
  himoyasi); haqiqiy himoya `passwordResetRateLimiter` (5/15min, IP bo'yicha) +
  60s resend-cooldown (foydalanuvchi bo'yicha, kod jadvalidagi `createdAt`dan).
  `POST /auth/reset-password` (`{ email, code, newPassword }`) kodni tekshiradi
  (`env.passwordResetMaxAttempts` — default 5 — noto'g'ri urinishdan keyin kod
  butunlay bekor qilinadi), parolni yangilaydi va **shu akkauntning barcha
  refresh tokenlarini bekor qiladi** (eski, ehtimol buzilgan parol bilan ochilgan
  sessiyalar ham yopiladi). `isMailerConfigured()` — `SMTP_USER`/`SMTP_APP_PASSWORD`
  sozlanmagan bo'lsa `forgot-password` aniq xato bilan darhol rad etadi (boshqa
  hech qanday endpoint buzilmaydi, `cloudinary`/`groqApiKey` bilan bir xil
  ixtiyoriy-env naqshi). **Nega Gmail SMTP, tranzaktsion provider emas:**
  Resend/SendGrid/Brevo kabi xizmatlar ixtiyoriy alıcıga yetkazish uchun
  domenni oldindan tasdiqlashni talab qiladi — bu loyihada yo'q. Oddiy Gmail
  hisobida 2-bosqichli tasdiqlash + App Password (myaccount.google.com/apppasswords)
  bilan darhol, domen sozlamasiz ishlaydi; Google'ning kunlik limiti (~500 xat/kun)
  bu ko'lamdagi loyiha uchun yetarli. Frontend: `app/[locale]/forgot-password/page.tsx`
  (ikki bosqich — email → kod+yangi parol; `login/page.tsx`dagi "Parolni unutdingizmi?"
  havolasi shu yerga olib boradi).
- **Anti-cheat violations (non-tab-switch):** `Session.violationCount` — copy/paste,
  right-click, devtools va h.k. uchun umumiy sanoq. `POST /api/test/violation`
  (`{ sessionId, type }`, `type` — `validation/testSchemas.ts` dagi `VIOLATION_TYPES`
  enumidan: `copy-paste` | `right-click` | `screenshot-key` | `devtools`) + `sockets/antiCheat.ts`dagi
  `violation` socket eventi (REST bilan bir xil mantiq, tab-switch'dagi dual-path
  patern bilan bir xil). Limit `env.maxViolations` (`MAX_VIOLATIONS`, default 5) —
  oshsa sessiya `terminated` bo'ladi. Controller/socket generic (`type: string`),
  yangi buzilish turi qo'shsang faqat `VIOLATION_TYPES`ga qo'sh — boshqa joyni
  o'zgartirish shart emas.
  > Diqqat: OS darajasidagi screenshot (masalan Snipping Tool, Cmd+Shift+4) hech
  > qanday web API orqali sahifaga ko'rinmaydi — bu texnik chegara. Faqat klassik
  > Windows PrintScreen tugmasi `keydown` orqali aniqlanadi (best-effort).
- **NoSQL injection sanitizatsiya:** `middleware/sanitize.ts` (`sanitizeInput`) —
  `app.ts`da global ulangan (`express.json`/`urlencoded`dan keyin, routerlardan oldin).
  `req.body`/`req.query`/`req.params`dagi `$` bilan boshlanadigan yoki `.` saqlagan
  kalitlarni rekursiv (massivlar ichida ham) o'chiradi — Mongo operator-injection
  (`{$ne:...}`, `{$where:...}`) va dotted-path injection'dan himoya. Zod'i yo'q
  route'lar (masalan `GET /jobs`) uchun ham ishlaydi — bu yerda haqiqiy zaiflik
  bor edi (`?type[$ne]=vacancy` filtrni chetlab o'tardi), sanitizatsiya bilan
  tuzatildi. Yangi query-asosli endpoint qo'shsang, Zod validatsiyasiga qo'shimcha
  ravishda bu qatlam avtomatik ishlaydi — alohida ulash shart emas.
- **Javob formati:** har doim `{ success: true, data }` yoki xatoda
  `{ success: false, error: { message, details? } }`.
- **Admin:** `User.role` endi `admin`ni ham qamraydi, lekin **faqat DB'ni
  to'g'ridan-to'g'ri tahrirlash orqali** beriladi — `registerSchema`ning `role`
  enumi ataylab `employer`/`seeker` bilan cheklangan qoldi (o'z-o'ziga tayinlab
  bo'lmaydi). `middleware/requireAdmin.ts` — `authenticate`dan keyin
  zanjirlanadi, har so'rovda DB'dan qayta tekshiradi (JWT'da `role` yo'q,
  shuning uchun rol o'zgarishi eski token bilan ham darhol kuchga kiradi).
  `GET /api/admin/violations` (`routes/adminRoutes.ts`) — **⚠️ Hidoyatov bilan
  hali rasman tasdiqlanmagan** taklif qilingan formatda, mavjud `Session`
  maydonlaridan quriladi (yangi log modeli yo'q). Batafsil:
  `docs/workspace/SardorTasks.md` 10/11-tasklar.

## Modellar

- **User** — (frilanser profili maydonlari uchun pastdagi "Frilanser profili"
  bo'limiga qarang) `passwordHash` **ixtiyoriy** (faqat Google orqali yaratilgan
  hisoblarda yo'q — pastga "Continue with Google" bo'limiga qarang), `googleId`
  (ixtiyoriy, `sparse` unique), `role` (employer|seeker|admin — `admin` faqat DB orqali beriladi),
  `verificationLevels` — **har yo'nalish uchun alohida** daraja (`Record<Direction, Tier>`,
  `frontend`/`backend`/`fullstack`/`mobile` — frontend testidan o'tish backend haqida
  hech narsa demaydi). `Tier` 7 qiymatli: `none`, `junior`, `strong-junior`, `middle`,
  `strong-middle`, `senior`, `strong-senior` — o'tilgan texnologiyalar soni bo'yicha
  (1→junior, 2→strong-junior, 3→middle, 4→strong-middle, 5→senior, 6+→strong-senior,
  `scoringService.levelFromPassedCount`). `primaryDirection` — foydalanuvchining o'zi
  tanlagan "men kimman" (`PATCH /auth/me` orqali tahrirlanadi, faqat ko'rsatish uchun,
  hech narsani ochmaydi/blokламайди). `bestPercentage`, `bestScore`, `attempts` — umumiy
  (yo'nalishlarga bo'linmagan). Reyting shu yerdan.
- **Job** — `type` (vacancy|resume), `level`, `stacks` (multi-select,
  `JobStack[]`, min 1 / max 4 — `stack` endi legacy ixtiyoriy maydon,
  `stacks[0]`; eski single-stack hujjatlar `stack`dan fallback qiladi,
  migratsiya kerak emas), `postedBy` (→User), denormallashtirilgan `postedByName`,
  `location`, `salaryMin`, `salaryMax`.
- **Question** — test savoli (`technology`, `category`, daraja, variantlar).
- **Session** — test sessiyasi, tab-switch/heartbeat nazorati, `direction` (qaysi
  yo'nalish uchun ekanligi — `finalizeSession` faqat shu yo'nalishning
  `verificationLevels`ini yangilaydi).
- **RefreshToken** — `userId`, `tokenHash` (SHA-256, xom token hech qachon saqlanmaydi),
  `expiresAt` (TTL index), `revokedAt`.
- **PortfolioItem** — frilanser profilidagi bitta ish (`userId`, `title`,
  `category`, `description`, `imageUrl`, `link`). **Ataylab alohida
  kolleksiya** (`User` ichida massiv emas): ishlar soni cheklanmagan, embed
  qilingan massiv esa har bir `User` o'qishida (login, reyting, e'lonlar
  ro'yxati) o'qilib, bekorga narx qilardi.
- **Review** — profilga qoldirilgan sharh (`targetUserId`, `authorId`,
  denormallashtirilgan `authorName`/`authorAvatarUrl`, `rating` 1–5, `text`).
  `(targetUserId, authorId)` bo'yicha **unique compound index** — bitta
  foydalanuvchi bitta profilga faqat bitta sharh qoldiradi; qayta yuborish
  eskisini yangilaydi (upsert), ya'ni bitta akkaunt reytingni to'plab
  ketolmaydi.
- **Conversation** — 1:1 chat suhbati (`userA`/`userB` — **har doim id
  bo'yicha saralangan** juftlik, `orderedParticipantPair()`; shu sabab
  `(userA, userB)` **unique index** ishlaydi — ikki foydalanuvchida faqat
  bitta thread bo'ladi). Ixtiyoriy `jobId` (qaysi e'lon bo'yicha ochilgan),
  `applicationId` (ariza orqali ochilgan bo'lsa), denormallashtirilgan
  `lastMessageAt` (inbox tartibi).
- **Message** — bitta xabar (`conversationId`, `senderId`, `text` ≤2000,
  `readBy[]` — ko'rgan ishtirokchilar; yuboruvchi doim ichida, qabul
  qiluvchi bo'lmasa = "o'qilmagan"). Index `(conversationId, createdAt)`
  (paginatsiya).
- **Application** — ish arizasi/"request" (`jobId`, `seekerId`,
  `employerId`, `message?`, `status`: pending/accepted/rejected,
  `conversationId`, `seenByEmployer`). `(jobId, seekerId)` **unique index**
  — bitta vakansiyaga bitta ariza. **Request + chat — bitta tizim:** ariza
  yuborilganda avtomatik Conversation ochiladi va `message` (yoki default
  matn) shu thread'ning **birinchi xabari** bo'ladi.

## Live chat + arizalar (request) tizimi

> **2026-08-10:** ish beruvchi ↔ ish qidiruvchi real-time chat + "ariza"
> oqimi. Arizada ish beruvchi ishchining **TO'LIQ formasini** ko'radi
> (skills, verificationLevels, portfolio, sharhlar, location, ...) —
> `applicationController.buildSeekerCard` server tomonda yig'adi.

- **Socket:** `sockets/chatSocket.ts` — `/chat` namespace, cookie'li auth
  (`ACCESS_COOKIE` xom `Cookie` header'dan, `antiCheat.ts` bilan bir xil
  naqsh). Har socket `user:<id>` xonasiga qo'shiladi; controllerlar
  `getChatIO()` orqali `user:<id>`ga emit qiladi. Eventlar: `chat:message`
  (yangi xabar), `chat:read` (boshqa tomon o'qidi), `chat:conversation`
  (yangi thread), `chat:application` (yangi ariza → employer'ga),
  `chat:application-updated` (status o'zgardi → seeker'ga). Klient
  `chat:join`/`chat:leave` bilan `conversation:<id>` xonasiga kiradi
  (kelajak uchun; hozir faqat `user:` xonasiga emit qilinadi — ikkalasiga
  birdan emit qilinsa qabul qiluvchi xabarni 2 marta oladi).
- **Endpointlar:** `GET /chat/conversations` (inbox — `other` snippet,
  `lastMessage`, `unreadCount`, `job` + `application.status` bannerlari),
  `POST /chat/conversations {userId, jobId?}` (find-or-create, idempotent),
  `GET /chat/conversations/:id/messages?before=&limit=` (faqat ishtirokchi,
  yangidan-eski, qaytarilishi eski-yangi), `POST .../messages {text}`,
  `POST .../read`. Hammasi `authenticate` — ochiq chat yo'q. Ishtirokchi
  bo'lmagan foydalanuvchi uchun 404 (borliq oshkor qilinmaydi).
- **Ariza endpointlari:** `POST /jobs/:id/apply {message?}` (seeker→
  vakansiya; conversation + birinchi xabar avtomatik; dublikat 409,
  o'z e'loniga 403, resume'ga 400), `GET /jobs/:id/applications`
  (faqat o'sha vakansiyaning employer'i; har arizaga `seeker` — to'liq
  forma; o'qilgach `seenByEmployer=true`), `GET /applications/mine`
  (seeker'ning o'z arizalari + job/employer snippetlari),
  `PATCH /applications/:id {status}` (faqat employer; seeker'ga socket
  orqali `chat:application-updated`). `GET /jobs/:id` (public,
  `optionalAuthenticate`) — `postedById`, `appliedByMe`,
  `myApplicationStatus`, `myApplicationConversationId` (ariza yuborgan
  seeker suhbatga sakrashi uchun), `applicationCount` (faqat egasiga).
- **Poyga himoyasi:** `(jobId, seekerId)` va `(userA, userB)` unique
  indexlar `E11000` bilan ikki parallel so'rovni ushlaydi — controllerlar
  `code === 11000`ni tutib, `409`/qayta-fetch qiladi (xom 500 emas).
- **To'liq forma qayerdan:** `buildSeekerCard` `User` (SEEKER_CARD_FIELDS)
  + `PortfolioItem` + `Review` aggregate (avg/count) dan quriladi;
  `publicSocials`/`serializePortfolioItem` `profileController`dan import
  qilinadi (dublikat kod emas).
- Testlar: `applicationController.test.ts` (10) + `chatController.test.ts`
  (7) — authz, dublikat, to'liq forma, o'qilgan belgilar, idempotent
  conversation.

## Test (assessment) engine

- `config/catalog.ts` — yo'nalish → texnologiyalar, har texnologiyaga savol soni.
- `data/questions.ts` — savollar bazasi (ingliz, kanonik — ballash indeks bo'yicha).
- `data/questionTranslations.ts` — RU/UZ savol tarjimalari (texnologiya + tartib bo'yicha).
  `seed.ts` `<tech>-<n>` `key` va `translations` ni `Question` hujjatiga biriktiradi.
  `startTest` `locale` (body yoki `Accept-Language`) bo'yicha lokalizatsiya qiladi;
  variantlar **kanonik tartibda** bir xil `order` bilan aralashadi — ballash o'zgarmaydi.
  **Tarjimalar faqat qayta seed'dan keyin ko'rinadi** (`npm run seed -w backend`).
- `services/scoringService.ts` — ballash mantiqi (unit test bilan).
- `sockets/antiCheat.ts` — real-time qoidabuzarlik kuzatuvi.
- Tuning `.env` orqali: `TEST_DURATION_MINUTES`, `HEARTBEAT_TIMEOUT_MS`, `MAX_TAB_SWITCHES`.
- **Cooldown:** `testController.startTest` **har urinishda emas**, faqat
  ketma-ket har **3-chi** boshlashda (`COOLDOWN_EVERY_N_STARTS`, kod ichida
  qattiq belgilangan) foydalanuvchining oxirgi tugatilgan urinishidan keyin
  `TEST_ATTEMPT_COOLDOWN_MINUTES` (default 10) o'tmaguncha yangi sessiya
  ochilishiga yo'l qo'ymaydi — skript orqali qayta-qayta start→submit qilib,
  qaytarilgan `percentage`ni to'g'ri javoblarni topish uchun oracle sifatida
  ishlatishning oldini oladi, lekin oddiy foydalanuvchi 1-2 marta erkin qayta
  urinib ko'rishi mumkin. Agar oxirgi urinish `TEST_LOW_SCORE_THRESHOLD`dan
  (default 50%) past bo'lsa, cooldown `TEST_LOW_SCORE_COOLDOWN_MULTIPLIER`ga
  (default 3, ya'ni 30 daqiqa) ko'paytiriladi — tez-tez past-sifatli qayta urinishni yanada
  qiyinlashtiradi. `testRateLimiter` (`middleware/rateLimiter.ts`) — IP
  bo'yicha qo'shimcha himoya qatlami.
- **Sessiyani qayta boshlash (restart):** oldin faol (`in-progress`) sessiya
  bor bo'lsa, oddiy (QA bo'lmagan) foydalanuvchi uchun ham endi `409` bilan
  butunlay bloklanmaydi — masalan boshqa tilda qayta boshlash uchun
  `MAX_FREE_RESTARTS` (2) marta **bepul** qayta boshlash mumkin (eski sessiya
  `terminated` + `terminationReason: 'Abandoned by user restart.'` qilib
  belgilanadi). 2 martadan oshsa, oddiy cooldown bilan bir xil
  `TEST_ATTEMPT_COOLDOWN_MINUTES` kutish talab qilinadi (`429`) — tez-tez
  qayta boshlab cooldown/ko'rilgan-savol mantig'ini chetlab o'tishning oldini
  oladi. QA test hisobi bundan ham mustasno — pastga qarang.
- **Ko'rilgan savollarni istisno qilish:** `startTest` foydalanuvchining
  barcha oldingi sessiyalaridagi `questionIds`ni (`Session.find({userId}).distinct(...)`)
  yig'ib, shu ro'yxatdan tashqaridagi savollarni birinchi navbatda taklif
  qiladi (`$nin` bilan `$sample`) — takroriy urinishlarda xotirlab
  olingan savollar emas, yangi savollar chiqadi. Agar texnologiya uchun
  ko'rilmagan savollar yetarli bo'lmasa, qolganini ko'rilganlardan
  to'ldiradi (test qisqarib qolmasin deb).
- **QA/anti-cheat test hisobi (`User.isQaTester`):** `qa@ishzone.uz` / `password123`
  (`seed.ts` orqali seed qilinadi) — oddiy `seeker`, lekin `startTest` ikkita
  qo'riqchidan mustasno: (1) cooldown gate umuman ishlamaydi, (2) "allaqachon
  faol sessiya bor" konflikti o'rniga eski `in-progress` sessiya avtomatik
  `terminated` qilinib, yangisi darhol boshlanadi — ya'ni testni istalgan
  vaqt yarmida qayta boshlash mumkin. Bundan tashqari `POST /test/auto-complete`
  (faqat shu akkaunt uchun, aks holda `403`) sessiyani **darhol 5/5 to'g'ri
  javob bilan** yakunlaydi — `testController.ts`dagi `finalizeSession()`
  orqali `submitTest` bilan bir xil ballash/badge-berish yo'lidan o'tadi.
  Frontendda `test/page.tsx` `api.me().isQaTester` bo'lsa faol test paytida
  "QA: Avtomatik tugatish (5/5)" tugmasini ko'rsatadi (`messages/*.json` →
  `test.qaAutoFinish`). Maqsad — anti-cheat va natija oqimini (ResultCard,
  badge, uz/ru/en lokalizatsiya) real cooldown/savollarsiz tez-tez sinash.
- **Registratsiya IP-limiti:** `authController.register` bitta IP'dan
  `MAX_ACCOUNTS_PER_IP` (default 2) dan ortiq akkaunt ro'yxatdan o'tishiga
  yo'l qo'ymaydi (`User.registrationIp`, `403`) — mavjud akkauntlarga
  tegmaydi, faqat yangi ro'yxatdan o'tishni cheklaydi. Ataylab yumshoq
  (default 2) — umumiy IP'lar (ofis, universitet, NAT) keng tarqalgan,
  qattiqroq limit haqiqiy foydalanuvchilarni bloklab qo'yishi mumkin.
- **AI orqali savol generatsiyasi:**
  - `services/groqQuestionGenerator.ts` — sof Groq chaqiruvchi (DB'siz),
    ikkala quyidagi joy tomonidan ishlatiladi. **Bitta chaqiruvda EN + RU + UZ**
    ni birga so'raydi (`translations: { ru, uz }`) — variantlar soni va tartibi
    ingliz kanonik bilan bir xil bo'lishi majburiy (aks holda savol butunlay
    tashlab yuboriladi — `generateQuestions` ichida himoya filtri bor,
    mos kelmagan tarjima per-candidate shuffle'ni buzib qo'yishi mumkin edi).
    Prompt yana aniq talab qiladi: barcha variantlar bir xil uzunlik/uslubda
    bo'lishi kerak (AI generatsiya qilingan testlardagi klassik kamchilik —
    eng uzun/batafsil variant deyarli har doim to'g'ri javob bo'lib chiqadi,
    shuning uchun aniq taqiqlangan) va to'g'ri javob indeksi savoldan-savolga
    har xil pozitsiyada bo'lishi kerak. **Diqqat:** AI tarjima sifati kafolatsiz
    (model ba'zan noto'g'ri belgi/skript aralashtirib qo'yishi mumkin) —
    strukturaviy tekshiruv bor (variantlar soni mos kelishi), lekin tarjima
    matnining tabiiyligi qo'lda tekshirilmagan.
  - `services/questionImportService.ts` — savollarni bazaga yozadi
    (`translations` maydoni bilan birga, agar mavjud bo'lsa), matn bo'yicha
    (katta-kichik harf/probel farqisiz) **dublikatlarni o'tkazib yuboradi**,
    `category`ni `technology`ga tenglashtirib to'ldiradi (`seed.ts`
    konvensiyasi bilan bir xil). Tarjimasiz savollar `startTest`da
    `localizeContent` orqali kanonik inglizchaga fallback qiladi.
  - `scripts/generateQuestions.ts` (`npm run generate-questions`) — alohida,
    uzoq muddatli process (API server bilan bir jarayonda emas). Groq
    chaqirib, natijani o'zining `POST /api/webhooks/questions`iga yuboradi
    (DB bilan to'g'ridan-to'g'ri ishlamaydi — butunlay boshqa joyda deploy
    qilinishi mumkin). `node-cron` bilan o'z-o'zini rejalashtiradi
    (`GENERATE_CRON`, default kuniga bir marta soat 03:00). `RUN_ONCE=true`
    — bir martalik test uchun. Kerakli env: `GROQ_API_KEY`, `WEBHOOK_URL`,
    `QUESTION_IMPORT_SECRET`.
  - `services/autoRefillService.ts` (`maybeRefill`) — **in-process**,
    `startTest`dan chaqiriladi: agar texnologiyaning umumiy savol soni
    `AUTO_REFILL_THRESHOLD`dan (default 15) kam bo'lsa, fon rejimida
    (await qilinmasdan — foydalanuvchi so'rovini bloklamaydi) Groq'dan
    yangi partiya so'rab, to'g'ridan-to'g'ri `questionImportService` orqali
    bazaga yozadi. Bitta texnologiya uchun `AUTO_REFILL_COOLDOWN_MINUTES`
    (default 30) ichida faqat bir marta ishga tushadi (xotiradagi debounce
    — process qayta ishga tushsa tozalanadi). `GROQ_API_KEY` sozlanmagan
    bo'lsa jimgina hech narsa qilmaydi.
- **Savol import webhook (`POST /api/webhooks/questions`):** tashqi
  avtomatlashtirish (yuqoridagi skript, yoki Make.com) uchun — JWT o'rniga
  `X-Webhook-Secret` header (`QUESTION_IMPORT_SECRET`) bilan himoyalangan
  (`middleware/verifyWebhookSecret.ts`). Secret sozlanmagan bo'lsa route
  `503` qaytaradi (ochiq qolib ketmaydi). Body: `{ questions: [{ technology,
  difficulty, text, options, correctAnswer }] }` — `validation/webhookSchemas.ts`
  qattiq tekshiradi (`technology` faqat `ALL_TECHNOLOGIES`dan,
  `correctAnswer` `options` chegarasidan oshmasligi kerak). Import mantig'i
  (dublikat tekshiruvi, `category` to'ldirish) `questionImportService`da.

## Frilanser profili (`/u/<handle>` uchun backend)

`controllers/profileController.ts` + `models/PortfolioItem.ts` + `models/Review.ts`.

- **`User`dagi yangi maydonlar:** `username` (ommaviy `@handle`, **`sparse`
  unique** — bu maydon paydo bo'lishidan oldin ochilgan akkauntlarda yo'q,
  shuning uchun `null`lar unique indexda to'qnashmasin deb `sparse`),
  `avatarUrl`, `coverUrl` (kompyuterdan yuklangan fayl **yoki** tashqi
  havola — pastdagi "Rasm yuklash" bo'limiga qarang), `specialization`, `skills[]`,
  `about`, `socials` (7 tarmoq: telegram/instagram/linkedin/github/behance/
  dribbble/website), `country`, `language`, `timezone` (IANA zona — mahalliy
  vaqtni **klient** hisoblaydi), `lastSeenAt`.
- **Onlayn holati:** `lastSeenAt` `getMe`da yangilanadi, lekin **throttle**
  bilan (`ONLINE_TOUCH_MS`, 2 daqiqa) — klient har sahifa yuklanishida
  `/auth/me` chaqiradi, har chaqiruvda yozish bekorga bo'lardi. Yozuv
  fire-and-forget: xato bo'lsa so'rovga chiqmaydi (holat kosmetik).
  "Onlayn" = `Date.now() - lastSeenAt < ONLINE_WINDOW_MS` (5 daqiqa) —
  oyna throttle'dan sezilarli keng bo'lishi shart.
- **`username` avtomatik beriladi:** `authController.generateUsername` —
  email local-part'idan, to'qnashuvda `2`, `3`, … qo'shiladi. Topilmasa
  registratsiya baribir davom etadi (profil `id` orqali ochiladi).
- **Handle ikki xil bo'ladi:** `resolveUser` avval `username` bo'yicha,
  topilmasa `ObjectId` bo'yicha qidiradi — eski akkauntlar `/u/<id>` bilan
  ham ochiladi.
- **`middleware/optionalAuthenticate.ts`** — token bo'lsa `req.user`ni
  to'ldiradi, bo'lmasa/yaroqsiz bo'lsa **hech qachon 401 tashlamaydi**.
  Ommaviy, lekin egasiga boshqacha ko'rinadigan sahifalar uchun
  (`isOwner`/`isMine` bayroqlari). Holatni **o'zgartiradigan** har bir
  endpoint hamon oddiy `authenticate` ortida.
- **Egalik tekshiruvi — so'rov filtrida:** portfolio/sharh mutatsiyalari
  `{ _id, userId: req.user.userId }` bilan qidiradi, ya'ni birovnikini
  tahrirlashga urinish hech nimaga mos kelmay `404` qaytaradi. UI'da
  tugmani yashirish — faqat ko'rinish, himoya emas.
- **Bo'sh satr = maydonni tozalash:** `PATCH /auth/me` va portfolio
  `PATCH`ida `''` yuborilsa maydon `$unset` qilinadi (profilda umuman
  ko'rsatilmaydi); kalitni umuman yubormaslik — "tegma" degani.
  `validation/userSchemas.ts`dagi `linkField`/`textField` shu shartnomani
  tekshiradi.
  > **Diqqat (mongoose tuzog'i):** `socials` — nested subdocument.
  > `{...user.socials}` bilan nusxalash **maydonlarni emas, mongoose
  > ichki xossalarini** ko'chiradi. Shuning uchun `applyProfileFields`
  > har bir tarmoqni `user.set('socials.<platform>', …)` bilan alohida
  > yozadi (`undefined` — unset). Bu xatolik test bilan ushlangan.
- **Sharhlar:** `POST /users/profile/:handle/reviews` — o'zini sharhlash
  `403`; qayta yuborish eskisini **upsert** bilan yangilaydi. O'chirishni
  faqat muallif qila oladi.
- **Kaskad:** `deleteMe` endi `PortfolioItem` va `Review`ni ham o'chiradi —
  sharhlar **ikkala yo'nalishda** (profilga kelganlari + o'zi yozganlari,
  aks holda o'chirilgan muallif nomi boshqa profilda osilib qolardi).
- Testlar: `controllers/profileController.test.ts` (29 ta) — ommaviy o'qish,
  email/hash sizib chiqmasligi, begona portfolio/sharhni tahrirlab
  bo'lmasligi, bo'sh-satr tozalash, username validatsiya/409/rename.

## Rasm yuklash (upload) — Cloudinary

> **2026-07-26 o'zgarish:** ilgari rasmlar backend konteynerining o'z diskiga
> (`/uploads`) yozilardi — Railway/Vercel fayl tizimi **efemer** bo'lgani
> uchun har restart/deploy'da barcha rasmlar batamom yo'qolardi (Volume
> ulanmagan bo'lsa). Endi rasmlar **Cloudinary**ga (tashqi, doimiy xotira)
> yuklanadi — bu muammoni butunlay, konfiguratsiyasiz hal qiladi.

`POST /api/uploads/image` (`authenticate` + `uploadRateLimiter`) →
`{ url: 'https://res.cloudinary.com/<cloud>/image/upload/v.../ishzone-uploads/<uuid>.<ext>', bytes, mime }`.
Servis: `services/imageStorage.ts`. Kerakli env: `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (bepul hisob, cloudinary.com) —
sozlanmagan bo'lsa `POST /uploads/image` aniq xato xabari bilan 500 qaytaradi,
lekin **boshqa hech qanday endpoint buzilmaydi** (`env.ts`da ataylab
ixtiyoriy, `groqApiKey` bilan bir xil pattern).

- **Nega alohida endpoint:** klient avval rasmni yuklaydi, keyin qaytgan
  URL'ni forma bilan birga saqlaydi. Shu sabab profil/portfolio endpointlari
  toza JSON bo'lib qoladi va UI hali saqlanmagan rasmni ham ko'rsata oladi.
- **URL to'liq (absolyut) holda saqlanadi** — avvalgi origin'siz
  `/uploads/...` konventsiyasidan farqli, Cloudinary URL'i o'zi bilan
  origin'ni olib yuradi. `frontend/src/lib/images.ts#resolveImageUrl` endi
  shunchaki identity funksiya (o'zgarishsiz qaytaradi) — kelajakda yana
  o'zgarsa, shu bitta joy kifoya.
- **Xavfsizlik (asosiy qarorlar) — o'zgarishsiz qoldi:**
  - **Magic-byte tekshiruvi** (`detectImageFormat`) — `Content-Type` ham,
    fayl nomi ham **klient nazoratida**, shuning uchun formatni faqat
    faylning o'z baytlari hal qiladi (Cloudinary'ga yuborishdan **oldin**,
    hali shu jarayon xotirasida). `image/png` deb belgilangan HTML
    rad etiladi (test bilan qoplangan).
  - **SVG ataylab qo'llab-quvvatlanmaydi** — SVG bu rasm emas, hujjat:
    ichida `<script>` bo'lishi mumkin.
  - **Fayl nomi hech qachon klientdan olinmaydi** — Cloudinary `public_id`
    sifatida `crypto.randomUUID()` beriladi (`ishzone-uploads/<uuid>` papkada).
  - `multer.memoryStorage()` — baytlar tekshirilmaguncha hech qayerga
    yozilmaydi; `limits.fileSize` (`MAX_UPLOAD_BYTES`, default 5 MB) oqimni
    yarmida uzadi.
- **Bazada saqlanadigan qiymat** `INTERNAL_UPLOAD_RE` bilan tekshiriladi —
  aynan bizning `ishzone-uploads/<uuid>.<ext>` papka+nom konventsiyasiga mos
  Cloudinary URL'i, anchored. Faqat `res.cloudinary.com` domenini tekshirish
  yetarli emas edi: boshqa papkadagi/hisobdagi Cloudinary asseti ham shu
  tekshiruvdan o'tib, `deleteImage`ga "bizniki" sifatida uzatilishi mumkin edi.
- **Railway/Vercel deploy:** hech qanday Volume, `RAILWAY_VOLUME_MOUNT_PATH`
  yoki kross-domen static-serving sozlamasi endi kerak emas — shu bilan
  Dockerfile'dagi root→`su-exec`→`node` tushish zanjiri ham olib tashlandi
  (`docker-entrypoint.sh` o'chirildi, `Dockerfile`da endi to'g'ridan-to'g'ri
  `USER node`). Kerak bo'lgan yagona narsa uchta `CLOUDINARY_*` env
  o'zgaruvchi.
- **Orfan yuklamalarni tozalash — ikki qatlam, ikkalasi ham saqlanib qoldi,
  endi Cloudinary Admin API orqali:**
  1. **Darhol:** avatar/muqova/portfolio rasmi almashtirilganda yoki yozuv
     o'chirilganda eski asset darhol o'chiriladi (`userController`,
     `profileController`, `cloudinary.uploader.destroy`); `deleteMe` esa
     akkauntning barcha rasmlarini (hujjatlar o'chishidan **oldin** yig'ib
     olib) tozalaydi.
  2. **Davriy:** `services/uploadCleanup.ts` — foydalanuvchi tahrirlash
     oynasida rasm yuklaydi (preview uchun u darhol Cloudinary'ga tushadi),
     keyin **saqlamasdan oynani yopadi** — hech kim bu assetga ishora
     qilmaydi. Sweeper `cloudinary.api.resources({ prefix: 'ishzone-uploads/' })`
     bilan butun papkani ro'yxatlab, bazadagi referenslar bilan taqqoslaydi
     va **24 soatdan eski** hamda hech qayerda ishlatilmagan assetlarni
     `cloudinary.api.delete_resources` bilan (100talik partiyalarda)
     o'chiradi. Grace period sababi avvalgidek: hozirgina yuklangan asset
     ta'rifiga ko'ra "ishlatilmagan" bo'ladi. `index.ts`da rejalashtiriladi
     (boot'dan 60s keyin, so'ng har 6 soatda; timerlar `unref()`).

## Endpointlar (`/api`)

`/health` · `/auth` (register, login, google [GET, redirect], google/callback [GET, redirect],
refresh, logout, logout-all, forgot-password,
reset-password, me [GET/PATCH/DELETE]) ·
`/test` (catalog, start, submit, auto-complete [QA-tester only], tab-switch, violation) · `/jobs`
(GET list `?type=&level=&stack=&keyword=&location=&salaryMin=&salaryMax=&sort=&postedBy=`,
`stack` comma-separated multi-list, e.g. `?stack=frontend,backend`; `postedBy` —
muallifning user id'si (24-hex, Zod tekshiradi), employer'ning "Mening
vakansiyalarim" tabi uchun, ommaviy ma'lumot — auth shart emas),
GET `:id` [public, `optionalAuthenticate`], POST create, POST `:id/apply` [ariza],
GET `:id/applications` [faqat employer]) ·
`/users` (leaderboard · GET `profile/:handle` [ommaviy, `optionalAuthenticate`] ·
POST `profile/:handle/reviews` · POST/PATCH/DELETE `me/portfolio[/:id]` ·
DELETE `me/reviews/:id`) · `/chat` (GET `conversations`, POST `conversations`,
GET/POST `conversations/:id/messages`, POST `conversations/:id/read` — hammasi
`authenticate`) · `/applications` (GET `mine`, PATCH `:id`) · `/uploads` (POST
`image` — rasm yuklash) · `/admin` (GET `violations`, stats, users CRUD, jobs CRUD,
sessions/list, questions/list — admin-only) · `/webhooks` (POST `questions` —
AI savol import, `X-Webhook-Secret` bilan himoyalangan).

- **`PATCH /auth/me`** (`userController.updateMe`, `validation/userSchemas.ts`) —
  o'z profilini tahrirlash: `role` (seeker ⇄ employer), `name`/`email`/`newPassword`/
  `primaryDirection` **va barcha frilanser-profil maydonlari** (`username`,
  `avatarUrl`, `coverUrl`, `specialization`, `skills`, `about`, `socials`,
  `country`, `language`, `timezone`) — barchasi ixtiyoriy, faqat yuborilgan
  maydon o'zgaradi. `role` faqat `employer | seeker` (admin panel orqali
  o'zgartiriladi, bu yerda emas — `updateMeSchema` da `admin` yo'q).
  `username` band bo'lsa `409`. `skills` butun ro'yxatni almashtiradi
  (registrsiz dublikatlar olib tashlanadi). `newPassword` yuborilsa `currentPassword`
  ham majburiy (schema `refine` + controllerda qayta tekshiriladi,
  `utils/password.ts#verifyPassword`). Email band bo'lsa `409`. `primaryDirection`
  `null` bilan tozalanadi, DIRECTIONS enumiga qarshi tekshiriladi.
- **`PATCH /admin/users/:id`** (`adminController.updateUser`) — `role` va/yoki
  bitta `direction` + `verificationLevel` (Tier) juftligini yangilaydi
  (`update['verificationLevels.<direction>'] = tier`) — butun xaritani emas,
  faqat bitta yo'nalishni.
- **`DELETE /auth/me`** (`userController.deleteMe`) — parol bilan tasdiqlangan
  o'z-o'zini o'chirish. Kaskad: `Job.deleteMany({postedBy})`,
  `Session.deleteMany({userId})`, `RefreshToken.deleteMany({userId})`, keyin
  `User` hujjati o'chiriladi — orfan yozuv qolmaydi.
- `hashPassword`/`verifyPassword` `utils/password.ts`ga chiqarilgan (avval
  `authController.ts`da mahalliy edi) — `register`, `updateMe`, `deleteMe`
  bittasidan foydalanadi.
- **Parol hashlash — bcrypt (`bcryptjs`):** `hashPassword` endi `bcrypt.hashSync`
  (12 round) ishlatadi. Oldingi self-rolled scrypt (`salt:derived` hex format)
  hali ham **login vaqtida tekshirish uchun** qo'llab-quvvatlanadi
  (`verifyPassword` hash prefiksiga (`$2...`) qarab qaysi algoritmni ishlatishni
  aniqlaydi) — bu bcrypt'dan oldin ro'yxatdan o'tgan userlar login qila olishi
  uchun. `authController.login` muvaffaqiyatli login'dan so'ng eski scrypt
  hash'ni **shaffof ravishda bcrypt'ga qayta hashlaydi** (`passwordHash`ni
  yangilab saqlaydi) — shu orqan vaqt o'tishi bilan barcha faol userlar
  bcrypt'ga o'tadi, alohida migratsiya skripti kerak emas. `seed.ts` endi
  o'zining scrypt nusxasini emas, shu `hashPassword`ni ishlatadi (yangi
  seed'langan userlar to'g'ridan-to'g'ri bcrypt bilan yaratiladi).

> `GET /jobs` e'lon egasining reytingini `populate` qilib qaytaradi (`rating` maydoni).
> Barcha admin endpointlar `authenticate` + `adminOnly` middleware bilan himoyalangan.

## Konvensiyalar

- **CORS:** `CLIENT_ORIGIN` (`.env`) — comma-separated ro'yxat (`env.clientOrigins`,
  `config/env.ts`), `app.ts`dagi `cors()` va `sockets/antiCheat.ts`dagi socket.io
  CORS'ga to'g'ridan-to'g'ri array sifatida beriladi. Prod'da deploy qilingan
  frontend domenini shu ro'yxatga qo'sh (masalan
  `http://localhost:3000,https://ishzone-frontend.vercel.app`) — aks holda
  brauzer preflight so'rovni CORS xatosi bilan bloklaydi.
- Path alias `@/` → `backend/src/`.
- Yangi endpoint: model → controller (`asyncHandler`) → Zod sxema → route → `routes/index.ts` ga ulash.
- Sirlarni hech qachon commit qilma; `.env.example` ni yangilab qo'y.

## 📝 Hujjatni yangilab borish (MAJBURIY)

Yangi endpoint / model / servis / konvensiya qo'shsangiz — shu `backend/CLAUDE.md`
ni **o'sha PR ichida** yangilang. Yangi `.env` o'zgaruvchi bo'lsa `.env.example` ni
ham. Batafsil qoida: ildiz `/CLAUDE.md` → "Hujjatlarni yangilab borish".

## Domen egalari (`docs/team/`)

- **Sardor** — auth, jwt, middleware, sockets/antiCheat + chatSocket, User/Session/RefreshToken,
  Conversation/Message/Application (live chat + arizalar), config, infra, admin
  **auth/xavfsizlik** qatlami (`requireAdmin`, `role`, `/admin/violations`).
- **Fazilov** — data/questions, config/catalog (savol kontenti).
- **Hidoyatov** — jobController, jobRoutes, Job, jobSchemas + admin **panel/biznes mantiq**
  (CRUD, moderatsiya, dashboard UI) — Sardorning admin auth qatlami ustiga quriladi.
