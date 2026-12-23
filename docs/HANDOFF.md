# Bàn giao: lịch sử dự án Dylan Portfolio

Tài liệu này tóm tắt toàn bộ đoạn chat đã xây dựng site (03/11 – 13/12/2026) để làm tiếp
trong Claude Code. Quy ước làm việc và kiến trúc ngắn gọn nằm ở `CLAUDE.md`; file này giữ
chi tiết: người dùng đã yêu cầu gì, research ra con số gì, và vì sao chọn cách làm hiện tại.

Thư mục trên máy người dùng: `C:\Users\Dylan\Desktop\Claude Build\UI UX Port`.

---

## 1. Homepage + slider kiểu noho (03/11)

**Yêu cầu:** nghiên cứu slider ở section "Create spaces that put people at ease…" trên
noho.ink, làm slider có cảm giác giống nhất có thể, và dựng homepage theo Figma
(node `2919:48513`). Ảnh/nội dung dùng placeholder.

**Note trong Figma (`2919:48594`):** rê chuột trong viewport thì slider chạy như noho; hover
project thì cursor to ra và hiện chữ "Scale"; click thì project to ra (frame
"Home – Work focus"); khi đã to, hover ảnh đó thì cursor thành "See detail", click vào
trang chi tiết; animation chủ đạo (page load, image reveal, text reveal, page transition)
giống noho.

**noho dựng thế nào** (đọc thẳng từ bundle `noho.bundle.deferred-heavy.min.js`; stack
Webflow + jQuery + GSAP, ScrollTrigger, CustomEase, SplitText, Lenis):
- DOM: `.mouse-scroll` › `.mouse-scroll-list.layout` (data-text "Scale", data-size
  8.854vw, nền #FFF, chữ #3C3C3C) › `.mouse-scroll-item` › `img.gallery-image`.
- Rê chuột: `x = (mouseX − left) / width × (width − listWidth)`, tween
  `quickTo(list, "x", { duration: 3, ease: "power3.out" })`.
- Hover: item scale 1.3, gốc biến đổi ở đáy (item đầu/cuối gốc trái/phải), các item khác dạt
  ra ±itemWidth × (scale − 1)/2, 0.6s, ease mặc định (power1.out).
- Click: khoá slider, scale ×3, cursor đổi thành "Close" (đảo màu); click lần nữa về 1.3;
  rời chuột khỏi item thì đóng.
- Cursor "magnet": chấm tròn quickTo x/y 0.4s power2.out; mặc định 1.0417vw nền #3C3C3C;
  đổi size/màu 0.4s; chữ fade 0.2s; click nhún scale 0.9 → 1.
- Reveal ảnh: `y 100% → 0`, 1s, stagger 0.12, ease `custom-our` (.17,.17,0,1), ScrollTrigger once.
- Reveal chữ: từng dòng trong mask `y 108% → 0`, 1s, stagger 0.12.
- Preloader: các ease `preloader` (.5,0,0,1), `hero1` (.64,0,.47,.57), `hero2` (.16,.56,.44,1);
  khối hero nhún xuống 31.9% rồi lên. Chuyển trang: fade opacity của trang 0.25s rồi chuyển URL.

**Đã làm:**
- Layout khớp Figma (đã so pixel ở 1440×982); hệ đơn vị `--u` co theo khung Figma.
- Slider: theo chuột toàn viewport (theo note Figma, noho chỉ trong dải ảnh); hover 1.3;
  click → ảnh ×1.95 (645×473 như Figma), **trượt vào giữa** (frame Work focus đặt ảnh ở
  giữa), hiện gradient + vạch lilac + tên + meta.
- Vì ảnh được căn giữa nên không đóng khi rời chuột như noho: đóng bằng click chỗ trống / Esc,
  click ảnh khác để đổi. Cursor: "Scale" (trắng) → "See detail" (tối) → "Close" khi ở ngoài.
- Preloader (bộ đếm 000→100, tấm đen trượt lên), reveal chữ/ảnh, chuyển trang fade.
  "See detail" → ảnh nở full màn hình → `project.html` với hero cùng vị trí, không bị nháy.
- Trang `project.html` mẫu, Lenis, menu mobile, touch: vuốt ngang, chạm ảnh là vào chi tiết.
- Ảnh placeholder tự tạo bằng PIL (không tải được ảnh Figma do mạng bị chặn khi đó).
- Thứ tự dự án sắp sao cho dải ảnh lúc load giống Figma (Ledger, Nexa, ÓStudio, Flowty,
  mSeller, Suno, Galerie).

## 2. Trang Works (03/11)

**Yêu cầu:** build trang Works theo Figma (`2922:48600`), xem techstack phần Case studies
của madeinevolve.com; phần "Other projects" làm giống madeinevolve; phần dự án chính là
grid card cơ bản có hover. Note Figma: "tinh chỉnh look & feel giống ref noho".

**madeinevolve dựng thế nào** (Next.js/Turbopack, giao diện export từ Webflow, GSAP,
Lenis, Typekit; logic ở chunk `3bsyjmbuzfps5.js`):
- Hàng: `.projects__row-item[data-trigger]`, chữ trắng + `mix-blend-mode: difference`.
- Một khối highlight "magnetic" duy nhất (`.magnetic__row`) trượt tới hàng đang hover:
  0.45s `expo.out` (lần đầu `Flip.fit`), rời list thì mờ đi 0.2s.
- Ảnh: `.images-sources` (25vw × 70%, căn giữa dọc); mỗi ảnh bắt đầu `clip-path: inset(50%)`
  → `inset(0%)` 0.8s power2.inOut, opacity 0→1 0.22s, z-index tăng dần để chồng lên ảnh cũ
  (tối đa 20 lớp); rời list thì tất cả khép lại 0.8s.
- Ảnh trôi theo chuột: 8% khoảng cách tới tâm, vùng chết 24px, giới hạn ±16px/±12px,
  quickTo 0.7s power2.out.
- Chữ hiện từng ký tự ngẫu nhiên (SplitText chars, 0.05s, stagger random 0.4).

**Đã làm:** tiêu đề "Wōrks" có vạch lilac trên chữ "o"; grid 3 cột (2 ở tablet, 1 ở mobile),
hover card: zoom ảnh, gradient, vạch + tên + meta trượt lên, nút mũi tên; click card → ảnh
nở sang trang dự án. List Other projects: highlight trượt kiểu madeinevolve với màu
`#EDE9E2` như Figma, hàng khác mờ 30%, tên nhích phải / service nhích trái; chữ hiện kiểu
noho (theo dòng) thay cho kiểu ký tự. Header tự ẩn khi cuộn xuống.
`data.js` thêm `featured` (Ledger không vào grid) và `OTHER_PROJECTS` (9 hàng theo Figma,
"AnVui Interchange" lặp 2 lần y như Figma).

## 3. Ảnh Other projects — đồng bộ với site (03/11)

Người dùng: kiểu mở từ tâm (clip-path) không có ở đâu khác trên site → đổi sang reveal
giống các phần khác. Đã làm: ảnh trượt từ dưới lên trong khung (`yPercent 100 → 0`,
`custom-our`), chồng lên ảnh cũ; rời list thì trượt xuống. Hai lỗi gặp khi làm:
CSS `translateY(100%)` bị GSAP đọc thành px; ảnh `lazy` trong layer ẩn hiện ra trống.

## 4. Panel G, vùng đệm slider, thử nghiệm theo chuột (09/11)

- Ảnh Other projects hiện ra chậm → panel G để tự chỉnh; mặc định giảm 1s → 0.7s.
- Homepage: phải rê sát mép mới thấy project đầu/cuối → thêm `edgeZone` (mặc định 0.15:
  cách mép 15% chiều rộng là đã chạy hết) và `sidePadding`, kèm ô "Show edge zones".
- Thêm (thử nghiệm, phải đảo ngược được): khung ảnh Other projects chạy lên xuống theo
  chuột, chỉ trong dải từ hàng đầu tới hàng cuối (người dùng khoanh vùng bằng ảnh).
  Tắt: `followMouse: false` hoặc bỏ tick trong panel → về vị trí cố định như Figma.
- Panel: lil-gui, lưu localStorage, Copy JSON / Reset.

## 5. Kiểu Mask cho ảnh Other projects (10/11)

Người dùng muốn ảnh đổi "kiểu mask", thêm option trong panel. Đã làm: `revealStyle`
`mask` (mặc định: ảnh đứng yên, mép mask quét qua) | `slide`; `maskDirection`
lên/xuống/trái/phải; `maskShift` (ảnh nhích nhẹ, 12%).
Lúc này người dùng đã tự sửa `home.js` trên máy: `sidePadding: 80`, `followDuration: 1.6`
(noho gốc là 3s) — giữ nguyên các giá trị này.

## 6. Phiên bản Pixel (18/11)

**Yêu cầu:** nghiên cứu hiệu ứng Pixel reveal, làm một phiên bản khác để thử.

**Research:** hai họ phổ biến —
(a) lưới ô vuông màu phủ ảnh theo thứ tự ngẫu nhiên → đổi ảnh bên dưới → ô vuông tan
(Osmo "Pixelated Image Reveal": lưới DOM, gridSize 7, tổng ~0.3s; component Webflow/Framer;
Codrops "Ideas for Pixel Page Transitions" cho chuyển trang);
(b) mosaic/depixelate: ảnh hiện thành khối lớn rồi nét dần (canvas, `imageSmoothingEnabled = false`).
Nguồn: osmo.supply/resource/pixelated-image-reveal,
tympanus.net/codrops/2023/04/05/ideas-for-pixel-page-transitions,
cssscript.com/pixelated-image-transitions.

**Đã làm** (`pixel.js`, bản gốc không đổi):
- Bật bằng `?fx=pixel` / `pixel.html` / panel › Version; nhớ theo tab (sessionStorage).
- Ảnh: canvas phủ lên img, tiến trình `p` 0→1. Hai kiểu: `mosaic` (khối hiện ngẫu nhiên
  rồi nét dần qua `steps` bậc) và `squares` (ô màu lilac phủ → đổi ảnh → ô tan).
- Áp dụng: slider homepage lúc load, card Works, hero + ảnh trang dự án, Other projects
  (`revealStyle: 'pixel'`, cài đặt lưu riêng với key `works-other-projects@pixel`).
- Chuyển trang: ô vuông `#111` phủ màn hình → trang mới hiện ra khi ô tan; preloader vỡ
  thành ô vuông. Giữ nguyên: chữ, hover, click slider, "See detail" (ảnh nở).
- Panel gộp thành một bảng mỗi trang (section Version luôn ở trên cùng), có nút
  "Replay reveals" và "Test transition".

## 7. Chuyển sang Claude Code (13/12)

Tạo `CLAUDE.md` + file này để làm tiếp trong Claude Code trên máy người dùng.

## 8. Nội dung + ảnh thật cho homepage (13/12)

**Nguồn:** frame "Home" mới `3265:50747` (trang "Portfolio UI UX 2026", không cùng section với
`2919:48513`). Frame này không có tên dự án — chỉ có chữ hero, avatar và 6 ảnh slider.

**Đã làm:**
- Eyebrow "Hanoi, Vietnam"; headline "3+ years exp product designer turning complex
  workflows into calm, everyday tools."; meta description theo câu mới.
- Avatar: ảnh thật `assets/img/avatar.jpg` (xuất frame `3265:50777` ở 4×). Ảnh đi cùng khung
  khi reveal; parallax 40% chỉ còn áp cho khối placeholder (bỏ img là về như cũ).
  Avatar được chờ cùng ảnh slider trong preloader.
- 6 ảnh slider → `assets/img/covers/cover-01…06.jpg` (xuất từng frame ở 4× = 1324×972),
  gán theo đúng thứ tự Figma cho Ledger, Nexa, ÓStudio, Flowty, mSeller, Suno. `color` đổi
  theo tông dải trên của ảnh (dùng cho màu logo trên hero trang dự án + màu Pixel).
- Figma có 6 ảnh nên Galerie có `home: false` (ẩn khỏi slider, vẫn ở grid Works với ảnh
  placeholder cũ). `home.js` lọc `p.home !== false`.
- Ảnh placeholder cũ `project-01…07.jpg` vẫn giữ nguyên trong `assets/img/`.

**Lưu ý khi xuất ảnh Figma:** export một node con bị cắt theo khung cha (frame Home 1440).
Ảnh 1, 2, 6 nằm ngoài khung nên phải nhân bản tạm ra ngoài canvas để xuất rồi xoá bản nhân.

**Còn thiếu:** tên/tags/năm/mô tả của 6 dự án vẫn là placeholder — Figma chưa có.

## 9. Trang About + minimap kiểu code editor (13/12)
Nguồn: Figma frame "About" `3265:50794`. Ý tưởng của người dùng: một "thanh scroll như ở
các công cụ code" (ảnh tham chiếu là minimap VS Code với slider xám bo góc).
- `about.html` + `assets/js/about.js` + mục "About page" trong `style.css`. Đơn vị `--uw`
  (trang cuộn, như Works). Header dùng chung của site, nút About active; link `#about` ở
  index/works/project giờ trỏ về `about.html`.
- Bố cục theo Figma: box minimap 257×750 tại (33, 182), viền `#D5CDC0`, padding 24, bản thu
  nhỏ 159px căn phải; cột nội dung 850px tại x 567, khoảng cách khối 124. Khung ảnh trong
  Figma là ảnh tĩnh; trong code là **bản sao DOM thật** của cột phải (`cloneNode`, scale
  159/850, `inert`), nên sửa nội dung thì minimap tự cập nhật.
- Minimap: `position: sticky`. Slider = tiến trình cuộn (như editor): kéo slider → trang
  cuộn (slider bám con trỏ, trang trượt theo sau `dragDuration`, 0 = khoá 1:1); click vào
  minimap → slider canh giữa điểm click, trang trượt tới (`clickDuration`), giữ chuột thì kéo
  tiếp. Cửa sổ thấp: bản sao tự cuộn trong box để slider luôn nằm trên phần đang xem.
- `CONFIG` (panel G › "About · minimap"): stickyTop, bottomGap, sliderMode (always/hover),
  độ đậm slider (thường/hover/kéo), bo góc, inset, click/drag duration + ease, introDuration.
- Reveal: dòng chữ trong mask, đường kẻ hàng vẽ ra (scaleX), chấm lilac pop, tag nổi lên;
  minimap "mở cuộn" từ trên xuống khi vào trang.
- Dưới 1024px minimap ẩn, cột chữ full; mobile xếp nhãn trên nội dung. Email dài được
  `overflow-wrap: anywhere` để không tràn trên điện thoại.
- **Font:** Figma dùng Manrope Bold (700) cho chữ lớn; site chỉ tự host 600/800 nên 700 đang
  hiển thị bằng file 800 (đậm hơn Figma một chút). CSS đã để `font-weight: 700`, thêm file
  `manrope-*-700-normal.woff2` + `@font-face` là tự đúng.
- Khác Figma (giữ nguyên có chủ đích): nav Figma ghi Work / About / Resume / Let's talk, logo
  "Dylan"; site vẫn dùng header chung Works / My CV / About / Contact, "Dylan Portfolio".

---

## 10. Trang dự án = case study từ Figma (13/12)
Yêu cầu: "làm các trang project, để ý performance, tốc độ load". Nguồn: section "Projects"
`3221:59684` (trang "Portfolio UI UX 2026") — 4 frame dài, rộng 1920:
VIME `3221:56782` (cao 33670), mSeller `3221:59685` (25157), LocaPay `3221:61926` (22465),
Kept `3221:63930` (23613). (Chiều cao bản 13/12; bản 16/12 xem mục 17.)

**Cách làm:** case study được dựng thành **các lát ảnh xếp chồng** (không dựng lại bằng HTML —
mỗi frame có hàng trăm layer, ảnh mockup, biểu đồ).
- Xuất từ Figma ở 1.5× (2880 px ngang). Figma giới hạn 32768 px mỗi chiều nên frame cao
  được xuất thành 2 "band" chồng nhau vài trăm px (nhân bản tạm frame vào khung cắt, đặt
  ngoài canvas x=150000, xuất xong xoá; đã kiểm tra không còn node `__tmp_export_`).
- `tools/slice_case_study.py` (Python + Pillow + numpy) cắt band thành lát ~1600 px Figma,
  **chỉ cắt ở chỗ nền phẳng** (6 hàng pixel giống nhau hai bên vết cắt) nên ghép lại liền
  mạch; mỗi lát xuất 4 cỡ 960/1440/1920/2880 × AVIF (q60) + WebP (q80) vào
  `assets/case/<id>/<nn>-<w>.avif|webp`, rồi ghi `assets/js/case-studies.js`
  (`window.CASE_STUDIES`: chiều cao lát, màu nền trung bình, alt text).
- Alt text lấy từ chữ trong Figma, khai báo ở `tools/case-studies.json` (mảng `[y, câu]`).
  Sửa chữ → `python tools/slice_case_study.py --meta` (vài giây, không encode lại ảnh).
  Xuất lại từ Figma → `python tools/slice_case_study.py <thư mục band PNG> [id]`.
- Kết quả: VIME 20 lát, mSeller 16, LocaPay 11, Kept 15. Màn 1440 @1×: cả trang VIME ~0.9 MB
  AVIF, @2× ~1.9 MB; lúc mở trang chỉ tải 2 lát đầu (lazy). So sánh nén: AVIF q55–65 nhỏ hơn
  WebP q80 ~35–40% và nhìn không khác PNG gốc.

**Code:**
- `data.js`: cover 03–06 giờ là LocaPay, mSeller, Kept, VIME (trước là placeholder ÓStudio,
  Flowty, mSeller, Suno — map theo ảnh trên cover). Id `mseller` giữ nguyên vì Other
  projects link tới `project.html?p=mseller`. Ledger, Nexa, Galerie vẫn placeholder.
- `project.html`: thêm `#p-case` + bọc template cũ trong `.p-template`. `project.js`: dự án có
  case study → xoá template (ảnh của nó không tải), dựng `<figure.p-slice><picture>` với
  `srcset`/`sizes`, `width/height` (không nhảy layout), `loading=lazy`, `decoding=async`,
  nền = màu trung bình của lát trong lúc chờ. Dự án không có → template placeholder như cũ.
- Hero cover giữ nguyên (chuyển trang "ảnh nở" vẫn liền mạch), case study bắt đầu ngay sau.
- Lát chồng nhau 1px (`margin-top: -1px`) để không lộ khe sub-pixel.
- Reveal: ảnh trong lát nổi lên + hiện dần khi lát vào 92% viewport (chờ ảnh tải xong, tối
  đa 2.5s). Bản Pixel: tạo canvas lúc reveal, `destroy()` khi xong (không giữ 60 canvas).
- Logo chuyển trắng khi header nằm trên lát tối (`header.on-dark`, dựa vào màu nền lát).
- `CONFIG` + panel G › "Project · case study": bật/tắt case study (về template cũ), kiểu
  reveal rise/fade/none, khoảng nổi, thời lượng, ease, điểm bắt đầu, max width, logo sáng.
- Cover chuyển sang WebP q85 (`cover-0X.webp`, nhẹ hơn ~40%: 854 → 532 KB cho 6 ảnh, preloader
  trang chủ chờ ít hơn). File JPG gốc vẫn giữ.

**Lưu ý:**
- Lỗi trong Figma: slide "Thanks for scrolling" cuối VIME (`3244:50050`) và mSeller
  (`3244:50039`) đang mang chú thích của Kept ("Kept · Payout wallet concept | UX research ·
  UI design | Onest · Figma | 2026"). Chữ nằm trong ảnh → sửa trong Figma rồi xuất lại band
  cuối + chạy lại script cho dự án đó.
- Frame Figma chỉ có bản 1920; trên điện thoại chữ trong ảnh rất nhỏ (đọc được khi zoom).
  Muốn đọc tốt trên mobile cần thiết kế bản mobile cho từng case study.

## 11. Panel "Let's talk" (13/12)
Tham chiếu: eduardbodak.com/connect (panel trượt từ phải, trang phía sau tối đi, con trỏ
"Close", cuộn riêng, đồng hồ giờ địa phương, FAQ). Nội dung do Claude viết, sửa trong
`TEMPLATE` của `assets/js/connect.js`.
- Nút header "Contact" → "Let's talk" (119×45 như Figma) trên cả 4 trang, cùng link trong
  menu mobile và "say hello" ở footer trang dự án. Link vẫn là `mailto:` (chạy khi không có
  JS); `[data-connect]` mở panel.
- Nội dung: tiêu đề; Work together (Full-time role / Project sprint / UX audit + ảnh mẫu
  link tới case study); Contact (email click-to-copy, kênh LinkedIn/Behance/Dribbble đang
  là `#`, đồng hồ Hà Nội GMT+7); Answers (4 câu FAQ dạng accordion); footer.
- Hành vi: Esc / click vùng tối / nút Close để đóng; URL có `#lets-talk` (Back đóng panel,
  mở link có hash là panel tự bật); trang phía sau dừng cuộn, có `inert`, focus vào panel
  và trả về nút khi đóng. Panel cuộn bằng Lenis riêng (`data-lenis-prevent` để Lenis của
  trang bỏ qua); trang chủ không có Lenis nên chỉ tải `lenis.min.js` khi mở panel lần đầu.
- Trang chủ: khi panel mở, dải ảnh không chạy theo chuột và click vùng tối không bỏ chọn thẻ
  (`home.js` kiểm tra `DP.Connect.isOpen`).
- Copy email: Clipboard API; nếu trình duyệt chặn thì bôi đen sẵn địa chỉ + gợi ý Ctrl/⌘+C.
- `CONFIG` + panel G › "Let's talk": độ rộng (% màn hình; tablet 80%, mobile 100%), độ tối,
  blur, thời lượng/ease mở-đóng, độ trễ + khoảng nổi + stagger của nội dung, smooth scroll,
  nút "Open / close" để xem thử. Bản Pixel dùng chung panel; chuyển trang từ panel vẫn là ô
  vuông Pixel.

## 12. Winni, panel Let's talk theo Figma, EN/VI và các sửa nhỏ (14/12)
- **Caption slide cuối VIME/mSeller** (lỗi Figma: mang chú thích của Kept): đã sửa trong Figma
  (node 3244:50056–59 và 3244:50045–48). Font Averta Regular không có trong môi trường plugin
  Figma nên 8 text này đổi sang **Figtree Regular** (cùng cỡ). Hàng chú thích được xuất lại và
  dán vào band gốc, rồi cắt lát lại VIME (20 lát) và mSeller (16 lát).
- **Winni** (Figma "Case study · 15 ảnh" 3297:62356) thay chỗ Nexa trong `data.js`
  (cover-02, `year: '2023'` là đoán, timeline `—`). 15 ảnh xuất riêng ở 1.5×, cắt chiều cao
  chia hết cho 3; slicer giờ coi chỗ nối giữa 2 band liền nhau là điểm cắt. 32 lát
  (AVIF 774 KB @960 · 1.3 MB @1440 · 3.1 MB @2880). Band PNG chỉ nằm ở scratchpad.
- **Minimap About**: `sliderSize: 0.75` (khung cuộn = 75% phần đang thấy) + `size` (cả
  minimap) trong panel G › About · minimap.
- **Works**: bỏ vạch tím trên chữ "o" (`works.js` → `titleBar: false`, bật lại trong G › Title).
- **Thanh cuộn làm giật khi chuyển trang**: nguyên nhân là `.lenis.lenis-stopped { overflow: clip }`
  — Lenis dừng lúc intro và khi mở Let's talk nên thanh cuộn native biến mất rồi hiện lại,
  trang dịch ngang ~15px. Giờ `core.js` có `SITE.scrollbar` (G › Site): `overlay` (mặc định:
  ẩn thanh native trên máy có chuột, thay bằng thanh mảnh `.sb` hiện khi cuộn, màu
  `mix-blend-mode: difference`), `hidden`, `stable` (thanh native + `scrollbar-gutter: stable`),
  `native` (như cũ). `html[data-sb]` được đặt ngay khi core.js chạy, đọc localStorage `dp:tuner:site`.
- **Case study không còn slide-up** (lộ vệt cắt giữa 2 lát): `project.js` → `reveal: 'none'`;
  'rise'/'fade' vẫn chọn được. Bản Pixel giữ hiệu ứng ô vuông riêng (`pixelReveal`).
- **Panel Let's talk theo Figma "Home" 3300:62943**: panel nổi cách mép 16px (`inset`), rộng
  57vw (820/1440); thứ tự Contact → Work together → FAQ; bỏ đồng hồ (`clock: false`); intro
  không thụt đầu dòng; footer "© 2026 Dylan Tran · Product designer, Hanoi" + Back to top;
  nút Close 96×42. Mũi tên ↗ giữ nguyên (icon trong Figma là lỗi render).
  - Motion chính: 2 tấm màu (#B3A4DA, #CDC1EC) trượt vào trước, panel theo sau (stagger
    `sheetGap` 0.08s, ease `custom-popup`); khi đóng các tấm trượt theo sau panel.
    Phụ: eyebrow → dòng tiêu đề (mask) → từng khối nổi lên (stagger 0.05) → nút Close rơi xuống.
  - Hover (Figma 3300:63212): thanh tím chạy trái → phải phía sau email và mọi link (mail app,
    LinkedIn/Behance/Dribbble, "Sample · …", Back to top), rời đi theo cùng chiều (mép trái
    đuổi theo mép phải), ease `custom-our` 0.6s. Cài bằng `::before` của `.hl` với biến
    `--hl-l`/`--hl-r` (bị ngắt giữa chừng vẫn mượt).
  - Pill đen "Click to copy" đi theo con trỏ khi rê vào chữ email, biến mất khi rời; click →
    "Copied!" (chạm trên mobile: pill hiện tại chỗ chạm). Class dùng chung `.dp-pill`.
  - Panel G › Let's talk chia: Panel / Motion · main / Motion · content / Hover.
- **Pill homepage** (Figma 3300:63213): hiện cạnh con trỏ khi đứng yên 3s (cho tới khi đã rê
  vào một thẻ) hoặc ngay khi người dùng cố cuộn (wheel, phím mũi tên/Space/PageDown); biến mất
  khi chuột di chuyển, khi click hoặc bấm phím. Chữ mặc định "Move your mouse to explore"
  (rõ hơn "Hover around", vẫn chọn được trong G › Home · slider › Hint pill). Không chạy trên
  thiết bị cảm ứng (ở đó dải ảnh vuốt được).
- **EN / VI (thử nghiệm)**: `assets/js/i18n.js` (nạp ngay sau `data.js`). Tiếng Anh vẫn nằm
  trong HTML/`data.js`; `VI` là từ điển câu tiếng Anh → tiếng Việt. `core.js` gọi
  `I18N.translateDOM()` trước khi script trang tách dòng; `data.js` được dịch lúc nạp; chữ
  do JS tạo (Let's talk, con trỏ, pill) dùng `I18N.t()`. Đổi ngôn ngữ = lưu lựa chọn rồi tải lại
  trang qua chuyển trang thường. Nút "EN / VI" ở header + "English / Tiếng Việt" trong menu
  mobile; ẩn bằng G › Language (experiment) › "EN / VI switch". `?lang=vi|en` trên URL cũng đặt
  ngôn ngữ. Ảnh case study vẫn là tiếng Anh. Thêm câu mới vào site thì thêm cả vào `VI`.
- **Chữ bị cắt sau reveal** (đuôi g/y/p, dấu tiếng Việt): mask dòng của SplitText là
  `overflow: clip` cao đúng line-height. Giờ `.line-mask` dùng `clip-path` nới ±.3em, dòng ẩn
  bắt đầu ở `split.from` (tính theo line-height, ≈150%) để lúc đầu không lộ mép; `DP.hideLines()`.
  Chuyển động reveal giữ nguyên (cùng ease/thời lượng, quãng đường dài hơn một chút).
- **Pill** (Click to copy + gợi ý homepage): sát chấm con trỏ hơn (`pillGap` 10, trước 18) và
  chữ nhỏ hơn (`pillSize` 17px, Figma 20); chỉnh trong G › Site, vị trí chung qua `DP.pillAt()`.

## 13. Ba thử nghiệm trong panel G (15/12) — tắt mặc định
- **Chuyển trang "sheets"** (G › Site › Page transition): lấy chuyển động mở Let's talk cho cả
  màn hình — trang tối dần, 0–2 tấm tím rồi một tấm màu nền trượt vào từ phải
  (`custom-popup`, 1.1s, cách 0.08s), xong mới chuyển trang. Trang mới bắt đầu bị phủ
  (`html.pt-in` do script `<head>` đặt khi có `dp:pt`, CSS `body::before`) rồi các tấm trượt
  đi (mặc định tiếp sang trái; chọn được "về phải" như Let's talk đóng). Code: `Sheets` trong
  `core.js`. Bản Pixel giữ ô vuông. Có nút ▶ Preview trong panel (không chuyển trang).
- **Pill căn giữa con trỏ** (G › Site › Pills › Position): `DP.pillAt()` đặt tâm pill vào con
  trỏ; `DP.pillShown(id, on)` + `html.pill-center.pill-shown` ẩn chấm đen khi pill hiện.
- **Cursor dạng pill trên ảnh homepage** (G › Home · slider › Cursor): `Cursor.setShape('pill')`
  — Scale / See detail / Close thành pill ôm chữ, chữ theo cỡ pill (`--pill-fs`, 600), giữ màu
  từng trạng thái. `.cursor` dùng `border-radius: 999px` (vuông vẫn tròn).

## 14. Avatar homepage: pixel art → ảnh thật khi hover (16/12)
- Ảnh từ Figma section 3340:63972: pixel art (frame 3339:63769, ảnh 149×149 ở (2, 23)) và ảnh thật
  (frame 3340:63969, ảnh 180×180 ở (−14, 0)), cả hai là bản tách nền trên nền khung `#D6CAF7`.
  Xuất từ ảnh gốc 1254px → `avatar-pixel.webp` 480px, `avatar-real.webp` 576px (đủ cho u 1.6 × DPR 2).
  Pixel art không nằm trên lưới chuẩn (ô 31–42px, mép khử răng cưa) nên không ép về lưới gốc.
- `avatar.js`, một tiến trình p 0→1 cho cả 3 kiểu (rời chuột giữa chừng là đảo ngược):
  **mosaic** (mặc định) — pixel art tan thành ảnh thật cùng độ thô (32 khối, căn theo lưới pixel
  art) rồi nét dần theo bước ×2; **tiles** — ô vuông lật từ chỗ chuột đi vào (hoặc random / dưới
  lên), rời chuột thì thu về chỗ chuột ra; **slide** — reveal chuẩn của site: ảnh thật trồi lên,
  pixel art bị đẩy lên, ảnh thu từ 1.12 về 1. Mosaic/tiles vẽ trên canvas, khi p = 0 hoặc 1 thì
  canvas ẩn và hiện `<img>` thật. Touch: chạm để đổi.
- Đứng yên trên avatar không bật pill gợi ý homepage (`DP.Avatar.hovered`, `home.js`).
- `home.js`: parallax lúc intro giờ chỉ áp cho `.avatar__head/.avatar__body` (hình placeholder cũ).

## 15. Bỏ dấu "—" và ô vuông logo (16/12)
- Mọi dấu `—` trong chữ trên site (tiêu đề tab, meta description, aria-label, preloader, menu,
  ô trống ở trang dự án, `data.js`, khoá + bản dịch `i18n.js`, "Selected - press") → `-`.
  Ghi chú trong code và nhãn panel G giữ nguyên. En dash trong khoảng (4–8, Nov 2025 – Present) giữ.
- Ô vuông tím trước "Dylān Portfolio" (header + preloader) ẩn bằng CSS, bật lại ở G › Site ›
  Logo square. Ô vuông đó thành favicon (`assets/icons/favicon.svg`, `favicon.ico` 16/32/48) và
  webclip (`apple-touch-icon.png` 180×180), full-bleed màu `#B3A4DA`.

## 16. Avatar pixel art lên trang About, Tiles thành mặc định (16/12)
- Người dùng chọn **Tiles** trong G (Leave speed 1.1, Pixel grid 32) → `avatar.js` `CONFIG.style`
  'tiles' (trước là 'mosaic'), `outRatio` 1.1 (trước 0.8). Các thông số Tiles khác giữ nguyên
  (0.7s, power1.out, ô 3 cell, từ con trỏ, randomness 0.35). Mosaic / Slide vẫn chọn được trong G.
- About dùng cùng markup với Home (`[data-avatar-reveal] > .avatar__inner`), thay ô tím
  `.ab-avatar__fill` (about.js vẫn nhận ô cũ nếu đổi markup lại). Khung About giữ 162×172 như
  Figma 3265:50794 (Figma About chưa có avatar mới): ảnh cùng cỡ Home, căn giữa — pixel art 149
  ở x 7, ảnh thật 180 ở x −9 (CSS, ≥768px). Điện thoại: khung 76×86 cùng tỉ lệ Home nên dùng số của Home.
- Hình học giờ chỉ nằm ở CSS: `avatar.js` đọc lại vị trí 2 ảnh (computed left/top/width/height)
  để canvas khớp đúng `<img>` ở mọi khung.
- Panel: About hiện section "About · avatar", Home "Home · avatar"; cùng id `home-avatar` nên giá
  trị đã lưu dùng chung cho 2 trang.
- `avatar.js` nạp trước `about.js` (bản sao trong minimap bỏ `data-avatar-reveal`, giữ pixel art);
  preloader About chờ ảnh pixel art.

## 17. Case study bản mới từ Figma (16/12)
Người dùng sửa section Projects `3221:59684` rồi yêu cầu cập nhật. Xuất lại cả 4 frame (cùng cách
ở mục 10: band tạm `__tmp_export_` ở x=150000, `download_assets` 1.5×, xoá ngay sau khi tải).
- **VIME** 33670 → 32415: phần đầu frame ngắn đi 1255px (mọi nội dung dời lên), mục
  Usability test có nội dung + số mới (80% → 96%, 3.9 → 4.7, 5.3 → 1.0), slide cuối chú thích
  đúng "VIME · Access management platform". Band `vime_0` + `vime_16200`. 20 lát.
- **mSeller** 25157 → 23390: bỏ phần đầu 1116px và mục "Result" trước slide cuối.
  Band `mseller_0` + `mseller_11400`. 14 lát (trước 16).
- **LocaPay** 22465 → 22587: phần Screen flows dài hơn (identity, prepaid card, spending), thêm
  đoạn kết. Band `locapay_0` (y 0–12600) + `locapay_11300`. 11 lát. Lần đầu band 1 chỉ tới
  11900: đoạn chồng 600px không có hàng nền phẳng → slicer báo `forced cut` (vết cắt giữa hình).
  Xuất lại band 1 dài hơn là hết. **Đoạn chồng giữa 2 band phải chứa một khoảng nền phẳng.**
- **Kept** giữ 23613 và chữ, nhưng ảnh màn hình ở y 16400–20200 và thẻ cuối đã đổi (so từng
  pixel với lần xuất trước). Band như cũ, 15 lát.
- Alt text (`tools/case-studies.json`) dời theo vị trí mới và viết lại cho phần đổi nội dung;
  thêm câu cho 8 lát trước đó chỉ có "… case study, continued" (giờ lát nào cũng có alt riêng).
- Bản cũ (ảnh lát + manifest + JSON) chép tạm ở scratchpad phiên chat (`backup-1612`, có thể bị dọn),
  không nằm trong dự án. Bản đang chạy trên Netlify (deploy 16/12 trước lần này) vẫn là bản cũ.
- Figma còn vài node lẻ trong section (Thank you panel 3312:63321, Ellipse 3316:63350,
  Group 3312:63219, image 3295:62309, Frame 3221:57303) nằm
  ngoài 4 frame nên không vào site. Winni (3297:62356) nằm ở section khác, không xuất lại lần này.

## 18. Other projects: 9 dự án thật (17/12)
Nguồn: Figma section `3370:117874` (9 frame 808×632, mỗi frame có link ghi phía trên).
- Thay toàn bộ list placeholder cũ (mSeller, Mac's Heating, NINA, AnVui…) bằng: KAS 26,
  Food from the Heart, Hicomply, PervasID, EXA Infrastructure, Mass&Matter, SubOptic, Passion Ball,
  Agilitee (thứ tự theo lưới Figma). Tên lấy từ `<title>` của từng site.
- Service/Domain do Claude điền theo lời người dùng: "đa phần là tôi design hoặc build trên
  Webflow", riêng Mass&Matter là ecommerce, chỉ có bản design, không có link live
  (frame ghi "ko có link"). Mặc định `Design UX/UI, Webflow Development, <lĩnh vực>`;
  Contribution để `Freelance`. Người dùng có thể sửa từng dòng trong `data.js`.
- Ảnh: `download_assets` 1.5× → `assets/img/other/other-<id>.webp` 1212×948 q80, tổng ~570 KB
  (tải sẵn vì preview nằm trong layer ẩn). Khung preview giữ 448:337 (Figma Works), ảnh 808:632
  nên bị cắt ~2% trên/dưới. Ảnh `.jpg` cũ vẫn để trong thư mục, không còn dùng.
- `works.js`: link `http(s)` mở tab mới (`target="_blank" rel="noopener"`, core.js bỏ qua nên
  không chạy chuyển trang). Cột Service/Domain tách theo dấu phẩy, mỗi mục một
  `<span class="nw">` không xuống dòng, nên chỉ ngắt giữa các mục (trước đó ngắt "Non-/profit").
- CSS: `.orow .c4 .mask` thêm `padding-left: 18uw`. Dòng chỉ có một hàng chữ thì ô co vừa chữ,
  nên khi hover chữ dịch -18 bị mask cắt mất chữ đầu (gặp ở Mass&Matter). Mobile đặt lại 0.
- Bản dịch VI cho 9 chuỗi Service/Domain mới trong `i18n.js` (giữ 2 chuỗi cũ).
- **24/12: thêm SubOptic 26-27** (bản làm mới của SubOptic, link `sub-26-27-website-refresh.webflow.io`), đặt ngay
  trên SubOptic cũ. Ảnh `other-suboptic-2627.webp` không có trong Figma: chụp hero 1440×810 @2x rồi ghép phối cảnh vào
  màn hình của `other-exa.webp`. Lúc chụp đã bỏ class `nav-preview` và các nhãn "Work in progress" của site.

## 19. Tên miền, email, Git, GitHub Pages (16–17/12)
- **Tên miền** `dylantran.me`: DNS ở Cloudflare, gắn vào project Netlify `dylan-tran-portfolio`
  (www chuyển về tên miền gốc). Đã chạy https ngày 17/12.
- **Email** trên site đổi từ gmail sang `hello@dylantran.me` (một phiên chat phụ làm 16/12): mọi trang
  HTML + panel Let's talk (`connect.js`). Thư gửi tới được Cloudflare Email Routing chuyển tiếp về
  hộp thư riêng (MX `route*.mx.cloudflare.net`); không ghi địa chỉ đích vào repo.
- **Git** (17/12): `git init`, commit đầu `f2900f4`, đẩy lên
  https://github.com/tranduchoanglan2-dotcom/ui-ux_portfolio (public, người dùng tự tạo repo).
  Máy đăng nhập `gh` bằng 2 tài khoản; tài khoản active là tài khoản khác, nên thư mục này đặt
  `credential.helper` local lấy token của `tranduchoanglan2-dotcom` (`gh auth token -u …`) — không
  đổi tài khoản active của máy. `user.name` "Dylan Tran", `user.email` noreply GitHub.
  `.gitignore`: `dist/`, `__pycache__/`, `.claude/settings.local.json`, rác hệ điều hành.
  `.gitattributes`: `* text=auto eol=lf` (máy có `core.autocrlf=true`; dự án dùng LF). Vài file trên
  máy vẫn CRLF, repo lưu LF, nên md5 file trên mạng khác file trên máy dù nội dung như nhau.
- **GitHub Pages** (17/12, người dùng muốn host luôn trên GitHub): `.github/workflows/pages.yml`
  (job `build`: checkout → `python3 tools/make_dist.py` → upload-pages-artifact; job `deploy`:
  deploy-pages). Ban đầu là một job; 3/5 lần push đầu deploy-pages báo `No artifacts named
  "github-pages" were found` dù upload thành công (GitHub chưa thấy artifact ngay sau upload),
  nên 17/12 tách thành 2 job theo mẫu chính thức. Site không đổi khi deploy lỗi: xem tab Actions
  hoặc API `…/actions/runs` (repo public, đọc không cần đăng nhập). Pages bật kiểu
  `workflow` và custom domain `dylantran.me` đều đặt qua API (deploy bằng Actions không cần file
  CNAME). Site không dùng tính năng riêng của Netlify (không `_headers`/`_redirects`), link nội bộ đều
  tương đối nên chạy được cả dưới `…github.io/ui-ux_portfolio/`; đã thử trong Chrome trước khi gắn
  tên miền: không lỗi console, ảnh đủ, case study bản 16/12.
  DNS cũ (Netlify): CNAME `@` và `www` → `dylan-tran-portfolio.netlify.app` (Cloudflare flatten `@`
  thành IP Netlify 52.74.6.109, 13.215.239.219). Cách chuyển: sửa nội dung cả hai CNAME thành
  `tranduchoanglan2-dotcom.github.io`, DNS only (để GitHub cấp chứng chỉ); không cần xoá bản ghi nào.
  Giữ nguyên MX ×3 và TXT (SPF, DKIM `cf2024-1._domainkey`, DMARC) — đó là Email Routing.
  Người dùng sửa DNS 17/12, DNS trỏ về GitHub ngay. Chứng chỉ https **không tự cấp** (vì tên miền
  được gắn trước khi DNS đổi): gỡ custom domain rồi gắn lại (API `PUT …/pages` `cname=null` →
  `cname=dylantran.me`) thì vài giây sau có chứng chỉ cho cả `dylantran.me` lẫn `www`. Sau đó bật
  `https_enforced`. Đã thử https://dylantran.me trong Chrome: Works, About (avatar Tiles), `/about`
  không đuôi đều chạy, không lỗi console. Cuối cùng gỡ `dylantran.me` khỏi project Netlify (trang
  Domain management, gỡ tên miền chính thì `www` đi theo); Netlify chỉ còn
  `dylan-tran-portfolio.netlify.app`, vẫn chạy bản kéo thả cũ làm dự phòng.

## 20. Pages CMS + dự án khoá bằng password (18/12)
- **Pages CMS** (app.pagescms.org, người dùng tự dựng 18/12, commit `341dc9e`…`19aefe3`): nội dung
  nằm ở `projects.json`, `other.json`, `profile.json`, `resume.json`, form ở `.pages.yml`. Mỗi lần
  lưu trên CMS là một commit lên `main` → workflow deploy. `tools/make_dist.py` đọc các file JSON,
  kiểm tra (id, màu, ảnh, link) rồi sinh `dist/assets/js/data.js`; `assets/js/data.js` trong repo chỉ
  dùng khi mở thẳng file trên máy nên có thể khác site thật. Build cũng sinh URL gọn `/works/<id>`.
  Máy này từng có bản sao chưa commit của các file đó (cũ hơn GitHub); 18/12 đã kéo `main` về,
  bản sao cũ để ở scratchpad của phiên.
- **Yêu cầu**: vẫn hiện dự án trên Home / Works nhưng bấm vào thì báo "unavailable" hoặc phải nhập
  password. Người dùng chọn **khoá nhẹ**: repo public nên ảnh case study vẫn có URL công khai và
  password đọc được trong `projects.json`; chỉ chặn người xem site. Phương án mã hoá ảnh (password ở
  GitHub Secrets, ảnh gốc phải rời repo public hoặc chuyển repo private) đã đưa ra, không chọn.
- **CMS**: mỗi dự án có `access` (select: `public` mặc định, `unavailable`, `password`) và `password`.
  `make_dist.py` › `lock()`: bỏ password khỏi dist, thay bằng `lock` = sha256(`<id>:<password>`,
  trim + NFC); `password` mà để trống thì dự án thành unavailable (in cảnh báo, không làm hỏng build).
- **`assets/js/lock.js`** (`DP.Lock`, nạp sau `connect.js` ở index/works/project/about):
  - Home (`openProject`) và Works (click card) gọi `Lock.guard(p, go)`: dự án khoá → hộp thoại;
    đúng password → `go()` là transition cũ (ảnh nở). Card của 2 trang này có `data-lock-own`.
  - Link khác tới dự án khoá (Next project, Sample trong Let's talk) bị chặn ở click capture.
  - Mở link trực tiếp: `project.js` không dựng lát case study (không tải ảnh nào), hộp thoại hiện
    trên hero lúc intro (nút "Back to works", không đóng bằng Esc/nền); đúng password → dựng case study.
  - Đã mở khoá: localStorage `dp:unlock` = { id: lock }; đổi password trên CMS thì phải nhập lại.
  - "Let’s talk" trong hộp thoại mở panel Let's talk **chồng lên** (z 700 > 650), đóng là quay lại hộp.
  - Icon ổ khoá sau tên dự án trên card (`html.lock-badge`, chỉ khi còn khoá); panel G ›
    "Locked projects": bật/tắt icon, tint, motion, ▶ Preview (password `demo` / unavailable).
- Test 18/12 (build thử mSeller = password `demo`, VIME = unavailable, không lưu vào JSON):
  Home + Works + Next project + Sample trong Let's talk, sai/đúng password, link trực tiếp, bản Pixel,
  VI, mobile 375; không lỗi console. Thêm cấu hình `dist` (cổng 8766) vào `.claude/launch.json` để xem
  bản build. Lúc giao chưa khoá dự án nào: người dùng tự chọn trong CMS.

## 21. Mobile: tiêu đề Works, Other projects dạng thumbnail (19/12)
- "Works" rớt dòng thành "Wo / rks" ở 380px (DevTools có thanh cuộn): span quanh chữ "o" là chỗ được
  ngắt dòng, và `29vw` to hơn bề ngang còn lại. Sửa: `.w-title { white-space: nowrap }`; mobile cỡ chữ
  `min(140px, 100cqw / 3.12)` với `.w-hero` là container ("Works" rộng 3.03em, "Dự án" 2.74em).
  Đã đẩy live (commit `8ab4800`).
- Người dùng không thích Other projects trên mobile (dòng chữ dày, không có ảnh). Option mới
  `works.js` › `mobileLayout: 'thumbs'` (G › Works · other projects › Mobile layout): mỗi dòng có ảnh
  preview 4:3 bên trái (`clamp(104px, 34vw, 168px)`), tên, vai trò (chữ in hoa nhỏ), dịch vụ, `↗` nếu
  có link. `'list'` = layout cũ. Ảnh thumbnail `loading=lazy` và `display: none` từ 768px, nên desktop
  không tải thêm gì. Hàng lưới `auto auto 1fr` + `align-items: start` để dòng chữ ngắn không bị giãn.

## 22. Dashboard /stats: tốc độ + truy cập (22/12)
- **Yêu cầu**: một trang theo dõi "performance" của dylantran.me, càng chi tiết càng tốt. Người dùng chọn:
  link ẩn `/stats` (tốc độ ai có link cũng xem được, số truy cập chỉ hiện trên máy có khoá),
  GoatCounter cho phần truy cập, cho cài tạm Lighthouse để đo.
- **Vì sao chọn vậy** (tra tài liệu chính thức 22/12):
  - PageSpeed Insights API không có key thì báo hết lượt (429); CrUX cần key và chỉ có dữ liệu cho site đủ
    đông. Lighthouse 13.9.1 trên GitHub Actions không cần tài khoản và miễn phí với repo public.
  - GoatCounter: miễn phí cho site cá nhân, không cookie, có đếm cú bấm, API đọc được từ trình duyệt
    (CORS `*`) nên số truy cập không phải nằm trong repo public. Umami gói miễn phí không có API,
    Plausible không có gói miễn phí, Cloudflare Web Analytics chưa có đếm cú bấm, GA4 dùng cookie.
- **Tốc độ**: `measure.yml` chia 4 máy, mỗi trang × điện thoại/máy tính đo 3 lần, lấy lần ở giữa; job `save`
  cộng vào `speed.json` ở nhánh `metrics` (tối đa 500 lần). Push bằng GITHUB_TOKEN không kích hoạt deploy.
  Dự án khoá hoặc ẩn không được đo. Repo public 60 ngày không hoạt động thì GitHub tắt lịch hằng ngày;
  dashboard báo khi số đo cũ hơn 3 ngày.
- **"Trang hiện ra"** là chỉ số tự thêm: từ lúc mở tới khi preloader biến mất, trên mạng và CPU chậm như
  Lighthouse giả lập. Lý do: Lighthouse lấy số đếm của preloader làm LCP nên chấm 94 đến 100 điểm, trong
  khi khách vào lần đầu bằng điện thoại mạng chậm chờ 6,4 đến 11,1 giây (preloader chờ ảnh, tối đa 6 giây).
  `html.is-ready` không dùng được: ở Home nó bật *trước* khi preloader chạy.
- **Truy cập** (`stats.js`, tự viết, không tải script ngoài): `visit` mỗi tab một lần (GoatCounter chỉ đếm khách
  theo trang, nên sự kiện này đại diện cho khách; quốc gia, nguồn, thiết bị lọc theo nó), `cv en|vi`,
  `lets-talk`, `email copy|app`, `lang en|vi`, `unlock <id>`, `link <host>`, và `vitals <trang> lcp-… inp-… cls-…`
  (tốc độ của khách thật, xếp mức theo ngưỡng Google). Không đếm: robot, Lighthouse, localhost,
  máy có `dp:nostats`. Link gửi đi kèm `?ref=ten` thì thấy ở "Khách đến từ đâu".
- API GoatCounter tách danh sách theo cả dấu cách: lọc bằng `path_id`, đừng dùng tên. Tối đa 4 lượt gọi/giây.
- **Số đo đầu tiên** (22/12, bản `c6237ca`, 8 trang × 2 thiết bị × 3 lần). Chưa sửa gì, đây là việc có thể làm tiếp:
  - "Trang hiện ra" trên điện thoại: Home 11,1s, Works 10,2s, Winni 8,4s, các trang còn lại 6,4 đến 6,8s; máy tính 3,6 đến 3,7s.
  - `assets/img/Frame 2147260608.png` (cover Mass&Matter) nặng 723 KB, chuyển WebP bớt được khoảng 710 KB.
  - `/works/<id>` bị GitHub Pages chuyển sang `/works/<id>/`, mất thêm một vòng đi về (khoảng 0,4s trên mạng chậm).
  - Trang dự án chưa có `<meta name="description">`; Works có chữ thiếu tương phản; About có `aria-label` do
    SplitText gắn vào p/dt/dd và `span.ab-rule` nằm trong `<dl>`.
- **Site không chậm đi**: bản cũ và mới đo xen kẽ 6 lượt trên server HTTP/2 + gzip (như GitHub Pages) đều 100 điểm,
  LCP 1.244 và 1.237 ms; `stats.js` chạy khoảng 10 ms trên CPU chậm 4 lần. Đừng so bằng `python -m http.server`: nó là
  HTTP/1.1 nên thêm một file nhỏ cũng tụt 3 điểm, số đó không đúng với site thật.
- **Đã thử** bằng Chrome ẩn, mọi yêu cầu tới GoatCounter bị chặn lại ở máy: bản gốc + Pixel gửi đúng sự kiện,
  không lỗi console; ảnh chụp site cũ và mới như nhau; dashboard 1440 và 375. Playwright giả tên trình
  duyệt bằng `user_agent=` thì lúc rời trang tên thật "HeadlessChrome" lộ ra và `vitals` không gửi:
  dùng `--user-agent=` khi mở trình duyệt.

## 23. Console hành vi: cuối trang About + /stats (22/12)
- **Yêu cầu**: muốn có phần analytic như "Demo console" ở https://uxcamp.vn/applied-ux-analytic/index.html.
  Console đó chỉ ghi hành vi của chính người đang xem vào localStorage, chủ trang không thấy khách khác. Người dùng chọn
  **cả hai**: console công khai trên site, và bản gộp mọi khách trong `/stats`.
- **Bộ ghi** nằm trong `stats.js` (`DP.Behavior`), chạy trên 4 trang, mỗi giây một nhịp:
  - "Đang xem phần nào" = phần nằm giữa màn hình (trang mẫu tính mọi phần hiện từ 20%, nên cộng giờ hai lần).
  - Chỉ cộng giờ khi tab đang mở, preloader đã xong và khách thao tác trong 20 giây gần nhất (trang mẫu là 5 giây, quá
    ngắn khi đọc case study). Let's talk đang mở thì giờ tính cho Let's talk.
  - Case study đo theo lát ảnh (lát chưa tải thì chưa có chiều cao), chỉ khi dự án không bị khoá.
  - `dp:seen` = mọi lần vào trên trình duyệt đó, `dp:session` = tab này (60 sự kiện gần nhất). Hai thứ này không gửi đi đâu.
- **Gửi về GoatCounter** (mỗi tab một lần cho mỗi tên): `step project|read|cv|talk|email`, `read <id> 25|50|75|100`,
  `time <phần> 3|15|60`, `rage <trang>`. GoatCounter chỉ đếm được lượt, không nhận con số, nên thời gian phải chia mức.
  Các lượt gửi cách nhau 0,3 giây vì GoatCounter giới hạn 4 lượt/giây; rời trang thì gửi nốt.
- **Console trên About** (`console.js`, `console.css`): 5 ô như trang mẫu (overall, this session, time per section, event
  stream, funnel), viền và nền theo hộp minimap. Tên chỉ số giữ tiếng Anh ở cả hai ngôn ngữ vì đọc như tên sự kiện;
  tiêu đề, đoạn dẫn và nút "Clear my data" có bản VI. Chỉ vẽ khi console ở trong màn hình. Font mono của máy, không tải thêm.
  G › About · console: bật/tắt, màu sáng/tối, số giây thì tính là idle. Tắt = trang About như cũ.
  Minimap vẫn chỉ tính cột nội dung (`limit()` trong `about.js` trừ chiều cao console).
- **`/stats` › Hành vi khách**: phễu, đọc case study tới đâu, khách dừng ở đâu, sự kiện mới nhất. GoatCounter gộp theo giờ
  nên không xem được từng khách; giờ theo múi giờ đặt trong tài khoản GoatCounter.
- **Chưa thử với API GoatCounter thật** (cần khoá của người dùng), mới thử bằng dữ liệu giả lập.
- **Đã thử** (Chrome ẩn, chặn mọi lượt gửi): bản gốc, Pixel, 820 và 375, EN/VI, màu tối, tắt console, `stats.js` bị chặn,
  dự án khoá (chỉ tính sau khi đúng password), idle rồi quay lại, 5 cú bấm nhanh, xoá dữ liệu. Không lỗi console.
- **Tốc độ không đổi** (Lighthouse điện thoại, đo xen kẽ với bản live, HTTP/2 + gzip): About 4 lượt, điểm giữa đều 100, LCP 2.029 và
  2.038 ms; Home 3 lượt, điểm giữa đều 100, LCP 1.253 và 1.252 ms. `stats.js` nặng 5,5 KB (trước là 2,4 KB), `console.js` + `console.css` 6 KB, chỉ ở About.
- Lỗi đã gặp: cột biểu đồ cao lên sau khi vẽ làm trang dài thêm 139px lúc đang cuộn → chừa sẵn chỗ cho cột cao nhất.
  Ký tự `√` vỡ hình trong Cascadia Mono → dùng `[x]`.

## 24. Dự án Parakeet (23/12)
- **Nguồn**: 24 ảnh WebP lưu từ Behance (226701451), rộng 1920, có 7 ảnh rộng 1932 (cắt giữa còn 1920). Thư mục tên
  "Paraket" nhưng trong thiết kế ghi "Parakeet" → dùng tên trong thiết kế, id `parakeet`.
- **Lát ảnh**: ghép 24 ảnh thành một PNG 1920 × 89180 rồi chạy `slice_case_study.py` với `scale: 1`,
  `widths: [960, 1440, 1920]` (nguồn không có bản nét hơn 1920). Ra 52 lát, 17 MB cả AVIF và WebP.
  `project.js` đọc `study.widths` nếu có, không thì dùng danh sách chung.
- **Cover** `cover-07.webp`: cắt từ phần "Communicate with the virtual assistant" (không chữ, vì tên dự án đè lên ở hero).
- **Thông tin**: lấy từ case study: 10 tuần, 3 người (Yến Nhi, Linh Huyền, Hoàng Lân), 15 flow, 150+ màn hình.
  Năm `2024` và vai trò `UI/UX Designer`: người dùng đã xác nhận (23/12).
- Works có 7 dự án nên Mass&Matter nằm một mình ở hàng cuối trên desktop.

## Kiểm tra đã dùng trong chat
Script Playwright (Node) chạy trên server tĩnh cổng 8765: viewport 1440×982, chờ preloader,
rê chuột tới item, chụp màn hình, so cạnh nhau với ảnh chụp Figma (`get_screenshot`), đọc
console lỗi. Các script nằm ở máy cloud cũ và không còn; nếu cần, dựng lại theo mô tả này.
Ở bản Pixel cần chụp nhiều khung hình liên tiếp (vd mỗi 250ms) để thấy trạng thái giữa.

## Trạng thái hiện tại (14/12)
- Bản gốc + bản Pixel đều chạy, không lỗi console (desktop, mobile 375×812).
- Giá trị đã chỉnh trong panel chỉ nằm trong trình duyệt của người dùng (localStorage);
  giá trị trong code là mặc định cho mọi người.
- Đã có: 5 case study thật (VIME, mSeller, LocaPay, Kept, Winni), panel Let's talk theo
  Figma (mục 11–12), trang About (mục 9), EN/VI thử nghiệm (mục 12).
- Placeholder: Ledger / Galerie (tên, nội dung), năm/timeline của Winni, link My CV, link
  kênh mạng xã hội. Nút header trong frame Figma 3300:62943 ghi "Contact" — site vẫn "Let's talk".
- Khung Browser trong app chạy rất chậm khi cửa sổ không ở trước (rAF bị bóp) → test motion
  bằng Chrome.
- Chưa trả lời: tải thêm Manrope 700 (3 file woff2) để chữ lớn trang About khớp Figma.
