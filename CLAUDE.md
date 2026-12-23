# Dylan Portfolio — ghi chú cho Claude Code

Portfolio cá nhân của Dylan (UI/UX – Product Designer, Finance & Ecommerce).
Site tĩnh HTML/CSS/JS thuần, **không có build step**. Motion mô phỏng
[noho.ink](https://noho.ink/) (slider homepage) và
[madeinevolve.com](https://madeinevolve.com/) (list "Other projects" ở Works).

Lịch sử đầy đủ của dự án (từng yêu cầu, số liệu research, lý do của các quyết định)
nằm ở `docs/HANDOFF.md` — đọc file đó khi bắt đầu một việc mới hoặc khi cần biết
vì sao code đang như vậy.

## Làm việc với người dùng
- Trả lời bằng **tiếng Việt**, ngắn gọn. Người dùng là designer, quen motion/UX.
- **Thử nghiệm phải đảo ngược được**: thêm option/toggle (trong `CONFIG` + panel G),
  không xoá hành vi cũ. Bản Pixel không được làm ảnh hưởng bản gốc.
- Thông số motion nằm trong object `CONFIG` của từng file và chỉnh được trong panel G.
  Người dùng tự chỉnh rồi dán giá trị vào `CONFIG` — **không ghi đè giá trị họ đã đặt**
  (vd `home.js`: `sidePadding: 80`, `followDuration: 1.6` là giá trị của người dùng).
- Ảnh và nội dung hiện là **placeholder**; Figma là nguồn chuẩn cho layout.
- Trước khi báo xong: chạy thử trong trình duyệt, không có lỗi console, so với Figma nếu có.
  Thử cả bản gốc lẫn bản Pixel khi sửa code dùng chung.

## Chạy & kiểm tra
- Mở `index.html` trực tiếp (file://) là chạy. Hoặc server tĩnh: `npx serve .` /
  `python -m http.server 8765`.
- Panel chỉnh thông số: phím **G** (ẩn mặc định).
- Bản Pixel: `pixel.html` hoặc `index.html?fx=pixel`; về bản gốc: `?fx=original`.
- Preloader chỉ chạy lần đầu trong một tab (sessionStorage `dp:visited`) — muốn xem lại thì mở tab mới.
- **Deploy (GitHub Pages)**: push lên `main` → workflow `.github/workflows/pages.yml` chạy
  `tools/make_dist.py` rồi đăng `dist/` (~1 phút, xem tab Actions của repo). Site trên mạng là commit
  đã push, không phải file đang sửa trên máy. `dist/` sinh ra, đừng sửa tay.
  Xem bản build trên máy: `python tools/make_dist.py` rồi preview `dist` (cổng 8766, `.claude/launch.json`).
- **Nội dung = Pages CMS** (app.pagescms.org, từ 18/12): `projects.json`, `other.json`, `profile.json`,
  `resume.json`, form ở `.pages.yml`. Mỗi lần lưu trên CMS là một commit lên `main` (→ deploy), nên
  `git pull` trước khi sửa. `make_dist.py` kiểm tra các file đó rồi sinh `data.js` cho dist;
  `assets/js/data.js` trong repo chỉ dùng khi mở thẳng file, có thể cũ hơn site thật.
  Field mới trong JSON → thêm vào `.pages.yml` (có `description` để giải thích).
- **Dashboard theo dõi `/stats`** (22/12, `stats.html`, link ẩn + noindex, chỉ tiếng Việt):
  - *Tốc độ*: `.github/workflows/measure.yml` chạy Lighthouse sau mỗi deploy + 03:17 mỗi ngày, lưu
    `speed.json` ở nhánh **`metrics`** (không merge vào main, không sửa tay). `assets/stats/speed.json`
    chỉ là số đo đầu tiên trên máy Dylan, dùng khi chưa đọc được nhánh đó.
    Đo trên máy: xem đầu file `tools/measure.mjs` (cần `LH_DIR`; trong Git Bash thêm `MSYS_NO_PATHCONV=1`).
  - *Truy cập*: GoatCounter `tranduchoanglan2` (không cookie). `stats.js` gửi lượt xem + cú bấm;
    dashboard đọc API bằng khoá "Read statistics" người dùng tự dán, chỉ nằm trong localStorage
    `dp:stats-key`. **Khoá không bao giờ vào repo.** Tắt đo: `CONFIG.site = ''` trong `stats.js`.
  - *Hành vi* (22/12): `stats.js` ghi mọi thứ khách làm vào trình duyệt của họ (`DP.Behavior`), và gửi sự kiện gộp
    `step …` (phễu), `read <id> 25…100`, `time <phần> 3|15|60`, `rage <trang>`. Hiện ở 2 nơi: console công khai cuối
    trang About (`console.js`, mỗi khách thấy chính mình; G › About · console để tắt hoặc đổi màu) và "Hành vi khách" trong `/stats`.
    Đổi hoặc thêm section trên trang thì sửa `SECTIONS` (`stats.js`), `COLUMNS` (`console.js`), `PARTS` (`dashboard.js`).
  - Thêm cú bấm mới: gọi `DP.stat('tên')`, rồi đặt tên tiếng Việt ở `eventName` trong `dashboard.js`
    (và chữ trong nhật ký ở `note` của `stats.js`).
    Đổi cách chạy của preloader thì xem lại `timeShown` trong `measure.mjs` (mốc "Trang hiện ra").
- **Netlify (dự phòng, project `dylan-tran-portfolio`)**: `python tools/make_dist.py` → kéo thả `dist/`
  vào https://app.netlify.com/projects/dylan-tran-portfolio/deploys. Connector Netlify upload
  zip một lần nên hỏng với site ~50MB (lỗi 500) — đừng thử lại cách đó.
- **Domain**: https://dylantran.me (www → chuyển về tên miền gốc), DNS ở Cloudflare. 17/12 chuyển từ
  Netlify sang GitHub Pages: tên miền đã gắn ở repo Settings › Pages; DNS đúng là CNAME `@` và `www`
  → `tranduchoanglan2-dotcom.github.io` (Cloudflare tự flatten ở `@`; 4 bản ghi A 185.199.108–111.153
  cũng được), chế độ DNS only
  (`nslookup dylantran.me` ra 185.199.x.153 là đã trỏ về GitHub). Email trên site: `hello@dylantran.me`
  (HTML các trang + `connect.js`), Cloudflare Email Routing chuyển tiếp về hộp thư riêng của Dylan.
- **Git**: https://github.com/tranduchoanglan2-dotcom/ui-ux_portfolio (**public**, nhánh `main`).
  Thư mục này có `credential.helper` riêng (git config local) nên luôn push bằng tài khoản
  `tranduchoanglan2-dotcom`, dù `gh` đang active tài khoản khác; commit dùng email noreply của GitHub.
  Repo public → không commit secret, token hay email riêng. `dist/` nằm trong `.gitignore`.
- Không có test tự động. Kiểm tra bằng Playwright hoặc Chrome: viewport 1440×982 (kích thước frame Figma),
  chờ ~6.5s cho preloader, rồi rê chuột/click và chụp màn hình. Khung Browser trong app bóp
  requestAnimationFrame khi cửa sổ không ở trước → motion chạy chậm, đừng tin timing ở đó.

## Cấu trúc
```
index.html      Homepage: hero + slider (home.js)
works.html      Works: grid case study + list Other projects (works.js)
project.html    Chi tiết dự án, ?p=<id> (project.js): hero cover + case study Figma dạng lát ảnh
about.html      About: cột nội dung + minimap kiểu code editor bên trái (about.js)
stats.html      Dashboard /stats (dashboard.js + stats.css); không dùng core.js / GSAP
pixel.html      Lối vào bản Pixel (đặt dp:fx rồi chuyển sang index.html?fx=pixel)
assets/css/style.css   Toàn bộ CSS (token, home, works, project, panel, pixel)
assets/js/data.js      PROJECTS (slider + grid nếu featured) và OTHER_PROJECTS (list)
assets/js/i18n.js      EN/VI (thử nghiệm): từ điển VI, nút EN/VI, G › Language — nạp ngay sau data.js
assets/js/case-studies.js  SINH RA bởi tools/slice_case_study.py — đừng sửa tay
assets/js/connect.js   Panel "Let's talk" (mọi trang): nội dung trong TEMPLATE, mở bằng [data-connect]
assets/js/lock.js      Dự án khoá (DP.Lock): hộp password / unavailable, icon ổ khoá trên card
assets/js/stats.js     Đo truy cập GoatCounter + ghi hành vi (DP.Behavior), nạp async cuối mọi trang; DP.stat('tên')
assets/js/console.js   Console "Your visit, measured" cuối trang About; CSS chung với /stats ở assets/css/console.css
assets/js/core.js      window.DP: ease, cursor, Lenis, split line, preloader, chuyển trang
assets/js/tuner.js     Panel G (lil-gui, chỉ tải khi bấm G lần đầu)
assets/js/pixel.js     Bản Pixel: reveal ảnh bằng canvas + cover toàn màn hình
assets/js/avatar.js    Avatar Home + About: pixel art → ảnh thật khi hover (3 kiểu, mặc định Tiles;
                       G › Home · avatar / About · avatar, dùng chung giá trị). Hình học nằm ở CSS
assets/js/home.js | works.js | project.js | about.js   Logic từng trang
assets/vendor/  gsap 3.15 (+CustomEase, ScrollTrigger, SplitText), lenis 1.3, lil-gui 0.21
assets/icons/   favicon.svg + favicon.ico + apple-touch-icon.png (ô vuông tím của logo cũ, link trong <head> mọi trang)
assets/img/     covers/cover-01…06.webp (+ .jpg gốc; 331:243, ảnh thật từ Figma Home 3265:50747; cover-07.webp = Parakeet, cắt từ case study),
                avatar-pixel.webp + avatar-real.webp (tách nền, Figma 3340:63972; avatar.jpg cũ không dùng);
                other/other-*.webp (10 dự án thật: 9 từ Figma 3370:117874 + SubOptic 26-27 ghép mockup, 1212×948; khung preview 448:337 cắt ~2% trên/dưới);
                project-01…07.jpg, other/other-*.jpg (list cũ, không còn dùng) — placeholder
assets/case/<id>/  Lát case study <nn>-<960|1440|1920|2880>.avif|webp (vime, mseller, locapay, kept, winni, parakeet)
tools/measure.mjs  Lighthouse → speed.json (measure | merge), chạy trong workflow measure.yml
tools/          slice_case_study.py + case-studies.json (band Figma → lát ảnh + manifest, alt text)
```

## Kiến trúc
- **Thứ tự script** trên mỗi trang: vendor → `data.js` → `i18n.js` → `core.js` → `tuner.js` → `pixel.js`
  → `connect.js` → `lock.js` → script của trang (index.html / about.html: `avatar.js` ngay trước `home.js` / `about.js`, `console.js` ngay sau `about.js`; project.html: `data.js` + `i18n.js` nằm trong `<head>`;
  thêm `case-studies.js` ngay trước `project.js`).
  `pixel.js`, `connect.js` và trang gọi `DP.createTuner`, nên `tuner.js` phải đứng trước.
- **Case study**: `project.js` đọc `CASE_STUDIES[p.id]`; có → dựng lát `<picture>` (AVIF/WebP,
  srcset, lazy) và xoá `.p-template`; không có → template placeholder. Cập nhật ảnh/alt: xem
  docstring `tools/slice_case_study.py` (`--meta` chỉ làm lại alt + màu nền). Nguồn chỉ rộng 1920 (Parakeet,
  tải từ Behance) thì đặt `scale: 1` + `widths` riêng trong `case-studies.json`. Chi tiết: HANDOFF mục 24.
- **Let's talk**: `DP.Connect` (`open`, `close`, `isOpen`). Khi mở: Lenis trang dừng, phần còn lại
  `inert`, URL `#lets-talk`. Script trang nào lắng nghe chuột toàn cửa sổ phải bỏ qua khi
  `DP.Connect.isOpen` (như `home.js`). Hover thanh tím = `.hl` + `highlight()`; pill đen = `.dp-pill`.
- **Dự án khoá** (`lock.js`, 18/12): `access` trong CMS = `public` | `unavailable` | `password`.
  Build thay password bằng `lock` = sha256(`<id>:<password>`). **Khoá nhẹ** theo lựa chọn của người
  dùng: repo public nên password và ảnh case study vẫn đọc được ở GitHub. Home/Works gọi
  `DP.Lock.guard(p, go)` (card có `data-lock-own`); link khác tới dự án khoá bị chặn ở click capture;
  mở link trực tiếp thì `project.js` chỉ dựng case study sau khi đúng password. Chi tiết: HANDOFF mục 20.
- **Ngôn ngữ**: chữ mới trên site (HTML, `data.js`, chữ do JS tạo) phải thêm bản dịch vào `VI`
  trong `i18n.js`; chữ JS tạo phải bọc `I18N.t()`.
- **Thanh cuộn**: `html[data-sb]` (`core.js`, G › Site). Mặc định ẩn thanh native trên máy có
  chuột + thanh mảnh `.sb` — vì `lenis-stopped` làm thanh native biến mất/hiện lại (trang giật ngang).
- **Intro mode** do inline script trong `<head>` quyết định trước lần vẽ đầu:
  `is-intro` (lần đầu trong tab → preloader), `is-return`, `is-shared` (đến từ chuyển trang
  "ảnh nở full màn hình"). Phần tử `[data-intro]` bị ẩn tới khi JS gọi `DP.markReady()`;
  có failsafe 6s (`intro-failsafe`). Script trong `<head>` cũng đọc `?fx=` → class `fx-pixel`.
- **sessionStorage**: `dp:visited`, `dp:shared`, `dp:fx`, `dp:pxcolor`, `dp:pt` (vừa rời trang bằng
  chuyển trang "sheets" → inline script `<head>` thêm `pt-in`, trang mới bắt đầu bị phủ).
  **localStorage**: `dp:tuner:<id>` = giá trị đã chỉnh trong panel (ghi đè `CONFIG` trên máy đó);
  `dp:tuner:i18n` giữ cả ngôn ngữ đang chọn, `dp:tuner:site` giữ kiểu thanh cuộn;
  `dp:unlock` = { id: lock } các dự án đã nhập đúng password; `dp:nostats` = không đếm máy này,
  `dp:stats-key` = khoá đọc GoatCounter (chỉ trên máy Dylan). sessionStorage `dp:visit` = đã đếm khách này.
  `dp:seen` (localStorage) và `dp:session` (sessionStorage) = nhật ký hành vi của khách, chỉ nằm trên máy họ.
- **Panel**: `DP.createTuner({ id, title, config, build(folder, apply), apply, first })` —
  một panel mỗi trang, mỗi module một section, có Copy JSON / Reset.
- **Chuyển trang**: link nội bộ bị chặn trong `core.js` → `Transition.leave` (fade; bản Pixel
  là ô vuông). Click ảnh đang mở ở slider hoặc card ở Works → `Transition.expand` (ảnh nở
  full màn hình → `project.html` với hero cùng hình học).
- **Pixel**: `DP.Pixel.image(img, { host, cols, style })` tạo canvas phủ lên img, điều khiển
  bằng tiến trình `p` 0→1 (`.to()`, `.set()`); khi `p = 1` canvas ẩn, img hiện lại.
  `DP.Pixel.leave / arrive / dissolve` cho chuyển trang và preloader. Chỉ chạy khi `html.fx-pixel`.

## Quy ước style & motion
- Token (`:root`): `--bg #F8F6F4`, `--btn #EDE9E2`, `--lilac #B3A4DA`, `--lilac-2 #CDC1EC`,
  chữ `#000` / `#111`. Font Manrope 600/800 tự host (latin, latin-ext, vietnamese).
- Đơn vị: `--u` = 1px thiết kế của frame Figma 1440×982, co theo `min(vw/1440, vh/982)`
  (header, homepage một màn hình); `--uw` co theo chiều ngang (trang cuộn: Works).
  Mobile (<768px): 1px.
- Ease (CustomEase, lấy từ noho): `custom-our` (.17,.17,0,1) cho mọi reveal,
  `custom-popup` (.6,0,0,1), `preloader` (.5,0,0,1), `hero2` (.16,.56,.44,1).
- Chữ trên site dùng dấu `-` thường, **không dùng `—`** (yêu cầu 16/12: tiêu đề tab, aria-label, data, i18n).
  En dash trong khoảng (`4–8 weeks`, `Nov 2025 – Present`) vẫn giữ.
- Logo chỉ còn chữ "Dylān Portfolio": ô vuông `.logo__mark` vẫn trong HTML nhưng bị ẩn
  (`html:not(.logo-mark)`); bật lại ở G › Site › Logo square (`SITE.logoMark`).
- Reveal chuẩn: chữ theo dòng trong mask `yPercent 108 → 0`, 1s, stagger .12, `custom-our`;
  ảnh `yPercent 100 → 0` trong khung `overflow: clip`.

## Những lỗi đã gặp — tránh lặp lại
- `will-change: transform` trên phần tử bị scale → Chrome giữ raster 1× nên ảnh phóng ×1.95 bị mờ.
- Đặt `transform` bằng CSS cho phần tử GSAP sẽ tween → GSAP đọc thành px và ảnh lệch hẳn khỏi khung.
- CSS `transition` và GSAP trên cùng một thuộc tính → giật; tách ra 2 phần tử lồng nhau.
- `loading="lazy"` cho ảnh trong layer `visibility: hidden` → lần hover đầu ảnh hiện ra trống.
- lil-gui chặn phím khi nút trong panel đang focus → lắng nghe phím G ở capture phase.
- Headless Chromium bắn `pointermove` giả tại (0,0) lúc load → đã bỏ qua trong code.
- ScrollTrigger đo vị trí khi trang đang dịch chuyển lúc intro → gọi `ScrollTrigger.refresh()` sau intro.
- SplitText `mask: 'lines'` đặt `overflow: clip` vừa khít line-height → cắt đuôi g/y/p và dấu
  tiếng Việt. Đã thay bằng `.line-mask { clip-path: inset(-.3em -.2em) }`; dòng ẩn nằm ở
  `split.from` (≈150%, không còn 108) — dùng `DP.hideLines(split)`, đừng đặt `yPercent: 108` tay.

## Figma
File key `VDWBh0JECKsjDhMlxzqiOV` ("Cá nhân mSeller").
- Homepage: section `2919:48513` — frame "Home" `2919:48557`, "Home – Work focus" `2919:48514`,
  note interaction `2919:48594`.
- Works: section `2922:48600` — frame "Project list" `2910:46194`, card hover `2911:48476`,
  note `2911:48454`.
- Home (nội dung + ảnh hiện tại): frame `3265:50747`. About: frame `3265:50794`.
- Projects (case study, 1920 rộng): section `3221:59684` — VIME `3221:56782`, mSeller `3221:59685`,
  LocaPay `3221:61926`, Kept `3221:63930`; Winni `3297:62356` (15 ảnh, xuất từng ảnh). Frame cao
  > 21800 px phải xuất 1.5× thành nhiều band (Figma giới hạn 32768 px). Chú thích slide cuối
  VIME/mSeller đã sửa (14/12) bằng Figtree vì Averta không tải được trong plugin Figma.
- Avatar pixel → ảnh thật: section `3340:63972` (pixel `3339:63769`, ảnh thật `3340:63969`, nền `#D6CAF7`).
- Let's talk: frame "Home" `3300:62943` (Dialog `3300:62986`); hover email `3300:63212`;
  pill homepage `3300:63213`.
- Other projects (ảnh + link từng dự án): section `3370:117874`, mỗi ảnh một frame 808×632.
- Connector Figma phải đăng nhập đúng tài khoản sở hữu file; tài khoản khác báo "could not access"
  (17/12 phải kết nối lại).

## Còn trống / có thể làm tiếp
- Nút My CV mở PDF `assets/cv/Tran-Duc-Hoang-Lan-CV.pdf` (tab mới); bản VI thì `i18n.js` đổi sang
  `-CV-VI.pdf` (21/12). Cập nhật CV = thay 2 file đó, giữ tên. Link LinkedIn/Behance/Dribbble trong Let's talk là `#`.
- Ledger, Galerie (cover 01, ảnh 07) vẫn là tên/nội dung placeholder, chưa có case study.
  Winni: năm `2023` là đoán, timeline `—`.
- Case study chỉ có bản 1920 trong Figma: trên điện thoại chữ trong ảnh rất nhỏ.
- Chữ lớn trang About là Manrope 700 nhưng chỉ có file 600/800 → đang hiển thị bằng 800.
  Thêm `manrope-*-700-normal.woff2` + `@font-face` là khớp Figma.
- Thử nghiệm đang bật mặc định, tắt được: khung ảnh Other projects chạy theo chuột
  (`works.js` → `followMouse`), kiểu Mask cho ảnh Other projects (`revealStyle`), Other projects trên
  mobile có thumbnail (`mobileLayout: 'thumbs'`, 19/12; `'list'` = bản cũ), nút EN/VI
  (G › Language), thanh cuộn overlay (G › Site), pill gợi ý homepage (G › Home · slider),
  console cuối trang About (G › About · console, `show`).
- Thử nghiệm có sẵn nhưng TẮT mặc định (15/12): chuyển trang kiểu Let's talk (`SITE.transition`
  'sheets', G › Site › Page transition; bản Pixel vẫn ô vuông), pill căn giữa con trỏ
  (`SITE.pillAlign` 'center', chấm ẩn khi pill hiện), cursor dạng pill trên ảnh homepage
  (`home.js` `cursorShape` 'pill' → `Cursor.setShape`).
