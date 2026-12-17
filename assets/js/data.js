/* --------------------------------------------------------------------------
   Project data - single source of truth for the homepage slider and the
   project detail page. Replace the placeholders with your real work:
   drop images into assets/img/ (≈1400×1028, ratio 331:243) and edit below.
   Covers in assets/img/covers/ are exported from Figma "Home" (3265:50747), 4×;
   the .webp files are used (≈45% lighter), the .jpg originals are kept.
   featured: true → also shown as a card on works.html
   home: false    → hidden from the homepage slider
   color: tone of the cover's top band (logo ink on the project hero, Pixel fill)
   A project with a Figma case study (assets/js/case-studies.js, same id) shows
   it on project.html; the others fall back to the placeholder template.
   LocaPay / mSeller / Kept / VIME: content from Figma "Projects" (3221:59684);
   Winni: "Case study · 15 ảnh" (3297:62356).
   -------------------------------------------------------------------------- */
window.PROJECTS = [
  {
    id: 'ledger',
    featured: false,          // false = slider only, hidden from the Works grid
    title: 'Ledger',
    tags: 'Fintech, Dashboard',
    year: '2022',
    image: 'assets/img/covers/cover-01.webp',
    color: '#BFBEBF',
    lead: 'A personal finance dashboard that turns a messy portfolio into one honest number.',
    role: 'UI/UX Designer', timeline: '5 months', platform: 'Web', team: '1 PM · 5 Eng'
  },
  {
    id: 'locapay',
    featured: true,
    title: 'LocaPay',
    tags: 'Fintech, Travel wallet',
    year: '2026',
    image: 'assets/img/covers/cover-03.webp',
    color: '#E5E5E5',
    lead: 'Explore Vietnam without cash. LocaPay turns a home card into a local VND wallet, ready for every QR code on the street.',
    role: 'UI/UX Designer', timeline: '8 weeks', platform: 'Mobile app', team: '-'
  },
  {
    id: 'mseller',              // OTHER_PROJECTS links here (project.html?p=mseller)
    featured: true,
    title: 'mSeller',
    tags: 'F&B, Sales management',
    year: '2024',
    image: 'assets/img/covers/cover-04.webp',
    color: '#72BE95',
    lead: 'A sales management app for small F&B and service businesses, turning a busy counter into a calm, organized workflow.',
    role: 'UI/UX Designer', timeline: '2024', platform: 'Mobile, Desktop', team: 'ATO Online × MB Bank'
  },
  {
    id: 'kept',
    featured: true,
    title: 'Kept',
    tags: 'Fintech, Mobile app',
    year: '2026',
    image: 'assets/img/covers/cover-05.webp',
    color: '#C4B2D5',
    lead: 'A USD wallet for freelancers paid by global companies: every fee in plain sight, local bills paid straight from dollars.',
    role: 'UX research · UI design', timeline: 'Sep – Nov', platform: 'Mobile app', team: '-'
  },
  {
    id: 'vime',
    featured: true,
    title: 'VIME',
    tags: 'Access management, Web app',
    year: '2025',
    image: 'assets/img/covers/cover-06.webp',
    color: '#E4E1E3',
    lead: 'An access management platform that moves thousands of people through Grade A lobbies every day, securely and without queues.',
    role: 'UI/UX Design', timeline: '5 months', platform: 'Web app', team: '-'
  },
  {
    id: 'galerie',
    featured: true,
    home: false,              // false = Works grid only, hidden from the homepage slider (Figma Home has 6 cards)
    title: 'Galerie',
    tags: 'Exhibition, Website',
    year: '2023',
    image: 'assets/img/project-07.jpg',
    color: '#D6CABA',
    lead: 'An interactive landing page for a solo art exhibition - shaped by space and quiet observation.',
    role: 'UI/UX & Dev', timeline: '6 weeks', platform: 'Web', team: 'Solo'
  },
  {
    id: 'winni',                // case study: Figma "Case study · 15 ảnh" (3297:62356)
    featured: true,
    title: 'Winni',
    tags: 'Ecommerce, Mobile app',
    year: '2023',             // TODO: not in Figma - confirm
    image: 'assets/img/covers/cover-02.webp',
    color: '#DAA9B1',
    lead: 'A flower, cake and gift shopping app for people aged 25 to 34: modern, flat and warm, so sending a gift feels as cheerful as getting one.',
    role: 'Research · Interaction · UI', timeline: '-', platform: 'Mobile app', team: '3 designers'
  }
];

/* --------------------------------------------------------------------------
   "Other projects" list on works.html (madeinevolve-style rows).
   image: preview shown on hover. Figma section 3370:117874 (frames 808×632, exported
          1.5× → 1212×948 WebP); the 448:337 preview frame crops ~2% top and bottom
   url:   optional - leave empty for a non-clickable row; http(s) links open in a new tab
   services: comma list, services first, then the domain (rows wrap only between items)
   -------------------------------------------------------------------------- */
window.OTHER_PROJECTS = [
  { name: 'KAS 26', contribution: 'Freelance', services: 'Design UX/UI, Webflow Development, Infrastructure', image: 'assets/img/other/other-kas26.webp', url: 'https://kas-26-website.webflow.io/' },
  { name: 'Food from the Heart', contribution: 'Freelance', services: 'Design UX/UI, Webflow Development, Non-profit', image: 'assets/img/other/other-ffth.webp', url: 'https://www.foodfromtheheart.sg/' },
  { name: 'Hicomply', contribution: 'Freelance', services: 'Design UX/UI, Webflow Development, Compliance SaaS', image: 'assets/img/other/other-hicomply.webp', url: 'https://www.hicomply.com/' },
  { name: 'PervasID', contribution: 'Freelance', services: 'Design UX/UI, Webflow Development, RFID Technology', image: 'assets/img/other/other-pervasid.webp', url: 'https://pervasid.webflow.io/' },
  { name: 'EXA Infrastructure', contribution: 'Freelance', services: 'Design UX/UI, Webflow Development, Telecom Infrastructure', image: 'assets/img/other/other-exa.webp', url: 'https://www.exainfra.net/' },
  { name: 'Mass&Matter', contribution: 'Freelance', services: 'Design UX/UI, Ecommerce, Home & Living', image: 'assets/img/other/other-massmatter.webp', url: '' },
  { name: 'SubOptic', contribution: 'Freelance', services: 'Design UX/UI, Webflow Development, Subsea Telecom', image: 'assets/img/other/other-suboptic.webp', url: 'https://www.suboptic.org/' },
  { name: 'Passion Ball', contribution: 'Freelance', services: 'Design UX/UI, Webflow Development, Fundraising Event', image: 'assets/img/other/other-passionball.webp', url: 'https://passionball.foodfromtheheart.sg/' },
  { name: 'Agilitee', contribution: 'Freelance', services: 'Design UX/UI, Webflow Development, AI & Software', image: 'assets/img/other/other-agilitee.webp', url: 'https://www.agilitee.com/' }
];
