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
      document.documentElement.style.display = 'none';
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

    // Guardar en localStorage solo el comprobante mínimo (sin exponer IP ni PII sensible en disco local)
    try {
      const existing = JSON.parse(localStorage.getItem(EVIDENCE_STORAGE_KEY) || '[]');
      existing.push({
        evidenceId: record.evidenceId,
        formId: record.formId,
        policyVersion: record.policyVersion,
        timestampIso: record.timestampIso
      });
      localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(existing.slice(-50)));
    } catch (_) {
      // Ignorar errores de almacenamiento local
    }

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
    } catch (_) {
      // No bloquear apertura de WhatsApp si hay fallo puntual de red
    }
  };

  /* 1. PRELOADER INSTANTÁNEO */
  const preloader = document.getElementById('preloader');
  if (preloader) {
    preloader.classList.add('hidden');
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

  /* 5E. PORTAFOLIO CURADO (6 SHORTS + 20 FOTOS EN ORDEN EXACTO + LIGHTBOX) */
  const portfolioGrid = document.getElementById('portfolioGrid');
  if (portfolioGrid) {
    const PORTFOLIO_ITEMS = [
      {
        type: 'video',
        categories: ['video', 'eventos'],
        videoId: 't3x9dENgbqg',
        client: 'Boiler',
        title: 'Aftermovie Boiler',
        desc: 'Aftermovie oficial con ritmo nocturno, iluminación de club y montaje dinámico producido por Rodeo Studios.',
        serviceParam: 'Aftermovie'
      },
      {
        type: 'video',
        categories: ['video', 'eventos'],
        videoId: '2ykmKJYAQY8',
        client: 'Evento Social',
        title: 'Pool Party Aftermovie',
        desc: 'Cobertura audiovisual de Pool Party con tomas dinámica y diseño sonoro.',
        serviceParam: 'Aftermovie'
      },
      {
        type: 'video',
        categories: ['video'],
        videoId: '1hmSt3ti0y8',
        client: 'Verdecielo',
        title: 'Proyecto Inmobiliario Verdecielo',
        desc: 'Pieza audiovisual comercial para el sector inmobiliario enfocada en locación, entorno y proyección de marca.',
        serviceParam: 'Video Comercial'
      },
      {
        type: 'video',
        categories: ['video'],
        videoId: '20TmHIega9Y',
        client: 'Mirador Llanero',
        title: 'Proyecto Inmobiliario Mirador Llanero',
        desc: 'Video comercial vertical para bienes raíces diseñado para pauta digital y presentación de proyecto.',
        serviceParam: 'Video Comercial'
      },
      {
        type: 'video',
        categories: ['video', 'eventos'],
        videoId: 'L5iIEoKiY7k',
        client: 'Awoo Acacías',
        title: 'Inauguración Awoo Acacías',
        desc: 'Aftermovie de inauguración nocturna en Acacías, Meta, capturando ambiente, luces y energía del público.',
        serviceParam: 'Aftermovie'
      },
      {
        type: 'video',
        categories: ['video', 'producto'],
        videoId: 'B3Hq0tZIhQ4',
        client: 'La Molienda Acacías',
        title: '5.º Aniversario La Molienda Acacías',
        desc: 'Reel comercial y cobertura de aniversario para marca gastronómica local en Acacías.',
        serviceParam: 'Reel Vertical'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/pap1.jpg',
        client: 'PAP Boutique',
        title: 'Colección PAP — Toma 01',
        desc: 'Fotografía comercial de moda e identidad visual desarrollada para PAP en Acacías.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/pap2.jpg',
        client: 'PAP Boutique',
        title: 'Colección PAP — Toma 02',
        desc: 'Dirección de pose, iluminación editorial y color limpio para catálogo de boutique.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/pap3.jpg',
        client: 'PAP Boutique',
        title: 'Colección PAP — Toma 03',
        desc: 'Producción fotográfica para lanzamiento de prendas y comunicación en redes sociales.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/pap4.jpg',
        client: 'PAP Boutique',
        title: 'Colección PAP — Toma 04',
        desc: 'Retrato comercial de marca con estética editorial para boutique local.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/pap5.jpg',
        client: 'PAP Boutique',
        title: 'Colección PAP — Toma 05',
        desc: 'Fotografía de lookbook optimizada para catálogos digitales e Instagram.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/pap6.jpg',
        client: 'PAP Boutique',
        title: 'Colección PAP — Toma 06',
        desc: 'Cierre de serie editorial para PAP con acabado cromático profesional.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['eventos'],
        src: 'assets/portafolio/awoo1.jpg',
        client: 'Awoo Acacías',
        title: 'Noche en Awoo — Fotografía 01',
        desc: 'Fotografía documental de vida nocturna y eventos en Awoo Acacías.',
        serviceParam: 'Eventos'
      },
      {
        type: 'photo',
        categories: ['eventos'],
        src: 'assets/portafolio/awoo2.jpg',
        client: 'Awoo Acacías',
        title: 'Noche en Awoo — Fotografía 02',
        desc: 'Captura de luces, cabina y ambiente en vivo para Awoo.',
        serviceParam: 'Eventos'
      },
      {
        type: 'photo',
        categories: ['eventos'],
        src: 'assets/portafolio/boiler1.jpg',
        client: 'Boiler',
        title: 'Sesión Boiler — Fotografía 01',
        desc: 'Cobertura fotográfica de evento musical y escena electrónica en Boiler.',
        serviceParam: 'Eventos'
      },
      {
        type: 'photo',
        categories: ['eventos'],
        src: 'assets/portafolio/boiler2.jpg',
        client: 'Boiler',
        title: 'Sesión Boiler — Fotografía 02',
        desc: 'Fotografía de atmósfera, iluminación escénica y público en Boiler.',
        serviceParam: 'Eventos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/modelo1.jpg',
        client: 'Retrato Editorial',
        title: 'Sesión Retrato — Toma 01',
        desc: 'Sesión fotográfica individual con dirección de arte e iluminación natural.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/modelo2.jpg',
        client: 'Retrato Editorial',
        title: 'Sesión Retrato — Toma 02',
        desc: 'Book personal y retrato editorial producido en exteriores.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/modelo3.jpg',
        client: 'Retrato Editorial',
        title: 'Sesión Retrato — Toma 03',
        desc: 'Composición de retrato con profundidad de campo y gradación de color.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/modelo4.jpg',
        client: 'Retrato Editorial',
        title: 'Sesión Retrato — Toma 04',
        desc: 'Fotografía editorial enfocada en expresión, estilo y marca personal.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['moda'],
        src: 'assets/portafolio/modelo5.jpg',
        client: 'Retrato Editorial',
        title: 'Sesión Retrato — Toma 05',
        desc: 'Serie de retrato profesional lista para portafolio y redes.',
        serviceParam: 'Sesiones de Fotos'
      },
      {
        type: 'photo',
        categories: ['eventos'],
        src: 'assets/portafolio/divershow1.jpg',
        client: 'DiverShow',
        title: 'Cobertura DiverShow',
        desc: 'Fotografía de entretenimiento, experiencias y eventos en vivo para DiverShow.',
        serviceParam: 'Eventos'
      },
      {
        type: 'photo',
        categories: ['eventos'],
        src: 'assets/portafolio/puebla1.jpg',
        client: 'Puebla',
        title: 'Evento Puebla',
        desc: 'Registro fotográfico de evento y experiencia de marca para Puebla.',
        serviceParam: 'Eventos'
      },
      {
        type: 'photo',
        categories: ['producto'],
        src: 'assets/portafolio/streamy1.jpg',
        client: 'StreamyFood',
        title: 'Fotoproducto StreamyFood — 01',
        desc: 'Fotografía gastronómica de estudio producida para campaña Burger Máster 2026.',
        serviceParam: 'Fotoproducto'
      },
      {
        type: 'photo',
        categories: ['producto'],
        src: 'assets/portafolio/streamy2.jpg',
        client: 'StreamyFood',
        title: 'Fotoproducto StreamyFood — 02',
        desc: 'Iluminación de producto enfocada en texturas y antojo visual para menú y pauta.',
        serviceParam: 'Fotoproducto'
      },
      {
        type: 'photo',
        categories: ['producto'],
        src: 'assets/portafolio/streamy3.jpg',
        client: 'StreamyFood',
        title: 'Fotoproducto StreamyFood — 03',
        desc: 'Serie gastronómica comercial de alto impacto para StreamyFood.',
        serviceParam: 'Fotoproducto'
      }
    ];

    const portfolioPills = document.querySelectorAll('.portfolio-pill');
    const portfolioCount = document.getElementById('portfolioCount');
    const lightbox = document.getElementById('portfolioLightbox');
    const lightboxBadge = document.getElementById('lightboxBadge');
    const lightboxTitle = document.getElementById('lightboxTitle');
    const lightboxStage = document.getElementById('lightboxStage');
    const lightboxDesc = document.getElementById('lightboxDesc');
    const lightboxQuoteLink = document.getElementById('lightboxQuoteLink');
    const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
    const lightboxPrevBtn = document.getElementById('lightboxPrevBtn');
    const lightboxNextBtn = document.getElementById('lightboxNextBtn');

    let currentFilter = 'all';
    let filteredIndices = PORTFOLIO_ITEMS.map((_, idx) => idx);
    let activeFilteredPos = 0;

    const getCategoryLabel = (item) => {
      if (item.type === 'video') return 'Video • Short';
      if (item.categories.includes('eventos')) return 'Foto • Evento';
      if (item.categories.includes('moda')) return 'Foto • Editorial';
      if (item.categories.includes('producto')) return 'Foto • Producto';
      return 'Fotografía';
    };

    const renderPortfolio = () => {
      portfolioGrid.innerHTML = '';
      filteredIndices = [];

      PORTFOLIO_ITEMS.forEach((item, index) => {
        const matches = currentFilter === 'all' || item.categories.includes(currentFilter);
        if (!matches) return;

        const filteredPos = filteredIndices.length;
        filteredIndices.push(index);

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'portfolio-card';
        card.setAttribute('aria-label', `${item.title} — ${item.client}`);

        const img = document.createElement('img');
        img.className = 'portfolio-card-media';
        const validVideoId = /^[a-zA-Z0-9_-]{11}$/.test(item.videoId || '') ? item.videoId : '';
        img.src = item.type === 'video' && validVideoId
          ? `https://i.ytimg.com/vi/${validVideoId}/hqdefault.jpg`
          : item.src;
        img.alt = `${item.title} (${item.client}) — Rodeo Studios`;
        img.loading = 'lazy';
        img.decoding = 'async';
        card.appendChild(img);

        const top = document.createElement('div');
        top.className = 'portfolio-card-top';

        const badge = document.createElement('span');
        badge.className = `portfolio-badge${item.type === 'video' ? ' is-video' : ''}`;
        badge.textContent = getCategoryLabel(item);
        top.appendChild(badge);
        card.appendChild(top);

        if (item.type === 'video') {
          const playPill = document.createElement('span');
          playPill.className = 'portfolio-play-pill';
          playPill.setAttribute('aria-hidden', 'true');
          playPill.textContent = '▶';
          card.appendChild(playPill);
        }

        const info = document.createElement('div');
        info.className = 'portfolio-card-info';

        const client = document.createElement('span');
        client.className = 'portfolio-card-client';
        client.textContent = item.client;

        const title = document.createElement('h3');
        title.className = 'portfolio-card-title';
        title.textContent = item.title;

        info.appendChild(client);
        info.appendChild(title);
        card.appendChild(info);

        card.addEventListener('click', () => openLightbox(filteredPos));
        portfolioGrid.appendChild(card);
      });

      if (portfolioCount) {
        const total = filteredIndices.length;
        portfolioCount.textContent = `${total} ${total === 1 ? 'pieza' : 'piezas'}`;
      }
    };

    const renderLightboxItem = () => {
      if (!lightbox || !lightboxStage || filteredIndices.length === 0) return;
      const item = PORTFOLIO_ITEMS[filteredIndices[activeFilteredPos]];
      if (!item) return;

      if (lightboxBadge) {
        lightboxBadge.textContent = `${item.client} • ${getCategoryLabel(item)}`;
      }
      if (lightboxTitle) {
        lightboxTitle.textContent = item.title;
      }
      if (lightboxDesc) {
        lightboxDesc.textContent = item.desc;
      }
      if (lightboxQuoteLink) {
        lightboxQuoteLink.href = `cotizar.html?servicio=${encodeURIComponent(item.serviceParam)}`;
      }

      lightboxStage.innerHTML = '';

      if (item.type === 'video' && /^[a-zA-Z0-9_-]{11}$/.test(item.videoId || '')) {
        const iframe = document.createElement('iframe');
        iframe.className = 'portfolio-video-frame';
        iframe.src = `https://www.youtube-nocookie.com/embed/${item.videoId}?autoplay=1&rel=0&playsinline=1`;
        iframe.title = item.title;
        iframe.loading = 'lazy';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        lightboxStage.appendChild(iframe);
      } else {
        const fullImg = document.createElement('img');
        fullImg.src = item.src;
        fullImg.alt = `${item.title} — ${item.client}`;
        lightboxStage.appendChild(fullImg);
      }
    };

    const openLightbox = (filteredPos) => {
      if (!lightbox) return;
      activeFilteredPos = filteredPos;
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
      if (filteredIndices.length === 0) return;
      activeFilteredPos = (activeFilteredPos + delta + filteredIndices.length) % filteredIndices.length;
      renderLightboxItem();
    };

    portfolioPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        portfolioPills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        currentFilter = pill.getAttribute('data-portfolio-filter') || 'all';
        renderPortfolio();
      });
    });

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

    renderPortfolio();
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

      // Honeypot anti-bots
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

  // Detección por palabra completa (evita falsos positivos como "computadora" o "disputa")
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