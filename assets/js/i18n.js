/* ==========================================================================
   i18n.js - English / Vietnamese (EXPERIMENT · panel G › Language)
   • Loaded right after data.js on every page. English stays in the HTML and
     in data.js; VI below maps each English string to its Vietnamese copy.
   • On load (VI only): data.js fields are translated here; the static page is
     translated by core.js calling I18N.translateDOM() before any page script
     splits or measures text. JS-built copy (Let's talk, cursor) uses I18N.t().
   • Switching language saves the choice and reloads the page through the
     normal page transition (the reveals are built once, at load).
   • Panel G › Language › "EN / VI switch" off → switch hidden, site in English.
   • ?lang=vi / ?lang=en in the URL sets the language too (shareable).
   ========================================================================== */
(() => {
  const html = document.documentElement;
  const KEY = 'dp:tuner:i18n';
  const CONFIG = {
    enabled: true,             // show the EN / VI switch; off = English only
    lang: 'en'                 // 'en' | 'vi'
  };

  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const saved = () => ({ ...CONFIG, ...store.get() });

  // ?lang= wins and is remembered
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'vi' || param === 'en') store.set({ ...saved(), lang: param, enabled: true });

  const start = saved();
  const lang = start.enabled && start.lang === 'vi' ? 'vi' : 'en';

  /* ---------- Vietnamese copy (key = the English text, whitespace collapsed) ---------- */
  const VI = {
    // header, menu, footer
    'Works': 'Dự án',
    'My CV': 'CV',
    'About': 'Về tôi',
    'Let’s talk': 'Liên hệ',
    'Menu': 'Menu',
    'Close': 'Đóng',
    'Open': 'Mở',
    'Independent UI/UX - Product Designer': 'UI/UX - Product Designer độc lập',
    'Dylan Portfolio - home': 'Dylan Portfolio - trang chủ',
    'Main': 'Điều hướng chính',
    'Mobile': 'Điều hướng di động',
    '© 2026 Dylan Tran · Product designer, Hanoi': '© 2026 Dylan Tran · Product designer, Hà Nội',
    'Back to top ↑': 'Lên đầu trang ↑',
    'Works - Dylan Portfolio': 'Dự án - Dylan Portfolio',
    'About - Dylan Portfolio': 'Về tôi - Dylan Portfolio',
    // cursor
    'Scale': 'Phóng to',
    'See detail': 'Xem chi tiết',
    'View': 'Xem',
    // home
    'Hanoi, Vietnam': 'Hà Nội, Việt Nam',
    '3+ years exp product designer turning complex workflows into calm, everyday tools.':
      'Product designer hơn 3 năm kinh nghiệm, biến quy trình phức tạp thành công cụ hằng ngày nhẹ nhàng.',
    'Portrait of Dylan': 'Chân dung Dylan',
    'Selected works': 'Dự án tiêu biểu',
    // works
    'Since 2022': 'Từ 2022',
    'Case studies': 'Case study',
    'Partner/Company': 'Đối tác/Công ty',
    'Contribution': 'Vai trò',
    'Other projects': 'Dự án khác',
    'Service/Domain': 'Dịch vụ/Lĩnh vực',
    'Contractor': 'Hợp đồng',
    'Freelance': 'Freelance',
    'Design UX/UI, Shopify Development, System Integration, SEO': 'Thiết kế UX/UI, Phát triển Shopify, Tích hợp hệ thống, SEO',
    'Store Management, System Integration, Performance Marketing, SEO, CRO': 'Quản lý cửa hàng, Tích hợp hệ thống, Performance Marketing, SEO, CRO',
    'Design UX/UI, Webflow Development, Infrastructure': 'Thiết kế UX/UI, Phát triển Webflow, Hạ tầng',
    'Design UX/UI, Webflow Development, Non-profit': 'Thiết kế UX/UI, Phát triển Webflow, Phi lợi nhuận',
    'Design UX/UI, Webflow Development, Compliance SaaS': 'Thiết kế UX/UI, Phát triển Webflow, SaaS tuân thủ',
    'Design UX/UI, Webflow Development, RFID Technology': 'Thiết kế UX/UI, Phát triển Webflow, Công nghệ RFID',
    'Design UX/UI, Webflow Development, Telecom Infrastructure': 'Thiết kế UX/UI, Phát triển Webflow, Hạ tầng viễn thông',
    'Design UX/UI, Ecommerce, Home & Living': 'Thiết kế UX/UI, Thương mại điện tử, Nội thất',
    'Design UX/UI, Webflow Development, Subsea Telecom': 'Thiết kế UX/UI, Phát triển Webflow, Viễn thông cáp biển',
    'Design UX/UI, Webflow Development, Fundraising Event': 'Thiết kế UX/UI, Phát triển Webflow, Sự kiện gây quỹ',
    'Design UX/UI, Webflow Development, AI & Software': 'Thiết kế UX/UI, Phát triển Webflow, AI & Phần mềm',
    // about
    'Intro': 'Giới thiệu',
    'I’m Dylan, a product designer with 3 years across ecommerce, finance, healthcare and B2B software. I work from research to developer handoff, with a soft spot for design systems and motion.':
      'Tôi là Dylan, product designer với 3 năm làm thương mại điện tử, tài chính, y tế và phần mềm B2B. Tôi làm từ nghiên cứu đến khi bàn giao cho lập trình viên, và đặc biệt thích design system lẫn motion.',
    'I’m looking for a product design role where I can work closely with product and engineering, in Hanoi or remote, and I’m open to contract projects too. The easiest way to reach me is email:':
      'Tôi đang tìm vị trí product design được làm việc sát với product và engineering, ở Hà Nội hoặc remote, và vẫn nhận dự án theo hợp đồng. Cách nhanh nhất để liên hệ với tôi là email:',
    'Certificates': 'Chứng chỉ',
    'Google UX Design Certificate (Coursera)': 'Chứng chỉ Google UX Design (Coursera)',
    'Bachelor’s Degree in Digital Art Design (FPT University)': 'Cử nhân Thiết kế Mỹ thuật số (Đại học FPT)',
    'UI / UX Design Specialization (University of California)': 'Chuyên ngành UI / UX Design (University of California)',
    'UI Motion Foundation Course (Trong’s UI Motion)': 'Khoá UI Motion Foundation (Trong’s UI Motion)',
    'What I can do': 'Tôi làm được gì',
    'Product': 'Sản phẩm',
    'User research, journey maps, information architecture, user flows, usability testing':
      'Nghiên cứu người dùng, journey map, kiến trúc thông tin, user flow, kiểm thử khả dụng',
    'Interface': 'Giao diện',
    'Mobile and web UI, design systems, motion and prototyping': 'UI mobile và web, design system, motion và prototype',
    'Experience': 'Kinh nghiệm',
    'Nov 2025 – Present': '11/2025 – Nay',
    'Mar 2026 – Oct 2026': '03/2026 – 10/2026',
    'Jan 2024 – Feb 2026': '01/2024 – 02/2026',
    'Nov 2022 – Feb 2023': '11/2022 – 02/2023',
    'Tools': 'Công cụ',
    'Design': 'Thiết kế',
    // project page (template + facts)
    'Project': 'Dự án',
    'Overview': 'Tổng quan',
    'Project summary.': 'Tóm tắt dự án.',
    'Role': 'Vai trò',
    'Timeline': 'Thời gian',
    'Platform': 'Nền tảng',
    'Team': 'Đội ngũ',
    'Placeholder - key screen': 'Placeholder - màn hình chính',
    'Placeholder - flow': 'Placeholder - luồng',
    'Placeholder - detail': 'Placeholder - chi tiết',
    'Challenge & approach': 'Thách thức & cách tiếp cận',
    'The challenge': 'Thách thức',
    'The approach': 'Cách tiếp cận',
    'Placeholder copy. Describe the problem, who it hurt and why it mattered to the business. Keep it to two or three sentences - the visuals carry the rest.':
      'Nội dung tạm. Mô tả vấn đề, ai bị ảnh hưởng và vì sao nó quan trọng với doanh nghiệp. Hai, ba câu là đủ - hình ảnh sẽ kể phần còn lại.',
    'Placeholder copy. Research, the key insight, and the design decisions that followed. Mention the one constraint that shaped everything.':
      'Nội dung tạm. Nghiên cứu, insight chính và các quyết định thiết kế sau đó. Nhắc tới ràng buộc quan trọng nhất đã định hình mọi thứ.',
    'Outcome': 'Kết quả',
    'Placeholder results: +32% conversion, −40% support tickets and a 4.8★ store rating within three months of launch.':
      'Kết quả tạm: +32% chuyển đổi, −40% yêu cầu hỗ trợ và 4.8★ trên store sau ba tháng ra mắt.',
    'Next project': 'Dự án tiếp theo',
    'Next': 'Tiếp',
    'Let’s build something': 'Cùng làm nên điều gì đó',
    'calm & useful -': 'nhẹ nhàng & hữu ích -',
    'say hello': 'gửi lời chào',
    'Back to works': 'Quay lại dự án',
    // data.js
    'Fintech, Dashboard': 'Fintech, Dashboard',
    'Ecommerce, Mobile app': 'Thương mại điện tử, Ứng dụng di động',
    'Fintech, Travel wallet': 'Fintech, Ví du lịch',
    'F&B, Sales management': 'F&B, Quản lý bán hàng',
    'Fintech, Mobile app': 'Fintech, Ứng dụng di động',
    'Access management, Web app': 'Quản lý ra vào, Web app',
    'Exhibition, Website': 'Triển lãm, Website',
    'A personal finance dashboard that turns a messy portfolio into one honest number.':
      'Dashboard tài chính cá nhân gom một danh mục đầu tư rối rắm thành một con số trung thực.',
    'A flower, cake and gift shopping app for people aged 25 to 34: modern, flat and warm, so sending a gift feels as cheerful as getting one.':
      'Ứng dụng mua hoa, bánh và quà cho người 25–34 tuổi: hiện đại, phẳng và ấm áp, để tặng quà cũng vui như được nhận quà.',
    'Explore Vietnam without cash. LocaPay turns a home card into a local VND wallet, ready for every QR code on the street.':
      'Khám phá Việt Nam không cần tiền mặt. LocaPay biến thẻ ngân hàng ở quê nhà thành ví VND, quét được mọi mã QR trên phố.',
    'A sales management app for small F&B and service businesses, turning a busy counter into a calm, organized workflow.':
      'Ứng dụng quản lý bán hàng cho cửa hàng F&B và dịch vụ nhỏ, biến quầy thu ngân bận rộn thành quy trình gọn gàng, nhẹ nhàng.',
    'A USD wallet for freelancers paid by global companies: every fee in plain sight, local bills paid straight from dollars.':
      'Ví USD cho freelancer nhận lương từ công ty nước ngoài: mọi khoản phí đều minh bạch, hoá đơn trong nước trả thẳng bằng đô la.',
    'An access management platform that moves thousands of people through Grade A lobbies every day, securely and without queues.':
      'Nền tảng quản lý ra vào đưa hàng nghìn người qua sảnh toà nhà hạng A mỗi ngày, an toàn và không phải xếp hàng.',
    'An interactive landing page for a solo art exhibition - shaped by space and quiet observation.':
      'Landing page tương tác cho một triển lãm nghệ thuật cá nhân, lấy cảm hứng từ không gian và sự quan sát lặng lẽ.',
    '5 months': '5 tháng',
    '8 weeks': '8 tuần',
    '6 weeks': '6 tuần',
    'Sep – Nov': 'Tháng 9 – 11',
    'Mobile app': 'Ứng dụng di động',
    'Web app': 'Web app',
    'Solo': 'Một mình',
    '3 designers': '3 designer',
    // Let's talk panel (connect.js)
    'How we can work together, where to find me, and a few quick answers.':
      'Cách chúng ta có thể làm việc cùng nhau, nơi tìm thấy tôi và vài câu trả lời nhanh.',
    'Contact': 'Thông tin liên hệ',
    'Email is the fastest way to reach me. Tell me a little about the product and the timeline, and I usually reply within a day or two.':
      'Email là cách nhanh nhất để liên hệ với tôi. Hãy kể một chút về sản phẩm và thời gian dự kiến, tôi thường trả lời trong một đến hai ngày.',
    'Email': 'Email',
    'Click to copy': 'Bấm để sao chép',
    'Copied!': 'Đã sao chép!',
    'Selected - press': 'Đã chọn - bấm',
    'Or open your mail app ↗': 'Hoặc mở ứng dụng email ↗',
    'Channels': 'Kênh khác',
    'Local time': 'Giờ địa phương',
    'Vietnam / Hanoi · GMT+7': 'Việt Nam / Hà Nội · GMT+7',
    'Work together': 'Hợp tác',
    'I design products for finance and ecommerce teams, from the first research call to the developer handoff. Three ways to start:':
      'Tôi thiết kế sản phẩm cho các đội tài chính và thương mại điện tử, từ buổi nghiên cứu đầu tiên đến khi bàn giao cho lập trình viên. Ba cách để bắt đầu:',
    'Full-time role': 'Toàn thời gian',
    'Hanoi or remote': 'Hà Nội hoặc remote',
    'Join your product team and own flows end to end: research, UI, the design system and handoff, side by side with product and engineering.':
      'Vào đội sản phẩm của bạn và phụ trách trọn từng luồng: nghiên cứu, UI, design system và bàn giao, sát cánh cùng product và engineering.',
    'Project sprint': 'Dự án ngắn hạn',
    '4–8 weeks': '4–8 tuần',
    'A new app, a redesign or one critical flow, scoped together and delivered as a tested prototype with dev-ready files.':
      'Một ứng dụng mới, một bản thiết kế lại hay một luồng quan trọng, cùng chốt phạm vi và bàn giao thành prototype đã kiểm thử kèm file sẵn sàng cho dev.',
    'UX audit': 'Đánh giá UX',
    '1–2 weeks': '1–2 tuần',
    'A clear review of your product with usability findings, annotated screens and a prioritized list of fixes your team can ship.':
      'Bản đánh giá rõ ràng về sản phẩm: các vấn đề khả dụng, màn hình có chú thích và danh sách việc cần sửa theo thứ tự ưu tiên để đội bạn triển khai.',
    'Sample': 'Ví dụ',
    'FAQ': 'Hỏi đáp',
    'Are you open to full-time roles?': 'Bạn có nhận công việc toàn thời gian không?',
    'Yes. I’m looking for a product design role where I can work closely with product and engineering, in Hanoi or remote. Contract projects are welcome too.':
      'Có. Tôi đang tìm vị trí product design được làm việc sát với product và engineering, ở Hà Nội hoặc remote. Tôi cũng nhận dự án theo hợp đồng.',
    'Do you work with teams outside Vietnam?': 'Bạn có làm việc với đội ở nước ngoài không?',
    'Yes. I work in English, keep the work visible in Figma and your team’s own tools, and my day (GMT+7) overlaps well with Asia-Pacific and European mornings.':
      'Có. Tôi làm việc bằng tiếng Anh, cập nhật tiến độ ngay trên Figma và công cụ của đội bạn, và giờ làm của tôi (GMT+7) trùng nhiều với châu Á – Thái Bình Dương và buổi sáng ở châu Âu.',
    'What do I get at handoff?': 'Khi bàn giao, chúng tôi nhận được gì?',
    'Tidy Figma files with components, variants and specs, interaction notes for every flow, and time with your developers while they build. I can also build the site in Webflow.':
      'File Figma gọn gàng với component, variant và spec, ghi chú tương tác cho từng luồng, và thời gian làm cùng dev trong lúc họ dựng. Tôi cũng có thể dựng website bằng Webflow.',
    'How does a project start?': 'Một dự án bắt đầu thế nào?',
    'A short call about the goal, the users and the constraints, then a written scope with milestones. We start once we both agree on it.':
      'Một cuộc gọi ngắn về mục tiêu, người dùng và các ràng buộc, sau đó là bản phạm vi kèm các mốc. Chúng ta bắt đầu khi cả hai cùng thống nhất.',
    // homepage hint pill (home.js)
    'Move your mouse to explore': 'Di chuột để xem dự án',
    'Hover around': 'Rê chuột quanh đây',
    'Move to explore': 'Di chuột để khám phá',
    'Hover to browse projects': 'Rê chuột để xem dự án',
    // about: console.js
    'Your visit, measured': 'Lượt ghé thăm của bạn, bằng số',
    'The pages you opened, where you paused and what you clicked, updated live. This log stays in your browser. All I receive is anonymous totals, without cookies.':
      'Bạn đã mở trang nào, dừng ở đâu và bấm gì, cập nhật trực tiếp. Nhật ký này nằm trong trình duyệt của bạn. Tôi chỉ nhận số tổng ẩn danh, không dùng cookie.',
    'Clear my data': 'Xoá dữ liệu',
    'The recorder did not load. A content blocker may have stopped it.': 'Bộ ghi không tải được. Có thể trình chặn nội dung đã chặn nó.',
    // lock.js: password / unavailable dialog
    'Password protected': 'Cần mật khẩu',
    'Unavailable': 'Chưa công khai',
    'This case study is shared on request. Enter the password to view it.': 'Case study này chỉ chia sẻ theo yêu cầu. Nhập mật khẩu để xem.',
    'This case study isn’t public yet. Get in touch and I’ll walk you through it.': 'Case study này chưa công khai. Liên hệ với tôi để xem trực tiếp nhé.',
    'Password': 'Mật khẩu',
    'View project': 'Xem dự án',
    'Enter the password first.': 'Bạn chưa nhập mật khẩu.',
    'That password didn’t work. Try again.': 'Mật khẩu chưa đúng, bạn thử lại nhé.',
    'Need the password? Let’s talk': 'Chưa có mật khẩu? Liên hệ với tôi'
  };

  Object.assign(VI, window.PROFILE_VI || {});
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  const t = (s) => {
    if (lang !== 'vi' || s == null) return s;
    const v = VI[norm(s)];
    return v != null ? v : s;
  };

  /* ---------- data.js ---------- */
  if (lang === 'vi') {
    (window.PROJECTS || []).forEach((p) => {
      ['tags', 'lead', 'role', 'timeline', 'platform', 'team'].forEach((f) => { if (p[f]) p[f] = p[f + 'Vi'] || t(p[f]); });
    });
    (window.OTHER_PROJECTS || []).forEach((o) => { o.contribution = o.contributionVi || t(o.contribution); o.services = o.servicesVi || t(o.services); });
  }

  /* ---------- Static page (called by core.js) ---------- */
  function translateNode(n) {
    const v = n.nodeValue;
    const k = norm(v);
    if (!k || VI[k] == null) return;
    n.nodeValue = v.match(/^\s*/)[0] + VI[k] + v.match(/\s*$/)[0];
  }
  let translated = false;
  function translateDOM() {
    if (!translated && lang === 'vi' && document.body) {
      translated = true;
      html.lang = 'vi';
      document.title = t(document.title);
      // "Wōrks" is split around the lilac bar: rebuild it as one word
      const wt = document.querySelector('.w-title__inner');
      if (wt) wt.innerHTML = 'D<span class="w-title__o">ự<span class="w-title__bar"></span></span> án';
      // "My CV" opens the Vietnamese PDF
      document.querySelectorAll('a[data-cv]').forEach((a) => {
        a.setAttribute('href', a.getAttribute('href').replace(/-CV\.pdf$/, '-CV-VI.pdf'));
      });
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement ? n.parentElement.tagName : '') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(translateNode);
      document.querySelectorAll('[aria-label], [alt], [title]').forEach((el) => {
        ['aria-label', 'alt', 'title'].forEach((a) => { if (el.hasAttribute(a)) el.setAttribute(a, t(el.getAttribute(a))); });
      });
    }
    mountSwitch();
  }

  /* ---------- EN / VI switch (header + mobile menu) ---------- */
  const go = (l) => {
    store.set({ ...saved(), lang: l });
    const url = window.location.pathname + window.location.search.replace(/([?&])lang=(en|vi)&?/, '$1').replace(/[?&]$/, '');
    const DP = window.DP;
    if (DP && DP.stat) DP.stat('lang ' + l);
    if (DP && DP.Transition && !DP.REDUCED) DP.Transition.leave(url);
    else window.location.href = url;
  };
  const opt = (code) => `<span class="lang__opt${lang === code ? ' is-on' : ''}">${code.toUpperCase()}</span>`;
  let switches = [];
  function mountSwitch() {
    if (switches.length) return;
    const label = lang === 'vi' ? 'Switch to English' : 'Chuyển sang tiếng Việt';
    const nav = document.querySelector('.header .nav');
    if (nav) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn lang'; b.style.setProperty('--w', '78');
      b.setAttribute('aria-label', label);
      b.innerHTML = `${opt('en')}<span class="lang__sep" aria-hidden="true">/</span>${opt('vi')}`;
      b.addEventListener('click', () => go(lang === 'vi' ? 'en' : 'vi'));
      nav.prepend(b);
      switches.push(b);
    }
    const menu = document.querySelector('.menu');
    if (menu) {
      const m = document.createElement('div');
      m.className = 'menu__lang';
      m.innerHTML = `<button type="button" data-lang="en"${lang === 'en' ? ' aria-current="true"' : ''}>English</button>`
        + `<button type="button" data-lang="vi"${lang === 'vi' ? ' aria-current="true"' : ''}>Tiếng Việt</button>`;
      m.addEventListener('click', (e) => {
        const b = e.target.closest('[data-lang]');
        if (b && b.dataset.lang !== lang) go(b.dataset.lang);
      });
      const foot = menu.querySelector('.menu__foot');
      menu.insertBefore(m, foot || null);
      switches.push(m);
    }
    showSwitch(start.enabled);
  }
  function showSwitch(on) { switches.forEach((el) => { el.hidden = !on; }); }

  /* ---------- Panel G ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    const DP = window.DP;
    if (!DP || !DP.createTuner) return;
    DP.createTuner({
      id: 'i18n',
      title: 'Language (experiment)',
      config: CONFIG,
      apply: () => {
        showSwitch(CONFIG.enabled);
        const want = CONFIG.enabled && CONFIG.lang === 'vi' ? 'vi' : 'en';
        if (want !== lang) go(want);
      },
      build(f, apply) {
        f.add(CONFIG, 'enabled').name('EN / VI switch (off = English)').onChange(apply);
        f.add(CONFIG, 'lang', { English: 'en', 'Tiếng Việt': 'vi' }).name('Language').onChange(apply);
      }
    });
  });

  window.I18N = { lang, t, translateDOM, set: go, config: CONFIG };
})();
