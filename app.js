/* ==========================================================================
   RODEO STUDIOS (rodeo.lat) — LÓGICA PRINCIPAL + CEREBRO ASISTENTE COMERCIAL
   Versión Blindada (Anti-XSS, Anti-Formula Injection, Rate-Limit, CSP Safe)
   ========================================================================== */

(() => {
  // Protección Anti-Clickjacking (GitHub Pages no permite cabecera X-Frame-Options)
  if (window.top !== window.self) {
    try {
      window.top.location = window.self.location;
    } catch (_) {
      // No ocultar el documento si falla en visores embebidos
    }
  }

  const hidePreloaderInstant = () => {
    const preloader = document.getElementById('preloader');
    if (preloader && !preloader.classList.contains('hidden')) {
      preloader.classList.add('hidden');
    }
  };

  if (document.readyState !== 'loading') {
    hidePreloaderInstant();
  } else {
    document.addEventListener('DOMContentLoaded', hidePreloaderInstant, { once: true });
  }
  setTimeout(hidePreloaderInstant, 140);
})();

document.addEventListener('DOMContentLoaded', () => {
  const WHATSAPP_NUMBER = '573011466458';
  const LEGAL_WHATSAPP_NUMBER = '573227182944';
  const POLICY_VERSION = 'v2026.11.30';
  const EVIDENCE_STORAGE_KEY = 'rodeo_consent_evidence_v1';
  const FORM_COOLDOWN_KEY = 'rodeo_form_last_submit_v1';
  const RODEO_DB_API_URL = 'https://script.google.com/macros/s/AKfycbzjI7kSwyBRDIZy2P3eYZnZtpDvJtyeM_03LmllFGbt0dWaK5T1AIH3P1ZqmIDJOd8d/exec';

  /* Utilidades de seguridad y sanitización */
  const cleanPlainText = (val, maxLen = 500) => {
    return String(val ?? '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim()
      .slice(0, maxLen);
  };

  // Previene Spreadsheet / CSV Formula Injection (=, +, -, @, \t, \r) en Google Sheets
  const sanitizeForSheet = (val, maxLen = 500) => {
    const cleaned = cleanPlainText(val, maxLen);
    if (/^[=+\-@\t\r]/.test(cleaned)) {
      return `'${cleaned}`;
    }
    return cleaned;
  };

  const isSafeHttpUrl = (rawUrl) => {
    if (!rawUrl) return true;
    try {
      const parsed = new URL(rawUrl);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_) {
      return false;
    }
  };

  const isValidIpAddress = (ip) => {
    const s = String(ip || '').trim();
    const ipv4 = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
    const ipv6 = /^[0-9a-fA-F:]{3,45}$/;
    return ipv4.test(s) || ipv6.test(s);
  };

  const fetchClientIp = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1400);
    try {
      const res = await fetch('https://api.ipify.org?format=json', {
        signal: controller.signal,
        referrerPolicy: 'no-referrer'
      });
      const data = await res.json();
      const candidate = data && data.ip;
      return isValidIpAddress(candidate) ? String(candidate).trim() : 'No disponible';
    } catch (_) {
      return 'No disponible';
    } finally {
      clearTimeout(timer);
    }
  };

  const buildConsentEvidence = async ({
    formId,
    requiredCheckboxId,
    optionalCheckboxId,
    contactLabel,
    contactValue
  }) => {
    const reqEl = document.getElementById(requiredCheckboxId);
    const optEl = document.getElementById(optionalCheckboxId);
    const now = new Date();
    const timestampIso = now.toISOString();
    const timestampLocal = now.toLocaleString('es-CO', {
      dateStyle: 'short',
      timeStyle: 'medium'
    });
    const ip = await fetchClientIp();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const localeTimezone = sanitizeForSheet(
      `${navigator.language || 'es-CO'} | ${tz} | ${window.screen.width}x${window.screen.height}`,
      140
    );
    const userAgent = sanitizeForSheet(navigator.userAgent || '', 260);
    const randHex = (window.crypto && window.crypto.getRandomValues)
      ? Array.from(window.crypto.getRandomValues(new Uint8Array(4)), b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
      : Date.now().toString(36).toUpperCase();

    const record = {
      evidenceId: `EV-${randHex}`,
      formId: sanitizeForSheet(formId, 40),
      policyVersion: POLICY_VERSION,
      requiredDataConsent: Boolean(reqEl && reqEl.checked),
      optionalMarketingConsent: Boolean(optEl && optEl.checked),
      timestampIso,
      timestampLocal,
      ip,
      pageUrl: sanitizeForSheet(window.location.origin + window.location.pathname, 200),
      localeTimezone,
      userAgent,
      contact: {
        label: sanitizeForSheet(contactLabel, 40),
        value: sanitizeForSheet(contactValue, 120)
      }
    };

    try {
      const existing = JSON.parse(localStorage.getItem(EVIDENCE_STORAGE_KEY) || '[]');
      existing.push({
        evidenceId: record.evidenceId,
        formId: record.formId,
        policyVersion: record.policyVersion,
        timestampIso: record.timestampIso
      });
      localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(existing.slice(-50)));
    } catch (_) {}

    return record;
  };

  const sendToRodeoDb = async (payload) => {
    if (!RODEO_DB_API_URL) return;
    try {
      await fetch(RODEO_DB_API_URL, {
        method: 'POST',
        mode: 'no-cors',
        referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
    } catch (_) {}
  };

  /* 1. PRELOADER INSTANTÁNEO */
  const preloader = document.getElementById('preloader');
  if (preloader) {
    preloader.classList.add('hidden');
  }

  /* 1B. VIDEO AMBIENTAL RESPONSIVO EN EL HERO (HORIZONTAL / VERTICAL SIN FRENAR LA WEB) */
  const heroAmbientVideo = document.getElementById('heroAmbientVideo');
  if (heroAmbientVideo) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = navigator.connection && navigator.connection.saveData;

    if (!prefersReduced && !saveData) {
      const isMobilePortrait = window.matchMedia('(max-width: 820px)').matches;
      const chosenSrc = isMobilePortrait
        ? heroAmbientVideo.dataset.srcMobile
        : heroAmbientVideo.dataset.srcDesktop;

      if (chosenSrc) {
        const loadHeroVideo = () => {
          heroAmbientVideo.src = chosenSrc;
          heroAmbientVideo.load();

          heroAmbientVideo.addEventListener('loadeddata', () => {
            heroAmbientVideo.classList.add('is-ready');
            const p = heroAmbientVideo.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          }, { once: true });

          if ('IntersectionObserver' in window) {
            const videoObserver = new IntersectionObserver((entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  heroAmbientVideo.play().catch(() => {});
                } else {
                  heroAmbientVideo.pause();
                }
              });
            }, { threshold: 0.05 });

            videoObserver.observe(heroAmbientVideo);
          }
        };

        if (document.readyState === 'complete') {
          setTimeout(loadHeroVideo, 120);
        } else {
          window.addEventListener('load', () => setTimeout(loadHeroVideo, 120), { once: true });
        }
      }
    }
  }

  /* 2. TOP BANNER ROTATIVO DE IMÁGENES */
  const bannerTrack = document.getElementById('bannerTrack');
  if (bannerTrack) {
    const slides = bannerTrack.querySelectorAll('.banner-slide');
    let currentSlide = 0;
    if (slides.length > 1) {
      setInterval(() => {
        if (document.hidden) return;
        currentSlide = (currentSlide + 1) % slides.length;
        bannerTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
      }, 4800);
    }
  }

  /* 3. HEADER SCROLL, ENCOGIMIENTO DEL LOGO HERO Y RESPLANDOR TRAZADOR */
  const siteHeader = document.getElementById('siteHeader');
  const heroLogo = document.getElementById('heroIntroLogo');
  const heroLogoStage = document.getElementById('heroLogoStage');
  const heroTraceOverlay = document.getElementById('heroLogoTraceOverlay');

  let scrollProgress = 0;
  let traceAngle = 0;
  let pointerActive = false;
  let targetGlowX = 50;
  let targetGlowY = 50;
  let currentGlowX = 50;
  let currentGlowY = 50;

  const updateHeroLogoTransform = () => {
    if (!heroLogo) return;
    const scale = 1 - scrollProgress * 0.65;
    const translateY = -scrollProgress * 45;
    const opacity = 1 - scrollProgress * 0.95;
    heroLogo.style.transform = `translateY(${translateY}px) scale(${scale})`;
    heroLogo.style.opacity = Math.max(opacity, 0);

    if (heroTraceOverlay) {
      heroTraceOverlay.style.transform = `translateY(${translateY}px) scale(${scale})`;
      heroTraceOverlay.style.opacity = String(Math.max(0, 0.92 * (1 - scrollProgress * 1.4)));
    }
  };

  const handleScroll = () => {
    const scrollY = window.scrollY;

    if (siteHeader) {
      if (scrollY > 90) {
        siteHeader.classList.add('scrolled');
      } else {
        siteHeader.classList.remove('scrolled');
      }
    }

    scrollProgress = Math.min(scrollY / 220, 1);
    updateHeroLogoTransform();
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  if (heroLogoStage && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const updatePointerPosition = (clientX, clientY) => {
      const rect = heroLogoStage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
      targetGlowX = xPct;
      targetGlowY = yPct;
      pointerActive = true;
    };

    heroLogoStage.addEventListener('pointermove', (e) => {
      updatePointerPosition(e.clientX, e.clientY);
    }, { passive: true });

    heroLogoStage.addEventListener('pointerdown', (e) => {
      updatePointerPosition(e.clientX, e.clientY);
    }, { passive: true });

    heroLogoStage.addEventListener('pointerleave', () => {
      pointerActive = false;
    });

    const animateLogoTrace = () => {
      if (!document.hidden) {
        traceAngle = (traceAngle + 1.35) % 360;

        if (!pointerActive) {
          const rad = (traceAngle * Math.PI) / 180;
          targetGlowX = 50 + Math.cos(rad) * 32;
          targetGlowY = 50 + Math.sin(rad) * 32;
        }

        currentGlowX += (targetGlowX - currentGlowX) * 0.1;
        currentGlowY += (targetGlowY - currentGlowY) * 0.1;

        heroLogoStage.style.setProperty('--trace-angle', `${traceAngle.toFixed(1)}deg`);
        heroLogoStage.style.setProperty('--glow-x', `${currentGlowX.toFixed(1)}%`);
        heroLogoStage.style.setProperty('--glow-y', `${currentGlowY.toFixed(1)}%`);
      }

      requestAnimationFrame(animateLogoTrace);
    };

    requestAnimationFrame(animateLogoTrace);
  }

  /* 4. MENÚ HAMBURGUESA CON FONDO EN BLUR */
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileBlurMenu');

  if (hamburgerBtn && mobileMenu) {
    hamburgerBtn.addEventListener('click', () => {
      const isOpen = hamburgerBtn.classList.toggle('open');
      mobileMenu.classList.toggle('open', isOpen);
      hamburgerBtn.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburgerBtn.classList.remove('open');
        mobileMenu.classList.remove('open');
        hamburgerBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* 5. SCROLL REVEAL ULTRARRÁPIDO */
  const revealElements = document.querySelectorAll('.reveal');
  if (revealElements.length > 0) {
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.01, rootMargin: '0px 0px 140px 0px' });

      revealElements.forEach(el => revealObserver.observe(el));
    } else {
      revealElements.forEach(el => el.classList.add('visible'));
    }

    setTimeout(() => {
      revealElements.forEach(el => el.classList.add('visible'));
    }, 900);
  }

  /* 5B. AURA ESMERALDA FOCAL AL SCROLLEAR EN MÓVIL/TABLET */
  const focusTargets = document.querySelectorAll('.service-node, .achievement-item, .specialty-atmosphere');
  if (focusTargets.length > 0 && 'IntersectionObserver' in window) {
    const focusObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        entry.target.classList.toggle('scroll-focus', entry.isIntersecting);
      });
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0.1 });
    focusTargets.forEach(el => focusObserver.observe(el));
  }

  /* 5C. UNA SOLA FOTO POR ÍTEM EN TARJETAS DE TIENDA */
  const SERVICE_MEDIA_MAP = [
    { match: ['15 anos', 'quince'], image: 'assets/quinceanos1.jpg' },
    { match: ['boda', 'matrimonio'], image: 'assets/boda1.jpg' },
    { match: ['evento', 'eventos'], image: 'assets/eventos1.jpg' },
    { match: ['maternidad'], image: 'assets/maternidad1.jpg' },
    { match: ['sesiones de fotos', 'sesion de fotos', 'retrato', 'book'], image: 'assets/retrato1.jpg' },
    { match: ['fotoproducto', 'producto'], image: 'assets/producto1.jpg' },
    { match: ['aftermovie'], image: 'assets/aftermovie1.jpg' },
    { match: ['reel vertical', 'reel'], image: 'assets/reel1.jpg' },
    { match: ['comercial'], image: 'assets/comercial1.jpg' },
    { match: ['experiencias', 'experiencia'], image: 'assets/experiencia1.jpg' },
    { match: ['motion graphics', 'motion'], image: 'assets/motion1.jpg' },
    { match: ['podcast'], image: 'assets/podcast1.jpg' },
    { match: ['manuales de identidad', 'manual de identidad', 'identidad de marca'], image: 'assets/manual1.jpg' },
    { match: ['flyers animados', 'flyer animado'], image: 'assets/flyeranimado1.jpg' },
    { match: ['flyers', 'flyer'], image: 'assets/flyer1.jpg' },
    { match: ['logos', 'logo'], image: 'assets/logo1.jpg' },
    { match: ['piezas graficas', 'diseno otros', 'a medida'], image: 'assets/piezas1.jpg' },
    { match: ['streaming'], image: 'assets/streaming1.jpg' },
    { match: ['e-commerce', 'ecommerce'], image: 'assets/ecommerce1.jpg' },
    { match: ['drones', 'drone', 'dron'], image: 'assets/dron1.jpg' }
  ];

  const allServiceCards = document.querySelectorAll('.service-node');
  if (allServiceCards.length > 0) {
    allServiceCards.forEach((node) => {
      const titleEl = node.querySelector('h3');
      if (!titleEl) return;

      const normalizedTitle = titleEl.textContent
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      const entry = SERVICE_MEDIA_MAP.find((item) =>
        item.match.some((keyword) => normalizedTitle.includes(keyword))
      );

      if (!entry || !entry.image) return;

      node.classList.add('has-media');

      const mediaLayer = document.createElement('div');
      mediaLayer.className = 'service-node-media';
      mediaLayer.setAttribute('aria-hidden', 'true');

      const img = document.createElement('img');
      img.src = entry.image;
      img.alt = '';
      img.decoding = 'async';
      img.loading = 'eager';
      img.classList.add('active');
      mediaLayer.appendChild(img);

      node.insertBefore(mediaLayer, node.firstChild);
    });
  }

  /* 5D. SLIDER INFINITO DE MARCAS Y CLIENTES */
  const BRANDS_PORTFOLIO = [
    { name: 'Awoo', logo: 'assets/logo-awoo.png', work: 'Aftermovie, Foto de eventos' },
    { name: 'Boulevard', logo: 'assets/logo-boulevard.png', work: 'Fotografía de productos' },
    { name: 'Divershow', logo: 'assets/logo-divershow.png', work: 'Experiencias y eventos' },
    { name: 'Cuba Visión', logo: 'assets/logo-cubavision.png', work: 'Reels' },
    { name: 'La Molienda', logo: 'assets/logo-lamolienda.png', work: 'Fotoproducto y video comercial' },
    { name: 'PAP', logo: 'assets/logo-pap.png', work: 'Creación de identidad de marca' },
    { name: 'Puebla', logo: 'assets/logo-puebla.png', work: 'Foto y video de eventos' },
    { name: 'Sabana Real', logo: 'assets/logo-sabanareal.png', work: 'Comerciales' },
    { name: 'Spa Ángeles', logo: 'assets/logo-spaangeles.png', work: 'Reels y fotografía' },
    { name: 'StreamyFood', logo: 'assets/logo-streamyfood.png', work: 'Fotoproducto para el Burger Máster 2026' },
    { name: 'El Vaquero', logo: 'assets/logo-vaquero.png', work: 'Aftermovie' },
    { name: 'Verdecielo', logo: 'assets/logo-verdecielo.png', work: 'Comerciales' },
    { name: 'Cofrem', logo: 'assets/logo_cofrem.svg', work: 'Reels' }
  ];

  const brandSliders = document.querySelectorAll('[data-brands-slider]');
  if (brandSliders.length > 0) {
    brandSliders.forEach((container) => {
      const track = document.createElement('div');
      track.className = 'brands-track';

      const buildCard = (brand, isDuplicate = false) => {
        const card = document.createElement('article');
        card.className = 'brand-card';
        if (isDuplicate) card.setAttribute('aria-hidden', 'true');

        const logoBox = document.createElement('div');
        logoBox.className = 'brand-logo-box';

        const img = document.createElement('img');
        img.src = brand.logo;
        img.alt = isDuplicate ? '' : `${brand.name} — Cliente Rodeo Studios`;
        img.loading = 'lazy';
        img.decoding = 'async';
        logoBox.appendChild(img);

        const title = document.createElement('h3');
        title.className = 'brand-name';
        title.textContent = brand.name;

        const desc = document.createElement('p');
        desc.className = 'brand-work';
        desc.textContent = brand.work;

        card.appendChild(logoBox);
        card.appendChild(title);
        card.appendChild(desc);
        return card;
      };

      BRANDS_PORTFOLIO.forEach((brand) => track.appendChild(buildCard(brand, false)));
      BRANDS_PORTFOLIO.forEach((brand) => track.appendChild(buildCard(brand, true)));

      container.appendChild(track);

      container.addEventListener('pointerdown', () => container.classList.add('is-paused'), { passive: true });
      container.addEventListener('pointerup', () => container.classList.remove('is-paused'), { passive: true });
      container.addEventListener('pointercancel', () => container.classList.remove('is-paused'), { passive: true });
    });
  }

  /* 5E. PORTAFOLIO DINÁMICO DIRECTO */
  const portfolioGrid = document.getElementById('portfolioGrid');
  if (portfolioGrid) {
    const detectRepoSlug = () => {
      const explicit = portfolioGrid.getAttribute('data-repo');
      if (explicit && /^[^/\s]+\/[^/\s]+$/.test(explicit.trim())) {
        return explicit.trim();
      }
      const host = window.location.hostname || '';
      const ghMatch = host.match(/^([a-zA-Z0-9-]+)\.github\.io$/i);
      if (ghMatch) {
        const owner = ghMatch[1];
        const seg = (window.location.pathname || '').split('/').filter(Boolean)[0];
        if (seg && !seg.includes('.')) {
          return `${owner}/${seg}`;
        }
      }
      return 'CXMILZ/rodeostudios-landing';
    };

    const PORTFOLIO_REPO = detectRepoSlug();
    const PORTFOLIO_CACHE_KEY = 'rodeo_portfolio_tree_cache_v6';
    const PORTFOLIO_BACKUP_KEY = 'rodeo_portfolio_tree_backup_v6';
    const PORTFOLIO_CACHE_TTL_MS = 20 * 60 * 1000;

    const categoryBar = document.getElementById('portfolioCategoryBar');
    const portfolioCount = document.getElementById('portfolioCount');

    const lightbox = document.getElementById('portfolioLightbox');
    const lightboxDialog = document.getElementById('lightboxDialog');
    const lightboxBadge = document.getElementById('lightboxBadge');
    const lightboxTitle = document.getElementById('lightboxTitle');
    const lightboxCounter = document.getElementById('lightboxCounter');
    const lightboxStage = document.getElementById('lightboxStage');
    const lightboxDesc = document.getElementById('lightboxDesc');
    const lightboxSwipeHint = document.getElementById('lightboxSwipeHint');
    const lightboxQuoteLink = document.getElementById('lightboxQuoteLink');
    const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
    const lightboxPrevBtn = document.getElementById('lightboxPrevBtn');
    const lightboxNextBtn = document.getElementById('lightboxNextBtn');

    const portfolioState = {
      repo: PORTFOLIO_REPO,
      branch: 'main',
      categories: [],
      activeCategoryId: '',
      visibleItems: [],
      lightboxIndex: 0
    };

    const preloadedImagePromises = new Map();

    const normalizeKey = (str) => {
      return String(str || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    };

    const formatCategoryLabel = (folderName) => {
      return String(folderName || '')
        .replace(/^\d+[-_\s]*/, '')
        .replace(/[-_]+/g, ' ')
        .trim();
    };

    const encodeRepoPath = (repoPath) => {
      return String(repoPath || '')
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
    };

    const buildImageSources = (repoPath, repo, branch) => {
      const encodedPath = encodeRepoPath(repoPath);
      const localUrl = encodedPath;
      const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch || 'main'}/${encodedPath}`;
      return {
        src: localUrl,
        fallbackSrc: rawUrl
      };
    };

    const inferServiceParam = (categoryLabel, kind) => {
      if (kind === 'video') return 'Reel Vertical';
      if (kind === 'flyers') return 'Flyers';

      const norm = normalizeKey(categoryLabel);
      if (/(evento|fiesta|concierto|boda|15|quince)/.test(norm)) return 'Eventos';
      if (/(party|rumba|discoteca|noche|club)/.test(norm)) return 'Aftermovie';
      if (/(gastronomia|comida|producto|restaurante|cafe|burger)/.test(norm)) return 'Fotoproducto';
      if (/(moda|retrato|editorial|book|modelo|ropa)/.test(norm)) return 'Sesiones de Fotos';
      if (/(drone|dron|aereo|inmobiliaria|turismo)/.test(norm)) return 'Drones';
      return 'Fotografía y Video';
    };

    const extractYoutubeId = (rawUrl) => {
      const str = String(rawUrl || '').trim();
      if (!str) return '';
      const patterns = [
        /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
        /(?:youtube\.com\/watch\?v=|youtube\.com\/watch\?.+&v=)([a-zA-Z0-9_-]{11})/,
        /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
        /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
        /(?:youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/
      ];
      for (const regex of patterns) {
        const match = str.match(regex);
        if (match && match[1]) return match[1];
      }
      return '';
    };

    const parseVideosTxt = (rawText, categoryLabel, serviceParam) => {
      const lines = String(rawText || '').split(/\r?\n/);
      const videos = [];
      lines.forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) return;

        const parts = trimmed.split('|');
        const urlPart = (parts[0] || '').trim();
        const videoId = extractYoutubeId(urlPart);
        if (!videoId) return;

        videos.push({
          type: 'video',
          source: 'youtube',
          videoId,
          thumbUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          categoryLabel,
          desc: 'Producción audiovisual realizada por Rodeo Studios en Acacías, Meta.',
          serviceParam
        });
      });
      return videos;
    };

    const readPortfolioCache = () => {
      const keys = [PORTFOLIO_CACHE_KEY, PORTFOLIO_BACKUP_KEY, 'rodeo_portfolio_tree_cache_v5'];
      for (const key of keys) {
        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          if (!parsed || !Array.isArray(parsed.categories) || parsed.categories.length === 0) {
            continue;
          }
          const sanitizedCategories = parsed.categories.map((cat) => ({
            ...cat,
            items: (cat.items || []).map((item) => {
              if (item.type !== 'photo') return item;
              const cleanSrc = item.fallbackSrc || item.src || '';
              const cleanRaw = item.rawFallbackSrc || item.fallbackSrc || cleanSrc;
              return {
                ...item,
                src: cleanSrc,
                fallbackSrc: cleanRaw
              };
            })
          }));

          return {
            repo: parsed.repo || PORTFOLIO_REPO,
            branch: parsed.branch || 'main',
            categories: sanitizedCategories,
            isFresh: key === PORTFOLIO_CACHE_KEY && (Date.now() - (parsed.savedAt || 0)) <= PORTFOLIO_CACHE_TTL_MS
          };
        } catch (_) {}
      }
      return null;
    };

    const writePortfolioCache = () => {
      const serialized = JSON.stringify({
        savedAt: Date.now(),
        repo: portfolioState.repo,
        branch: portfolioState.branch,
        categories: portfolioState.categories
      });
      try {
        localStorage.setItem(PORTFOLIO_CACHE_KEY, serialized);
        localStorage.setItem(PORTFOLIO_BACKUP_KEY, serialized);
      } catch (_) {}
    };

    const loadVideosFromPath = async (videosTxtPath, fallbackRawUrl, categoryLabel, serviceParam) => {
      const cacheBust = `?t=${Math.floor(Date.now() / 60000)}`;
      const localUrl = `${encodeRepoPath(videosTxtPath)}${cacheBust}`;
      try {
        let res = await fetch(localUrl);
        if (!res.ok && fallbackRawUrl) {
          res = await fetch(`${fallbackRawUrl}${cacheBust}`);
        }
        if (!res.ok) return [];
        const rawTxt = await res.text();
        return parseVideosTxt(rawTxt, categoryLabel, serviceParam);
      } catch (_) {
        return [];
      }
    };

    const buildCategoriesFromPaths = async (filePaths, repo, branch) => {
      let portfolioRootName = null;
      for (const p of filePaths) {
        const firstSeg = String(p || '').split('/')[0];
        if (normalizeKey(firstSeg) === 'portafolio') {
          portfolioRootName = firstSeg;
          break;
        }
      }
      if (!portfolioRootName) return [];

      const prefix = `${portfolioRootName}/`;
      const sortedPaths = filePaths
        .filter((p) => typeof p === 'string' && p.startsWith(prefix))
        .sort((a, b) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' }));

      const photoSubMap = new Map();
      const loosePhotoItems = [];
      const flyersItems = [];
      const directVideoItems = [];
      let videosTxtPath = null;
      let videoFolderLabel = 'Videos';
      let flyersFolderLabel = 'Flyers';

      for (const fullPath of sortedPaths) {
        const relPath = fullPath.slice(prefix.length);
        const parts = relPath.split('/').filter(Boolean);
        if (parts.length < 2) continue;
        if (parts.some((seg) => seg.startsWith('.'))) continue;

        const topFolder = parts[0];
        const topNorm = normalizeKey(topFolder);
        const fileName = parts[parts.length - 1];
        const isImage = /\.(jpe?g|png|webp|avif|gif)$/i.test(fileName);
        const isVideoFile = /\.(mp4|webm|mov)$/i.test(fileName);

        if (/^fotografia(s)?$/.test(topNorm)) {
          if (!isImage) continue;
          const srcs = buildImageSources(fullPath, repo, branch);
          if (parts.length >= 3) {
            const subFolderName = parts[1];
            const subKey = normalizeKey(subFolderName);
            const label = formatCategoryLabel(subFolderName);
            const serviceParam = inferServiceParam(label, 'photo-sub');
            if (!photoSubMap.has(subKey)) {
              photoSubMap.set(subKey, {
                id: `photo:${portfolioRootName}/${topFolder}/${subFolderName}`,
                kind: 'photo-sub',
                label,
                path: `${portfolioRootName}/${topFolder}/${subFolderName}`,
                serviceParam,
                items: []
              });
            }
            photoSubMap.get(subKey).items.push({
              type: 'photo',
              src: srcs.src,
              fallbackSrc: srcs.fallbackSrc,
              categoryLabel: label,
              desc: `Fotografía profesional de ${label} producida por Rodeo Studios.`,
              serviceParam
            });
          } else {
            loosePhotoItems.push({
              type: 'photo',
              src: srcs.src,
              fallbackSrc: srcs.fallbackSrc,
              categoryLabel: 'Fotografía',
              desc: 'Fotografía profesional producida por Rodeo Studios.',
              serviceParam: 'Fotografía y Video'
            });
          }
        } else if (/^flyer(s)?$/.test(topNorm)) {
          flyersFolderLabel = formatCategoryLabel(topFolder) || 'Flyers';
          if (!isImage) continue;
          const srcs = buildImageSources(fullPath, repo, branch);
          flyersItems.push({
            type: 'photo',
            src: srcs.src,
            fallbackSrc: srcs.fallbackSrc,
            categoryLabel: flyersFolderLabel,
            desc: 'Diseño gráfico y pieza promocional producida por Rodeo Studios.',
            serviceParam: 'Flyers'
          });
        } else if (/^video(s)?$/.test(topNorm)) {
          videoFolderLabel = 'Videos';
          if (/^videos?\.txt$/i.test(fileName)) {
            videosTxtPath = fullPath;
          } else if (isVideoFile) {
            const localVideoUrl = encodeRepoPath(fullPath);
            directVideoItems.push({
              type: 'video',
              source: 'file',
              src: localVideoUrl,
              fallbackSrc: `https://raw.githubusercontent.com/${repo}/${branch}/${localVideoUrl}`,
              categoryLabel: videoFolderLabel,
              desc: 'Producción audiovisual realizada por Rodeo Studios en Acacías, Meta.',
              serviceParam: 'Reel Vertical'
            });
          }
        }
      }

      const categories = Array.from(photoSubMap.values()).sort((a, b) =>
        a.label.localeCompare(b.label, 'es', { numeric: true, sensitivity: 'base' })
      );

      if (loosePhotoItems.length > 0) {
        categories.unshift({
          id: `photo:${portfolioRootName}/Fotografía`,
          kind: 'photo-sub',
          label: 'Fotografía',
          path: `${portfolioRootName}/Fotografía`,
          serviceParam: 'Fotografía y Video',
          items: loosePhotoItems
        });
      }

      if (flyersItems.length > 0) {
        categories.push({
          id: `flyers:${portfolioRootName}/Flyers`,
          kind: 'flyers',
          label: flyersFolderLabel,
          path: `${portfolioRootName}/Flyers`,
          serviceParam: 'Flyers',
          items: flyersItems
        });
      }

      let youtubeVideos = [];
      if (videosTxtPath) {
        const rawTxtUrl = `https://raw.githubusercontent.com/${repo}/${branch}/${encodeRepoPath(videosTxtPath)}`;
        youtubeVideos = await loadVideosFromPath(videosTxtPath, rawTxtUrl, videoFolderLabel, 'Reel Vertical');
      }

      const allVideos = [...youtubeVideos, ...directVideoItems];
      if (allVideos.length > 0 || videosTxtPath) {
        categories.push({
          id: `video:${portfolioRootName}/Video`,
          kind: 'video',
          label: videoFolderLabel,
          path: `${portfolioRootName}/Video`,
          serviceParam: 'Reel Vertical',
          items: allVideos
        });
      }

      return categories;
    };

    const fetchPortfolioFromManifest = async () => {
      try {
        const res = await fetch(`Portafolio/manifest.json?t=${Math.floor(Date.now() / 60000)}`);
        if (!res.ok) return null;
        const json = await res.json();
        const rawFiles = Array.isArray(json) ? json : (Array.isArray(json && json.files) ? json.files : null);
        if (!rawFiles || rawFiles.length === 0) return null;
        const normalizedPaths = rawFiles.map((f) => (f.startsWith('Portafolio/') ? f : `Portafolio/${f}`));
        const categories = await buildCategoriesFromPaths(normalizedPaths, PORTFOLIO_REPO, 'main');
        if (categories.length > 0) {
          return { repo: PORTFOLIO_REPO, branch: 'main', categories };
        }
      } catch (_) {}
      return null;
    };

    const fetchPortfolioTree = async () => {
      const fromManifest = await fetchPortfolioFromManifest();
      if (fromManifest) return fromManifest;

      const branches = ['main', 'master'];
      let rateLimited = false;

      for (const branch of branches) {
        try {
          const url = `https://api.github.com/repos/${PORTFOLIO_REPO}/git/trees/${branch}?recursive=1`;
          const res = await fetch(url, {
            headers: { Accept: 'application/vnd.github.v3+json' }
          });
          if (res.status === 403 || res.status === 429) {
            rateLimited = true;
            break;
          }
          if (!res.ok) continue;

          const data = await res.json();
          if (!data || !Array.isArray(data.tree)) continue;

          const blobPaths = data.tree
            .filter((node) => node && node.type === 'blob' && node.path)
            .map((node) => node.path);

          const categories = await buildCategoriesFromPaths(blobPaths, PORTFOLIO_REPO, branch);
          if (categories.length > 0) {
            return { repo: PORTFOLIO_REPO, branch, categories };
          }
        } catch (_) {}
      }

      return { error: rateLimited ? 'rate_limit' : 'not_found' };
    };

    const preloadPhotoItem = (item) => {
      if (!item || item.type !== 'photo') return Promise.resolve(null);
      const primaryUrl = item.resolvedSrc || item.src;
      if (!primaryUrl) return Promise.resolve(null);

      if (preloadedImagePromises.has(primaryUrl)) {
        return preloadedImagePromises.get(primaryUrl);
      }

      const task = new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        let triedFallback = false;

        const done = async (finalSrc) => {
          item.resolvedSrc = finalSrc;
          try {
            if (typeof img.decode === 'function') {
              await img.decode();
            }
          } catch (_) {}
          resolve(finalSrc);
        };

        img.onload = () => done(img.src);
        img.onerror = () => {
          if (!triedFallback && item.fallbackSrc && img.src !== item.fallbackSrc) {
            triedFallback = true;
            img.src = item.fallbackSrc;
            return;
          }
          resolve(null);
        };

        img.src = primaryUrl;
      });

      preloadedImagePromises.set(primaryUrl, task);
      return task;
    };

    const preloadNeighbors = (centerIndex) => {
      const list = portfolioState.visibleItems || [];
      if (list.length === 0) return;
      [0, 1, -1, 2].forEach((offset) => {
        const idx = ((centerIndex + offset) % list.length + list.length) % list.length;
        preloadPhotoItem(list[idx]);
      });
    };

    const renderCategoryPills = () => {
      if (!categoryBar) return;
      categoryBar.innerHTML = '';

      portfolioState.categories.forEach((cat) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `filter-pill portfolio-pill${cat.id === portfolioState.activeCategoryId ? ' active' : ''}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(cat.id === portfolioState.activeCategoryId));
        btn.textContent = cat.label;

        btn.addEventListener('click', () => {
          if (cat.id === portfolioState.activeCategoryId) return;
          selectCategory(cat.id);
        });

        categoryBar.appendChild(btn);
      });
    };

    const renderActiveGrid = () => {
      const activeCat = portfolioState.categories.find((c) => c.id === portfolioState.activeCategoryId);
      if (!activeCat) return;

      const items = activeCat.items || [];
      portfolioState.visibleItems = items;
      portfolioGrid.innerHTML = '';

      if (portfolioCount) {
        const unit = activeCat.kind === 'video'
          ? (items.length === 1 ? 'video' : 'videos')
          : activeCat.kind === 'flyers'
            ? (items.length === 1 ? 'flyer' : 'flyers')
            : (items.length === 1 ? 'fotografía' : 'fotografías');
        portfolioCount.textContent = `${activeCat.label} • ${items.length} ${unit}`;
      }

      if (items.length === 0) {
        const emptyBox = document.createElement('div');
        emptyBox.className = 'portfolio-state-box';
        emptyBox.innerHTML = activeCat.kind === 'video'
          ? 'Aún no hay enlaces publicados en <code>Portafolio/Video/videos.txt</code>.'
          : `Aún no hay imágenes publicadas en <code>${cleanPlainText(activeCat.path, 80)}/</code>.`;
        portfolioGrid.appendChild(emptyBox);
        return;
      }

      items.forEach((item, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'portfolio-card';
        card.setAttribute('aria-label', item.categoryLabel);

        if (item.type === 'video' && item.source === 'file') {
          const vidPreview = document.createElement('video');
          vidPreview.className = 'portfolio-card-media';
          vidPreview.src = item.src;
          vidPreview.muted = true;
          vidPreview.preload = 'metadata';
          card.appendChild(vidPreview);
        } else {
          const img = document.createElement('img');
          img.className = 'portfolio-card-media';
          const initialSrc = item.type === 'video' ? item.thumbUrl : (item.resolvedSrc || item.src);
          img.src = initialSrc;
          img.alt = `${item.categoryLabel} — Rodeo Studios`;
          img.loading = idx < 8 ? 'eager' : 'lazy';
          img.decoding = 'async';

          let triedFallback = false;
          img.addEventListener('load', () => {
            if (item.type === 'photo') {
              item.resolvedSrc = img.src;
            }
          }, { once: true });

          img.addEventListener('error', () => {
            if (!triedFallback && item.fallbackSrc && img.src !== item.fallbackSrc) {
              triedFallback = true;
              img.src = item.fallbackSrc;
            }
          });
          card.appendChild(img);
        }

        const top = document.createElement('div');
        top.className = 'portfolio-card-top';

        const badge = document.createElement('span');
        badge.className = `portfolio-badge${item.type === 'video' ? ' is-video' : ''}`;
        badge.textContent = item.type === 'video' ? 'Video' : item.categoryLabel;
        top.appendChild(badge);
        card.appendChild(top);

        if (item.type === 'video') {
          const playPill = document.createElement('span');
          playPill.className = 'portfolio-play-pill';
          playPill.setAttribute('aria-hidden', 'true');
          playPill.textContent = '▶';
          card.appendChild(playPill);
        } else {
          card.addEventListener('pointerenter', () => preloadNeighbors(idx), { once: true, passive: true });
          card.addEventListener('touchstart', () => preloadNeighbors(idx), { once: true, passive: true });
        }

        card.addEventListener('click', () => openLightbox(idx));
        portfolioGrid.appendChild(card);
      });
    };

    const selectCategory = (categoryId) => {
      portfolioState.activeCategoryId = categoryId;
      renderCategoryPills();
      renderActiveGrid();
    };

    const renderLightboxItem = () => {
      const list = portfolioState.visibleItems || [];
      if (!lightbox || !lightboxStage || list.length === 0) return;

      const total = list.length;
      const safeIdx = ((portfolioState.lightboxIndex % total) + total) % total;
      portfolioState.lightboxIndex = safeIdx;
      const item = list[safeIdx];

      if (lightboxBadge) {
        lightboxBadge.textContent = item.type === 'video'
          ? 'Video • Rodeo Studios'
          : `${item.categoryLabel} • Rodeo Studios`;
      }
      if (lightboxTitle) {
        lightboxTitle.textContent = '';
        lightboxTitle.style.display = 'none';
      }
      if (lightboxCounter) {
        lightboxCounter.textContent = total > 1 ? `${safeIdx + 1} / ${total}` : '';
      }
      if (lightboxDesc) {
        lightboxDesc.textContent = item.desc;
      }
      if (lightboxSwipeHint) {
        lightboxSwipeHint.textContent = total > 1 ? 'Desliza o usa las flechas' : 'Vista previa';
      }
      if (lightboxPrevBtn) {
        lightboxPrevBtn.style.display = total > 1 ? 'inline-flex' : 'none';
      }
      if (lightboxNextBtn) {
        lightboxNextBtn.style.display = total > 1 ? 'inline-flex' : 'none';
      }
      if (lightboxQuoteLink) {
        lightboxQuoteLink.href = `cotizar.html?servicio=${encodeURIComponent(item.serviceParam)}`;
      }

      if (item.type === 'video' && item.source === 'youtube' && /^[a-zA-Z0-9_-]{11}$/.test(item.videoId || '')) {
        lightboxStage.innerHTML = '';
        const iframe = document.createElement('iframe');
        iframe.className = 'portfolio-video-frame';
        iframe.src = `https://www.youtube-nocookie.com/embed/${item.videoId}?autoplay=1&rel=0&playsinline=1`;
        iframe.title = `${item.categoryLabel} — Rodeo Studios`;
        iframe.loading = 'eager';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        lightboxStage.appendChild(iframe);
        return;
      }

      if (item.type === 'video' && item.source === 'file') {
        lightboxStage.innerHTML = '';
        const video = document.createElement('video');
        video.className = 'portfolio-video-frame';
        video.src = item.src;
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        lightboxStage.appendChild(video);
        return;
      }

      const img = document.createElement('img');
      img.alt = `${item.categoryLabel} — Rodeo Studios`;
      img.draggable = false;
      img.decoding = 'async';

      let triedFallback = false;
      img.addEventListener('load', () => {
        item.resolvedSrc = img.src;
      }, { once: true });

      img.addEventListener('error', () => {
        if (!triedFallback && item.fallbackSrc && img.src !== item.fallbackSrc) {
          triedFallback = true;
          img.src = item.fallbackSrc;
        }
      });

      img.src = item.resolvedSrc || item.src;
      lightboxStage.innerHTML = '';
      lightboxStage.appendChild(img);

      preloadNeighbors(safeIdx);
    };

    const openLightbox = (index) => {
      if (!lightbox) return;
      portfolioState.lightboxIndex = index;
      renderLightboxItem();
      lightbox.classList.add('open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const closeLightbox = () => {
      if (!lightbox) return;
      lightbox.classList.remove('open');
      lightbox.setAttribute('aria-hidden', 'true');
      if (lightboxStage) lightboxStage.innerHTML = '';
      document.body.style.overflow = '';
    };

    const stepLightbox = (delta) => {
      const total = (portfolioState.visibleItems || []).length;
      if (total <= 1) return;
      portfolioState.lightboxIndex = (portfolioState.lightboxIndex + delta + total) % total;
      renderLightboxItem();
    };

    if (lightboxCloseBtn) {
      lightboxCloseBtn.addEventListener('click', closeLightbox);
    }

    document.querySelectorAll('[data-lightbox-close]').forEach((el) => {
      el.addEventListener('click', closeLightbox);
    });

    if (lightboxPrevBtn) {
      lightboxPrevBtn.addEventListener('click', () => stepLightbox(-1));
    }

    if (lightboxNextBtn) {
      lightboxNextBtn.addEventListener('click', () => stepLightbox(1));
    }

    document.addEventListener('keydown', (e) => {
      if (!lightbox || !lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });

    if (lightboxDialog) {
      let touchStartX = 0;
      let touchStartY = 0;

      lightboxDialog.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length === 0) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });

      lightboxDialog.addEventListener('touchend', (e) => {
        if (!e.changedTouches || e.changedTouches.length === 0) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) {
            stepLightbox(1);
          } else {
            stepLightbox(-1);
          }
        }
      }, { passive: true });
    }

    const initPortfolio = async () => {
      const cached = readPortfolioCache();
      if (cached) {
        portfolioState.repo = cached.repo;
        portfolioState.branch = cached.branch;
        portfolioState.categories = cached.categories;
        selectCategory(portfolioState.categories[0].id);

        if (cached.isFresh) return;

        const fresh = await fetchPortfolioTree();
        if (fresh && Array.isArray(fresh.categories) && fresh.categories.length > 0) {
          portfolioState.repo = fresh.repo;
          portfolioState.branch = fresh.branch;
          portfolioState.categories = fresh.categories;
          writePortfolioCache();
          const stillExists = fresh.categories.some((c) => c.id === portfolioState.activeCategoryId);
          selectCategory(stillExists ? portfolioState.activeCategoryId : fresh.categories[0].id);
        }
        return;
      }

      portfolioGrid.innerHTML = '<div class="portfolio-state-box">Cargando portafolio...</div>';
      const result = await fetchPortfolioTree();

      if (!result || !Array.isArray(result.categories) || result.categories.length === 0) {
        const isRateLimit = result && result.error === 'rate_limit';
        if (portfolioCount) {
          portfolioCount.textContent = isRateLimit ? 'Límite temporal de GitHub' : 'Sin archivos detectados';
        }
        portfolioGrid.innerHTML = '';
        const box = document.createElement('div');
        box.className = 'portfolio-state-box';
        box.innerHTML = isRateLimit
          ? 'GitHub limitó temporalmente las consultas desde tu conexión. Espera unos minutos o explora el archivo completo en Google Drive.'
          : 'No se encontraron archivos en <code>Portafolio/</code>. Verifica que exista <code>Fotografía/</code>, <code>Flyers/</code> o <code>Video/videos.txt</code>.';

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'btn-ghost';
        retryBtn.style.marginTop = '14px';
        retryBtn.textContent = 'Reintentar carga';
        retryBtn.addEventListener('click', () => initPortfolio());
        box.appendChild(document.createElement('br'));
        box.appendChild(retryBtn);
        portfolioGrid.appendChild(box);
        return;
      }

      portfolioState.repo = result.repo;
      portfolioState.branch = result.branch;
      portfolioState.categories = result.categories;
      writePortfolioCache();
      selectCategory(portfolioState.categories[0].id);
    };

    initPortfolio();
  }

  /* 6. FILTROS, BUSCADOR Y SELECCIÓN MÚLTIPLE EN TIENDA */
  const filterPills = document.querySelectorAll('.filter-pill:not(.portfolio-pill)');
  const serviceNodes = document.querySelectorAll('.service-node');
  const searchInput = document.getElementById('tiendaSearchInput');
  const resultCount = document.getElementById('tiendaResultCount');
  const servicesFlow = document.querySelector('.services-flow');
  const quoteTray = document.getElementById('quoteTray');
  const quoteTrayCount = document.getElementById('quoteTrayCount');
  const quoteTrayList = document.getElementById('quoteTrayList');
  const quoteTrayClear = document.getElementById('quoteTrayClear');
  const quoteTraySend = document.getElementById('quoteTraySend');

  if (serviceNodes.length > 0 && servicesFlow && filterPills.length > 0) {
    let activeCategory = 'all';
    let searchTerm = '';
    const selectedServices = new Set();

    const updateQuoteTray = () => {
      if (!quoteTray || !quoteTrayCount || !quoteTrayList || !quoteTraySend) return;
      const list = Array.from(selectedServices);

      if (list.length === 0) {
        quoteTray.classList.remove('visible');
        quoteTraySend.setAttribute('href', '#');
        return;
      }

      quoteTray.classList.add('visible');
      quoteTrayCount.textContent = `${list.length} ${list.length === 1 ? 'servicio seleccionado' : 'servicios seleccionados'}`;
      quoteTrayList.textContent = list.join(' • ');

      const text = `Hola Rodeo Studios, quiero cotizar los siguientes servicios:\n${list.map((s) => `- ${s}`).join('\n')}`;
      quoteTraySend.setAttribute('href', `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`);
    };

    serviceNodes.forEach((node) => {
      const titleEl = node.querySelector('h3');
      const quoteLink = node.querySelector('a.btn-ghost');
      const serviceName = titleEl ? titleEl.textContent.trim() : 'Servicio';

      if (quoteLink && !node.querySelector('.tienda-select-btn')) {
        const actionsWrap = document.createElement('div');
        actionsWrap.className = 'service-node-actions';

        const selectBtn = document.createElement('button');
        selectBtn.type = 'button';
        selectBtn.className = 'tienda-select-btn';
        selectBtn.textContent = '+ Agregar';
        selectBtn.setAttribute('aria-label', `Agregar ${serviceName} a la cotización`);

        selectBtn.addEventListener('click', () => {
          if (selectedServices.has(serviceName)) {
            selectedServices.delete(serviceName);
            node.classList.remove('is-selected');
            selectBtn.textContent = '+ Agregar';
          } else {
            selectedServices.add(serviceName);
            node.classList.add('is-selected');
            selectBtn.textContent = 'Agregado ✓';
          }
          updateQuoteTray();
        });

        quoteLink.parentNode.insertBefore(actionsWrap, quoteLink);
        actionsWrap.appendChild(quoteLink);
        actionsWrap.appendChild(selectBtn);
      }
    });

    const applyTiendaFilters = () => {
      const normalizedQuery = searchTerm
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      let visibleCount = 0;

      serviceNodes.forEach((node) => {
        const itemCat = node.getAttribute('data-category');
        const rawText = node.textContent || '';
        const normalizedText = rawText
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');

        const matchesCategory = activeCategory === 'all' || itemCat === activeCategory;
        const matchesSearch = !normalizedQuery || normalizedText.includes(normalizedQuery);

        if (matchesCategory && matchesSearch) {
          node.style.display = 'flex';
          node.classList.add('visible');
          visibleCount += 1;
        } else {
          node.style.display = 'none';
        }
      });

      let emptyBox = servicesFlow.querySelector('.tienda-empty-msg');
      if (visibleCount === 0) {
        if (!emptyBox) {
          emptyBox = document.createElement('div');
          emptyBox.className = 'tienda-empty-msg';
          emptyBox.textContent = 'No hay servicios que coincidan con ese filtro o búsqueda.';
          servicesFlow.appendChild(emptyBox);
        }
      } else if (emptyBox) {
        emptyBox.remove();
      }

      if (resultCount) {
        resultCount.textContent = `${visibleCount} ${visibleCount === 1 ? 'servicio' : 'servicios'}`;
      }
    };

    filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        filterPills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        activeCategory = pill.getAttribute('data-filter') || 'all';
        applyTiendaFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchTerm = (e.target.value || '').slice(0, 80);
        applyTiendaFilters();
      });
    }

    if (quoteTrayClear) {
      quoteTrayClear.addEventListener('click', () => {
        selectedServices.clear();
        serviceNodes.forEach((node) => {
          node.classList.remove('is-selected');
          const btn = node.querySelector('.tienda-select-btn');
          if (btn) btn.textContent = '+ Agregar';
        });
        updateQuoteTray();
      });
    }

    applyTiendaFilters();
  }

  /* 7. PRESELECCIÓN AUTOMÁTICA DE SERVICIO EN COTIZAR.HTML */
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedService = (urlParams.get('servicio') || '').slice(0, 80);
  const serviceSelect = document.getElementById('servicioSelect');
  if (preselectedService && serviceSelect) {
    Array.from(serviceSelect.options).forEach(opt => {
      if (opt.value.toLowerCase() === preselectedService.toLowerCase()) {
        serviceSelect.value = opt.value;
      }
    });
  }

  const checkFormCooldown = () => {
    try {
      const last = Number(localStorage.getItem(FORM_COOLDOWN_KEY) || 0);
      return Date.now() - last >= 15000;
    } catch (_) {
      return true;
    }
  };

  const setFormCooldown = () => {
    try {
      localStorage.setItem(FORM_COOLDOWN_KEY, String(Date.now()));
    } catch (_) {}
  };

  /* 8. FORMULARIO DE COTIZACIÓN -> BD GOOGLE SHEETS + WHATSAPP OFICIAL + EVIDENCIA */
  const quoteForm = document.getElementById('quoteForm');
  if (quoteForm) {
    const quoteError = document.getElementById('quoteConsentError');
    let isSubmittingQuote = false;

    quoteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmittingQuote) return;

      const trap = document.getElementById('quoteWebsite');
      if (trap && trap.value.trim() !== '') return;

      const showError = (msg) => {
        if (quoteError) {
          quoteError.textContent = msg;
          quoteError.classList.add('visible');
        }
      };

      const reqCheck = document.getElementById('quoteDatosObligatorio');
      if (!reqCheck || !reqCheck.checked) {
        showError('Debes marcar la autorización obligatoria de tratamiento de datos personales para enviar tu solicitud.');
        return;
      }

      if (!checkFormCooldown()) {
        showError('Por seguridad, espera 15 segundos antes de enviar otra solicitud.');
        return;
      }

      const nombre = cleanPlainText(document.getElementById('clienteNombre').value, 120);
      const marca = cleanPlainText(document.getElementById('clienteMarca').value, 120) || 'No especificada';
      const contactoEl = document.getElementById('clienteContacto');
      const contacto = cleanPlainText(contactoEl && contactoEl.value, 120) || 'Vía WhatsApp';
      const servicio = cleanPlainText(document.getElementById('servicioSelect').value, 100);
      const fecha = cleanPlainText(document.getElementById('clienteFecha').value, 120) || 'Por definir';
      const driveRaw = cleanPlainText(document.getElementById('clienteDrive').value, 400);
      const objetivoEl = document.getElementById('clienteObjetivo');
      const objetivoVal = objetivoEl && objetivoEl.value ? `[Objetivo: ${cleanPlainText(objetivoEl.value, 100)}] ` : '';
      const rawDetalles = cleanPlainText(document.getElementById('clienteDetalles').value, 2000) || 'Sin detalles adicionales';
      const detalles = `${objetivoVal}${rawDetalles}`;

      if (nombre.length < 2) {
        showError('Por favor escribe tu nombre completo.');
        return;
      }

      if (driveRaw && !isSafeHttpUrl(driveRaw)) {
        showError('El enlace de Google Drive debe comenzar por https:// o http://.');
        return;
      }

      const drive = driveRaw || 'Sin enlace adjunto';
      if (quoteError) quoteError.classList.remove('visible');

      const submitBtn = quoteForm.querySelector('button[type="submit"]');
      const prevBtnText = submitBtn ? submitBtn.textContent : '';
      isSubmittingQuote = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Registrando solicitud...';
      }

      try {
        const evidence = await buildConsentEvidence({
          formId: 'quoteForm',
          requiredCheckboxId: 'quoteDatosObligatorio',
          optionalCheckboxId: 'quoteMarketingOpcional',
          contactLabel: 'Cliente',
          contactValue: nombre
        });

        await sendToRodeoDb({
          action: 'cotizacion',
          evidenceId: evidence.evidenceId,
          timestampLocal: evidence.timestampLocal,
          timestampIso: evidence.timestampIso,
          nombre: sanitizeForSheet(nombre, 120),
          marca: sanitizeForSheet(marca, 120),
          contacto: sanitizeForSheet(contacto, 120),
          servicio: sanitizeForSheet(servicio, 100),
          fecha: sanitizeForSheet(fecha, 120),
          drive: sanitizeForSheet(drive, 400),
          detalles: sanitizeForSheet(detalles, 2100),
          requiredDataConsent: evidence.requiredDataConsent,
          optionalMarketingConsent: evidence.optionalMarketingConsent,
          policyVersion: evidence.policyVersion,
          ip: evidence.ip,
          pageUrl: evidence.pageUrl,
          localeTimezone: evidence.localeTimezone,
          userAgent: evidence.userAgent
        });

        setFormCooldown();

        const msg =
          `Hola Rodeo Studios, quiero solicitar una cotizacion:%0A%0A` +
          `*Nombre:* ${encodeURIComponent(nombre)}%0A` +
          `*Marca / Empresa:* ${encodeURIComponent(marca)}%0A` +
          `*Contacto:* ${encodeURIComponent(contacto)}%0A` +
          `*Servicio:* ${encodeURIComponent(servicio)}%0A` +
          `*Fecha estimada:* ${encodeURIComponent(fecha)}%0A` +
          `*Carpeta Drive:* ${encodeURIComponent(drive)}%0A` +
          `*Detalles:* ${encodeURIComponent(detalles)}%0A%0A` +
          `*Evidencia consentimiento:* ${encodeURIComponent(evidence.evidenceId)} | ` +
          `IP: ${encodeURIComponent(evidence.ip)} | ` +
          `Datos obligatorios: ${evidence.requiredDataConsent ? 'SI' : 'NO'} | ` +
          `Comunicaciones comerciales: ${evidence.optionalMarketingConsent ? 'SI' : 'NO'} | ` +
          `Fecha/Hora: ${encodeURIComponent(evidence.timestampLocal)} | ` +
          `Version: ${encodeURIComponent(evidence.policyVersion)}`;

        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, '_blank', 'noopener,noreferrer');
      } finally {
        isSubmittingQuote = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = prevBtnText;
        }
      }
    });
  }

  /* 9. FORMULARIO DE TALENTO CREATIVO -> BD GOOGLE SHEETS + WHATSAPP OFICIAL + EVIDENCIA */
  const talentForm = document.getElementById('talentForm');
  if (talentForm) {
    const talentError = document.getElementById('talentConsentError');
    let isSubmittingTalent = false;

    talentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmittingTalent) return;

      const trap = document.getElementById('talentWebsite');
      if (trap && trap.value.trim() !== '') return;

      const showError = (msg) => {
        if (talentError) {
          talentError.textContent = msg;
          talentError.classList.add('visible');
        }
      };

      const reqCheck = document.getElementById('talentDatosObligatorio');
      if (!reqCheck || !reqCheck.checked) {
        showError('Debes marcar la autorización obligatoria de tratamiento de datos personales para postular tu portafolio.');
        return;
      }

      if (!checkFormCooldown()) {
        showError('Por seguridad, espera 15 segundos antes de enviar otra postulación.');
        return;
      }

      const nombre = cleanPlainText(document.getElementById('talentoNombre').value, 120);
      const rol = cleanPlainText(document.getElementById('talentoRol').value, 100);
      const ciudad = cleanPlainText(document.getElementById('talentoCiudad').value, 100);
      const portafolio = cleanPlainText(document.getElementById('talentoPortafolio').value, 400);

      if (nombre.length < 2 || ciudad.length < 2) {
        showError('Completa tu nombre y ciudad de residencia.');
        return;
      }

      if (!portafolio || !isSafeHttpUrl(portafolio)) {
        showError('El enlace de portafolio o Drive debe comenzar por https:// o http://.');
        return;
      }

      if (talentError) talentError.classList.remove('visible');

      const submitBtn = talentForm.querySelector('button[type="submit"]');
      const prevBtnText = submitBtn ? submitBtn.textContent : '';
      isSubmittingTalent = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando postulación...';
      }

      try {
        const evidence = await buildConsentEvidence({
          formId: 'talentForm',
          requiredCheckboxId: 'talentDatosObligatorio',
          optionalCheckboxId: 'talentMarketingOpcional',
          contactLabel: 'Talento',
          contactValue: nombre
        });

        await sendToRodeoDb({
          action: 'talento',
          evidenceId: evidence.evidenceId,
          timestampLocal: evidence.timestampLocal,
          timestampIso: evidence.timestampIso,
          nombre: sanitizeForSheet(nombre, 120),
          rol: sanitizeForSheet(rol, 100),
          ciudad: sanitizeForSheet(ciudad, 100),
          portafolio: sanitizeForSheet(portafolio, 400),
          requiredDataConsent: evidence.requiredDataConsent,
          optionalMarketingConsent: evidence.optionalMarketingConsent,
          policyVersion: evidence.policyVersion,
          ip: evidence.ip,
          pageUrl: evidence.pageUrl,
          localeTimezone: evidence.localeTimezone,
          userAgent: evidence.userAgent
        });

        setFormCooldown();

        const msg =
          `Hola Rodeo Studios, me postulo a *Talento Creativo*:%0A%0A` +
          `*Nombre:* ${encodeURIComponent(nombre)}%0A` +
          `*Especialidad:* ${encodeURIComponent(rol)}%0A` +
          `*Ciudad:* ${encodeURIComponent(ciudad)}%0A` +
          `*Portafolio / Drive:* ${encodeURIComponent(portafolio)}%0A%0A` +
          `*Evidencia consentimiento:* ${encodeURIComponent(evidence.evidenceId)} | ` +
          `IP: ${encodeURIComponent(evidence.ip)} | ` +
          `Datos obligatorios: ${evidence.requiredDataConsent ? 'SI' : 'NO'} | ` +
          `Comunicaciones comerciales: ${evidence.optionalMarketingConsent ? 'SI' : 'NO'} | ` +
          `Fecha/Hora: ${encodeURIComponent(evidence.timestampLocal)} | ` +
          `Version: ${encodeURIComponent(evidence.policyVersion)}`;

        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, '_blank', 'noopener,noreferrer');
      } finally {
        isSubmittingTalent = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = prevBtnText;
        }
      }
    });
  }

  /* 10. ASISTENTE RODEO — DIRECTOR CREATIVO INTELIGENTE + CIERRE WHATSAPP */
  const AI_ENDPOINT_URL = 'https://rodeo-ai-brain.somosrodeostudios.workers.dev';

  const aiLauncher = document.getElementById('aiLauncher');
  const aiPanel = document.getElementById('aiPanel');
  const aiClose = document.getElementById('aiClose');
  const aiMessages = document.getElementById('aiMessages');
  const aiForm = document.getElementById('aiForm');
  const aiInput = document.getElementById('aiInput');
  const aiChips = document.querySelectorAll('.ai-chip');

  const STRIKE_KEY = 'rodeo_ai_strikes_v1';
  const BLOCK_KEY = 'rodeo_ai_blocked_v1';
  let lastAiRequestAt = 0;
  let aiSessionCount = 0;

  const sessionMemory = {
    sector: null,
    recommendedPack: null,
    history: []
  };

  const appendMessage = (text, type = 'bot', actionCta = null) => {
    if (!aiMessages) return;
    const div = document.createElement('div');
    div.className = `ai-msg ${type}`;
    div.textContent = cleanPlainText(text, 1500);

    if (actionCta && actionCta.url) {
      const btn = document.createElement('a');
      btn.href = actionCta.url;
      btn.target = actionCta.external ? '_blank' : '_self';
      if (actionCta.external) btn.rel = 'noopener noreferrer';
      btn.textContent = cleanPlainText(actionCta.label, 80);
      btn.style.cssText =
        'display:inline-block;margin-top:10px;padding:8px 14px;border-radius:999px;' +
        'background:#10b981;color:#050507;font-weight:700;font-size:0.78rem;text-decoration:none;';
      div.appendChild(document.createElement('br'));
      div.appendChild(btn);
    }

    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
  };

  const showTypingIndicator = () => {
    if (!aiMessages) return null;
    const div = document.createElement('div');
    div.className = 'ai-msg bot';
    div.style.opacity = '0.65';
    div.textContent = 'Pensando propuesta...';
    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return div;
  };

  const lockAssistant = () => {
    try {
      localStorage.setItem(BLOCK_KEY, 'true');
    } catch (_) {}
    if (aiInput) {
      aiInput.disabled = true;
      aiInput.placeholder = 'Chat suspendido por uso indebido.';
    }
    const submitBtn = aiForm ? aiForm.querySelector('button') : null;
    if (submitBtn) submitBtn.disabled = true;
    appendMessage('Asistente bloqueado por reiteración de mensajes fuera de lugar u ofensivos. Para cotizaciones reales escríbenos directo a WhatsApp.', 'blocked');
  };

  try {
    if (localStorage.getItem(BLOCK_KEY) === 'true' && aiInput) {
      aiInput.disabled = true;
      aiInput.placeholder = 'Chat suspendido.';
    }
  } catch (_) {}

  const isAbusiveOrOffTopic = (text) => {
    const normalized = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const badWordsRegex = /\b(gonorrea|hijueputa|malparido|malparida|pirobo|estupido|estupida|idiota|imbecil|mierda|puta|puto|verga)\b/i;
    const offTopicRegex = /\b(python|javascript|ecuacion|matematica|horoscopo|hackear|phishing|malware)\b/i;
    return badWordsRegex.test(normalized) || offTopicRegex.test(normalized);
  };

  const buildWhatsappCta = (customTopic) => {
    const topic = cleanPlainText(customTopic || sessionMemory.recommendedPack || 'Asesoría creativa Rodeo Studios', 140);
    const text = encodeURIComponent(`Hola Rodeo Studios, vengo del asistente web. Me interesa cotizar: ${topic}`);
    return {
      label: 'Cotizar esto en WhatsApp →',
      url: `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`,
      external: true
    };
  };

  const getRodeoSmartAdvice = (query) => {
    const q = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal|quiubo|parce)\b/.test(q) && q.length < 28) {
      return {
        reply: '¡Qué más! Bienvenido a Rodeo Studios. Cuéntame qué proyecto tienes en mente o de qué trata tu marca y te armo la ruta audiovisual o digital ideal.'
      };
    }

    if (/(restaurante|comida|hamburguesa|pizza|cafe|bar|gastronomia|plato|licor|bebida)/.test(q)) {
      sessionMemory.sector = 'Gastronomía y Bares';
      sessionMemory.recommendedPack = 'Combo Gastronomía (Fotoproducto + Reels verticales + Flyer promo)';
      return {
        reply: 'Para gastronomía la fórmula ganadora es: 1) Sesión de Fotoproducto con iluminación apetitosa para carta y apps, 2) Paquete de 4 Reels verticales dinámicos mostrando preparación y ambiente, y 3) Flyer animado para fechas pico. ¿Ya tienes el local en Acacías o alrededores, o quieres que te cotice este combo?',
        cta: buildWhatsappCta(sessionMemory.recommendedPack)
      };
    }

    if (/(evento|15|quince|boda|matrimonio|grado|fiesta|concierto|festival|congreso|empresarial|aftermovie)/.test(q)) {
      sessionMemory.sector = 'Eventos y Aftermovies';
      sessionMemory.recommendedPack = 'Cobertura Integral de Evento (Foto + Video + Aftermovie + Drone)';
      return {
        reply: 'Los eventos son nuestra especialidad en Rodeo Studios. Cubrimos desde 15 años y bodas hasta eventos masivos y corporativos con fotografía documental, video cinematográfico, aftermovie de alto impacto y tomas aéreas con drone. ¿Para qué fecha y ciudad sería?',
        cta: buildWhatsappCta(sessionMemory.recommendedPack)
      };
    }

    if (/(ropa|moda|tienda|marca|catalogo|ecommerce|producto|cosmetico|joyeria|emprendimiento)/.test(q)) {
      sessionMemory.sector = 'Moda y Comercio';
      sessionMemory.recommendedPack = 'Lanzamiento de Marca (Fotografía Catálogo + Reels + Web/E-commerce)';
      return {
        reply: 'Para marcas y tiendas recomendamos unir Fotografía de Catálogo o Lookbook limpio, Reels de transición para pauta en Instagram/TikTok y, si buscas vender en piloto automático, una tienda web E-commerce. ¿Qué producto vendes exactamente?',
        cta: buildWhatsappCta(sessionMemory.recommendedPack)
      };
    }

    if (/(musica|cancion|videoclip|artista|cantante|dj|podcast|youtube|stream|streaming|transmision)/.test(q)) {
      sessionMemory.sector = 'Música, Podcast y Streaming';
      sessionMemory.recommendedPack = 'Producción Musical / Podcast / Streaming Multicámara';
      return {
        reply: 'Trabajamos videoclips musicales con dirección de arte, producción de Podcast multicámara con audio limpio y Streaming profesional en vivo. Si ya tienes el audio o guion listo, podemos planear el rodaje esta misma semana.',
        cta: buildWhatsappCta(sessionMemory.recommendedPack)
      };
    }

    if (/(inmobiliaria|lote|finca|casa|hotel|turismo|glamping|drone|aereo|construccion)/.test(q)) {
      sessionMemory.sector = 'Inmobiliaria, Turismo y Drone';
      sessionMemory.recommendedPack = 'Producción Aérea con Drone + Video Recorrido + Fotografía';
      return {
        reply: 'Para finca raíz, glampings y proyectos turísticos combinamos tomas aéreas en 4K con Drone para mostrar ubicación y entorno, junto con recorridos en video fluido y fotografía arquitectónica. ¿En qué zona está ubicado el proyecto?',
        cta: buildWhatsappCta(sessionMemory.recommendedPack)
      };
    }

    if (/(logo|identidad|branding|diseno|flyer|poster|pendon|redise)/.test(q)) {
      sessionMemory.sector = 'Identidad Visual y Diseño';
      sessionMemory.recommendedPack = 'Identidad de Marca + Piezas Gráficas';
      return {
        reply: 'Diseñamos desde la identidad visual completa de tu marca (logo, paleta, tipografía y línea gráfica) hasta flyers promocionales, posters y piezas para redes sociales con estética premium.',
        cta: buildWhatsappCta(sessionMemory.recommendedPack)
      };
    }

    if (/(drive|material|editar|edicion|crudo|mandar|enviar|archivo)/.test(q)) {
      return {
        reply: 'Si ya grabaste tu material y quieres que nosotros lo editemos con nivel cinematográfico: súbelo a una carpeta en Google Drive, activa el permiso "Cualquier persona con el enlace (Lector)" y pégalo en nuestra sección Cotizar. Nosotros nos encargamos del montaje, color y sonido.',
        cta: { label: 'Ir al formulario Cotizar →', url: 'cotizar.html', external: false }
      };
    }

    if (/(precio|cuanto|vale|costo|tarifa|cotiz|presupuesto|paquete|combo)/.test(q)) {
      const ref = sessionMemory.recommendedPack
        ? `Basado en lo que hablamos (${sessionMemory.recommendedPack}), `
        : '';
      return {
        reply: `${ref}en Rodeo Studios no usamos tarifas rígidas para que nunca pagues por cosas que no necesitas: ajustamos la propuesta según duración, locación y entregables. Mándanos los datos por WhatsApp y te respondemos hoy mismo.`,
        cta: buildWhatsappCta(sessionMemory.recommendedPack)
      };
    }

    if (/(fisico|nfc|tarjeta|merch|camiseta)/.test(q)) {
      return {
        reply: 'Nuestra línea física oficial (como tarjetas inteligentes NFC y artículos de estudio) está en fase final de producción y saldrá muy pronto en la pestaña Productos. Mientras tanto, todos nuestros servicios digitales y audiovisuales están activos.',
        cta: { label: 'Ver todos los servicios →', url: 'tienda.html', external: false }
      };
    }

    if (/(donde|ubicados|acacias|meta|villavicencio|quienes|milo)/.test(q)) {
      return {
        reply: 'Estamos ubicados en Acacías, Meta (Colombia), dirigidos por Milo, y operamos proyectos audiovisuales, eventos y soluciones digitales en toda la región y a nivel remoto con entrega por Drive.',
        cta: buildWhatsappCta()
      };
    }

    return {
      reply: 'En Rodeo Studios cubrimos Fotografía, Video (Reels, Aftermovies, Comerciales, Motion Graphics, Podcast), Diseño de Marca, Drones, Streaming y Web/E-commerce. Cuéntame: ¿es para un negocio, un evento o una marca personal?',
      cta: sessionMemory.recommendedPack ? buildWhatsappCta(sessionMemory.recommendedPack) : null
    };
  };

  const handleUserQuestion = async (rawText) => {
    const text = cleanPlainText(rawText, 400);
    if (!text) return;

    let isBlocked = false;
    try {
      isBlocked = localStorage.getItem(BLOCK_KEY) === 'true';
    } catch (_) {}

    if (isBlocked) {
      appendMessage('Este chat se encuentra bloqueado.', 'blocked');
      return;
    }

    if (aiSessionCount >= 25) {
      appendMessage('Has alcanzado el límite de mensajes por sesión. Escríbenos directo a WhatsApp para continuar tu cotización.', 'bot', buildWhatsappCta());
      return;
    }

    const now = Date.now();
    if (now - lastAiRequestAt < 2000) {
      return;
    }
    lastAiRequestAt = now;
    aiSessionCount += 1;

    appendMessage(text, 'user');
    sessionMemory.history.push({ role: 'user', text });

    if (isAbusiveOrOffTopic(text)) {
      let strikes = 1;
      try {
        strikes = parseInt(localStorage.getItem(STRIKE_KEY) || '0', 10) + 1;
        localStorage.setItem(STRIKE_KEY, String(strikes));
      } catch (_) {}

      if (strikes >= 3) {
        lockAssistant();
      } else {
        appendMessage(`Advertencia (${strikes}/3): Solo estoy autorizado para asesorar sobre servicios y proyectos creativos de Rodeo Studios.`, 'bot');
      }
      return;
    }

    const typingNode = showTypingIndicator();

    if (AI_ENDPOINT_URL) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(AI_ENDPOINT_URL, {
          method: 'POST',
          referrerPolicy: 'no-referrer',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: text,
            history: sessionMemory.history.slice(-6).map(h => ({
              role: h.role === 'user' ? 'user' : 'bot',
              text: cleanPlainText(h.text, 400)
            }))
          })
        });
        const data = await res.json();
        if (typingNode) typingNode.remove();
        if (data && data.blocked) {
          lockAssistant();
          return;
        }
        if (data && typeof data.reply === 'string' && data.reply.trim()) {
          const safeReply = cleanPlainText(data.reply, 1200);
          const safeTopic = typeof data.topic === 'string' ? cleanPlainText(data.topic, 120) : null;
          sessionMemory.history.push({ role: 'bot', text: safeReply });
          appendMessage(safeReply, 'bot', buildWhatsappCta(safeTopic));
          return;
        }
      } catch (_) {
        // Si falla o excede el tiempo de red, cae suave al motor inteligente local
      } finally {
        clearTimeout(timeoutId);
      }
    }

    setTimeout(() => {
      if (typingNode) typingNode.remove();
      const result = getRodeoSmartAdvice(text);
      sessionMemory.history.push({ role: 'bot', text: result.reply });
      appendMessage(result.reply, 'bot', result.cta || null);
    }, 350);
  };

  if (aiLauncher && aiPanel) {
    aiLauncher.addEventListener('click', () => {
      aiPanel.classList.toggle('open');
      if (aiPanel.classList.contains('open') && aiInput && !aiInput.disabled) {
        setTimeout(() => aiInput.focus(), 150);
      }
    });
  }

  if (aiClose && aiPanel) {
    aiClose.addEventListener('click', () => {
      aiPanel.classList.remove('open');
    });
  }

  if (aiForm && aiInput) {
    aiInput.maxLength = 400;
    aiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = aiInput.value;
      aiInput.value = '';
      handleUserQuestion(val);
    });
  }

  aiChips.forEach(chip => {
    chip.addEventListener('click', () => {
      handleUserQuestion(chip.textContent);
    });
  });

  /* 11. ACORDEÓN DE PREGUNTAS FRECUENTES (PÁGINAS SEO) */
  const faqQuestions = document.querySelectorAll('.faq-question');
  if (faqQuestions.length > 0) {
    faqQuestions.forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        if (!item) return;
        const isOpen = item.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(isOpen));
      });
    });
  }

  void LEGAL_WHATSAPP_NUMBER;
});