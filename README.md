# Dylan Portfolio — Homepage

> Site: https://dylantran.me. README này viết từ bản homepage đầu tiên, một số chỗ đã cũ.
> Tài liệu đang cập nhật: [`CLAUDE.md`](CLAUDE.md) (tổng quan, cách chạy, quy ước) và
> [`docs/HANDOFF.md`](docs/HANDOFF.md) (lịch sử, lý do các quyết định).

Homepage build theo Figma *“Home – for claude”* (frame **Home** + **Home – Work focus**), với slider và motion mô phỏng section *“Create spaces that put people…”* trên [noho.ink](https://noho.ink/).

## Chạy thử
- Mở `index.html` trực tiếp bằng trình duyệt là chạy được (không cần build, mọi thư viện đã nằm sẵn trong `assets/vendor`).
- Khuyên dùng server tĩnh (VS Code **Live Server**, hoặc `npx serve .`) để font được preload.
- Preloader chỉ hiện ở lần đầu mở trong một tab (sessionStorage). Muốn xem lại: mở tab mới.

## Cấu trúc
```
index.html            Homepage
pixel.html            Mở phiên bản Pixel (thử nghiệm)
works.html            Trang Works: grid case study + list "Other projects"
project.html          Trang chi tiết dự án (placeholder) — ?p=<id>
assets/css/style.css  Toàn bộ style + token từ Figma
assets/js/data.js     Danh sách dự án (sửa ở đây)
assets/js/core.js     Ease, cursor, Lenis, split line, preloader, page transition
assets/js/home.js     Slider (mouse-follow, hover scale, focus, “See detail”)
assets/js/project.js  Trang chi tiết
assets/js/works.js    Trang Works (card grid, list kiểu madeinevolve)
assets/js/tuner.js    Panel chỉnh thông số (bấm G)
assets/js/pixel.js    Phiên bản Pixel: hiệu ứng pixel cho ảnh + chuyển trang
assets/img/           Ảnh placeholder project-01…07.jpg (tỉ lệ 331:243, ~1400×1028)
assets/img/other/     Ảnh preview cho "Other projects" (tỉ lệ 448:337, ~896×674)
assets/vendor/        GSAP 3.15 (+CustomEase, ScrollTrigger, SplitText), Lenis 1.3, lil-gui 0.21 (chỉ tải khi bấm G)
assets/fonts/         Manrope 600/800 (latin, latin-ext, vietnamese)
```

## Noho làm slider thế nào (đọc từ bundle JS của họ)
| Hành vi | noho.ink | Bản build này |
|---|---|---|
| Rê chuột | `list.x = (mouseX / width) × (width − listWidth)`, tween **3s `power3.out`** | Giữ nguyên, tính trên toàn viewport (theo note Figma) |
| Hover ảnh | scale **1.3** từ đáy, ảnh bên cạnh dạt ra ±w×(s−1)/2, ảnh ở mép thì phóng vào trong, **0.6s** | Giữ nguyên |
| Cursor | chấm tròn theo chuột `quickTo` 0.4s `power2.out`; trên gallery phình thành vòng trắng **“Scale”** (8.85vw), click → vòng tối | “Scale” → click → **“See detail”** (tối), ra ngoài → **“Close”** |
| Click | khoá slider, ảnh phóng to | ảnh phóng **×1.95** (645×473 như Figma), trượt vào giữa, hiện caption |
| Image reveal | ảnh trượt từ `y:100%` trong mask, 1s, stagger .12, ease `custom-our` (0.17,0.17,0,1) | Giữ nguyên |
| Text reveal | từng dòng trượt từ `y:108%`, 1s, stagger .12 | Giữ nguyên (SplitText, tự tách dòng lại khi resize) |
| Page transition | fade trang rồi chuyển | Fade cho link thường; riêng “See detail” thì ảnh nở ra full màn hình rồi mở trang dự án liền mạch |
| Scroll | Lenis | Lenis (trang dự án) |

## Tương tác trên homepage
1. Rê chuột khắp màn hình → dải ảnh trôi chậm theo (độ trễ 3s như noho).
2. Hover ảnh → ảnh to 1.3×, cursor thành vòng trắng “Scale”.
3. Click → ảnh to ra, trượt vào giữa, hiện tên dự án + meta (frame *Work focus*).
4. Hover ảnh đang mở → cursor “See detail”; click → chuyển sang trang dự án.
5. Click ảnh khác → đổi ảnh đang mở; click chỗ trống hoặc `Esc` → đóng.
6. Bàn phím: Tab tới ảnh, Enter mở, Enter lần nữa vào chi tiết, Esc đóng.
7. Mobile/touch: dải ảnh vuốt ngang tự nhiên, chạm ảnh → vào trang chi tiết.
8. Tôn trọng `prefers-reduced-motion`.

## Thay nội dung thật
- **Dự án**: sửa `assets/js/data.js` (title, tags, year, image, color, lead…). Thứ tự trong mảng = thứ tự trên slider; lúc vừa load, dải ảnh căn giữa như frame Figma.
- **Ảnh**: thay `assets/img/project-0X.jpg`, nên giữ tỉ lệ 331:243, rộng ≥1300px để lúc phóng ×1.95 vẫn nét.
- **Avatar**: trong `index.html`, thay 2 khối placeholder bằng `<img class="avatar__img" src="assets/img/avatar.jpg" alt="Dylan">`.
- **Menu**: `#cv` (My CV) vẫn là placeholder; email liên hệ là `hello@dylantran.me` (HTML các trang + `assets/js/connect.js`).

## Tinh chỉnh motion
Trong `assets/js/home.js` → `CONFIG`:
```js
followDuration: 3,        // độ "lười" khi dải ảnh đuổi theo chuột
hoverScale: 1.3,
focusScale: 645 / 331,    // kích thước ảnh khi mở
centerOnFocus: true,      // false = mở tại chỗ như noho (không trượt vào giữa)
```
Các ease nằm đầu `assets/js/core.js` (`custom-our`, `custom-popup`, `preloader`, `hero2` — lấy y nguyên từ noho).

## Trang Works

**Case studies (grid)** — lấy từ `PROJECTS` có `featured: true` trong `data.js`. Hover: ảnh zoom nhẹ, gradient + vạch lilac + tên + meta trượt lên, nút mũi tên mở ra (đúng frame hover trong Figma). Click: ảnh nở full màn hình rồi mở trang dự án (giống “See detail” ở homepage). Trên mobile/touch, caption luôn hiện.

**Other projects (list)** — lấy từ `OTHER_PROJECTS` trong `data.js`. Cơ chế đọc từ code thật của madeinevolve.com (Next.js + GSAP + Lenis, giao diện export từ Webflow):
| Hành vi | madeinevolve | Bản build này |
|---|---|---|
| Highlight hàng | 1 khối “magnetic” duy nhất trượt tới hàng đang hover, 0.45s `expo.out` | Giữ nguyên, khối màu `#EDE9E2` như Figma; chữ hàng đó đậm lên, tên nhích phải, service nhích trái |
| Ảnh preview | mỗi ảnh mới mở từ tâm (`clip-path: inset(50%) → inset(0)`) đè lên ảnh trước, rời list thì tất cả khép lại | Vẫn xếp chồng ảnh mới lên ảnh cũ, nhưng ảnh **trượt từ dưới lên trong mask** (1s, `custom-our`) giống image reveal ở homepage và grid; rời list thì ảnh trượt xuống lại |
| Ảnh theo chuột | trôi nhẹ ±16px/±12px, 0.7s | Giữ nguyên |
| Chữ xuất hiện | từng ký tự hiện ngẫu nhiên | Đổi sang kiểu noho: từng dòng trượt lên trong mask (theo note Figma “giống noho”) |

Mỗi hàng có `url` thì click được; để trống thì chỉ hover.

## Panel chỉnh thông số (bấm G)
Có ở **homepage** (slider) và **Works** (Other projects). Ẩn mặc định, bấm **G** để bật/tắt.
- Giá trị chỉnh được **lưu trong trình duyệt của bạn** và tự áp dụng mỗi lần mở trang. Người khác vào site vẫn thấy giá trị mặc định trong code.
- **Copy values (JSON)** → dán vào object `CONFIG` trong `assets/js/home.js` hoặc `assets/js/works.js` để giá trị đó thành mặc định cho mọi người.
- **Reset to defaults** → xoá giá trị đã lưu, quay về mặc định trong code.
- Ô *Show edge zones* / *Show follow range* chỉ để xem vùng tác động khi chỉnh, không được lưu.
- Muốn bỏ hẳn panel khi deploy: xoá dòng `<script src="assets/js/tuner.js">` trong `index.html` và `works.html`.

**Homepage — slider**
- `edgeZone` (mặc định 0.15): khi chuột cách mép màn hình trong khoảng 15% chiều rộng, dải ảnh đã chạy hết tới project đầu/cuối, không cần rê sát mép nữa. Đặt 0 là về y như noho.
- `sidePadding` (mặc định 32): khoảng trống trước project đầu và sau project cuối khi dải ảnh chạy hết.
- Ngoài ra chỉnh được độ trễ khi đuổi theo chuột, độ phóng lúc hover, độ phóng lúc click…

**Works — Other projects**
- **Kiểu chuyển ảnh** (`revealStyle`, mặc định **Mask**):
  - **Mask**: ảnh đứng yên, một mép mask quét qua để lộ ảnh mới (đè lên ảnh cũ). Chọn được hướng quét (`maskDirection`: lên/xuống/trái/phải) và độ nhích của ảnh trong lúc lộ ra (`maskShift`, 0 = đứng yên hẳn).
  - **Slide**: kiểu trước đó, cả ảnh trượt từ dưới lên trong khung.
- Ảnh hiện ra: thời gian (mặc định giảm từ 1s xuống **0.7s**), ease, độ zoom; vị trí bắt đầu (chỉ cho Slide).
- Ảnh ẩn đi, tốc độ trượt của khối highlight, độ mờ của các hàng còn lại, độ trôi theo chuột.
- **Thử nghiệm: khung ảnh chạy lên xuống theo chuột** (`followMouse`, mặc định bật). Khung ảnh căn giữa theo con trỏ nhưng chỉ chạy trong phạm vi từ hàng đầu tới hàng cuối. **Muốn bỏ thử nghiệm**: bỏ tick *Follow up / down* trong panel (chỉ trên máy bạn), hoặc đổi `followMouse: false` trong `CONFIG` của `works.js` (cho mọi người). Khi đó khung ảnh về lại vị trí cố định như Figma.

## Phiên bản Pixel (thử nghiệm)
Một phiên bản chạy song song, **bản gốc không thay đổi gì**.
- **Mở:** double-click `pixel.html`, hoặc thêm `?fx=pixel` vào URL (ví dụ `index.html?fx=pixel`), hoặc bấm G › *Version* › *Pixel*.
- **Quay về bản gốc:** `index.html?fx=original`, hoặc G › *Version* › *Original*.
- Phiên bản được nhớ trong tab đang mở, nên chuyển trang vẫn giữ nguyên bản Pixel.

**Những gì đổi sang pixel**
| Chỗ | Bản gốc | Bản Pixel |
|---|---|---|
| Preloader | tấm đen trượt lên | tấm đen vỡ thành ô vuông |
| Chuyển trang (link thường) | mờ dần | ô vuông phủ kín màn hình → trang mới hiện ra khi ô vuông tan đi |
| Ảnh slider homepage, card Works, ảnh trong trang dự án | trượt lên trong mask | hiện ra bằng pixel |
| Ảnh hover ở Other projects | Mask | Pixel (vẫn chọn lại được Mask/Slide trong panel) |
| Chữ, hover, click ảnh slider, “See detail” | — | giữ nguyên như bản gốc |

**Hai kiểu pixel cho ảnh** (G › *Pixel effect* › *Style*)
- **Mosaic:** ảnh hiện ra thành các khối lớn theo thứ tự ngẫu nhiên, sau đó nét dần qua vài bậc (khối → ½ → ¼ … → ảnh nét).
- **Squares:** các ô vuông màu phủ lên, ảnh được thay bên dưới, rồi ô vuông tan đi (kiểu Osmo/Webflow). Mặc định màu lilac.

Chỉnh được: số khối theo chiều ngang, thứ tự (ngẫu nhiên, dưới lên, trên xuống, trái sang phải, từ tâm, chéo), độ ngẫu nhiên, số bậc làm nét, thời gian, stagger, ease; với chuyển trang: số ô, màu, thời gian. Có nút **▶ Replay reveals** và **▶ Test transition** để xem lại ngay. Cài đặt của bản Pixel lưu riêng, không ảnh hưởng bản gốc.

Kỹ thuật: mỗi ảnh có một `<canvas>` vẽ đè lên `<img>`, điều khiển bằng một giá trị tiến trình 0→1 (GSAP), nên chạy xuôi/ngược và đổi thông số trực tiếp được. Khi hiện xong, canvas được ẩn để hiển thị lại ảnh gốc sắc nét (hover zoom vẫn chạy bình thường).
