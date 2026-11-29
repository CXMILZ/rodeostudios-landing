/* ==========================================================================
   RODEO STUDIOS (rodeo.lat) — LÓGICA PRINCIPAL E INTERACTIVIDAD (OPTIMIZADO)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const WHATSAPP_NUMBER = '573011466458';

  /* 1. PRELOADER INSTANTÁNEO */
  const preloader = document.getElementById('preloader');
  if (preloader) {
    requestAnimationFrame(() => {
      setTimeout(() => preloader.classList.add('hidden'), 180);
    });
    setTimeout(() => preloader.classList.add('hidden'), 500);
  }

  /* 2. TOP BANNER ROTATIVO DE IMÁGENES */
  const bannerTrack = document.getElementById('bannerTrack');
  if (bannerTrack) {
    const slides = bannerTrack.querySelectorAll('.banner-slide');
    let currentSlide = 0;
    if (slides.length > 1) {
      setInterval(() => {
        currentSlide = (currentSlide + 1) % slides.length;
        bannerTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
      }, 4800);
    }
  }

  /* 3. HEADER SCROLL & ENCOGIMIENTO DEL LOGO HERO */
  const siteHeader = document.getElementById('siteHeader');
  const heroLogo = document.getElementById('heroIntroLogo');

  const handleScroll = () => {
    const scrollY = window.scrollY;

    if (siteHeader) {
      if (scrollY > 90) {
        siteHeader.classList.add('scrolled');
      } else {
        siteHeader.classList.remove('scrolled');
      }
    }

    // Encogimiento progresivo del logo gigante en el Home al bajar
    if (heroLogo) {
      const progress = Math.min(scrollY / 220, 1);
      const scale = 1 - progress * 0.65;
      const translateY = -progress * 45;
      const opacity = 1 - progress * 0.95;
      heroLogo.style.transform = `translateY(${translateY}px) scale(${scale})`;
      heroLogo.style.opacity = Math.max(opacity, 0);
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  /* 4. MENÚ HAMBURGUESA CON FONDO EN BLUR */
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileBlurMenu');

  if (hamburgerBtn && mobileMenu) {
    hamburgerBtn.addEventListener('click', () => {
      const isOpen = hamburgerBtn.classList.toggle('open');
      mobileMenu.classList.toggle('open', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburgerBtn.classList.remove('open');
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  /* 5. SCROLL REVEAL ULTRARRÁPIDO (SIN RETRASOS EN MÓVIL/TABLET) */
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

    // Respaldo para asegurar que ningún bloque quede invisible
    setTimeout(() => {
      revealElements.forEach(el => el.classList.add('visible'));
    }, 900);
  }

  
  /* 5B. AURA ESMERALDA FOCAL AL SCROLLEAR EN MÓVIL/TABLET */
  const focusTargets = document.querySelectorAll(".service-node, .achievement-item, .specialty-atmosphere");
  if (focusTargets.length > 0 && "IntersectionObserver" in window) {
    const focusObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        entry.target.classList.toggle("scroll-focus", entry.isIntersecting);
      });
    }, { rootMargin: "-40% 0px -40% 0px", threshold: 0.1 });
    focusTargets.forEach(el => focusObserver.observe(el));
  }

  /* 6. FILTROS DE CATEGORÍA EN TIENDA / SERVICIOS */
  const filterPills = document.querySelectorAll('.filter-pill');
  const serviceNodes = document.querySelectorAll('.service-node');

  if (filterPills.length > 0 && serviceNodes.length > 0) {
    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');

        const category = pill.getAttribute('data-filter');
        serviceNodes.forEach(node => {
          const itemCat = node.getAttribute('data-category');
          if (category === 'all' || itemCat === category) {
            node.style.display = 'flex';
            node.classList.add('visible');
          } else {
            node.style.display = 'none';
          }
        });
      });
    });
  }

  /* 7. PRESELECCIÓN AUTOMÁTICA DE SERVICIO EN COTIZAR.HTML */
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedService = urlParams.get('servicio');
  const serviceSelect = document.getElementById('servicioSelect');
  if (preselectedService && serviceSelect) {
    Array.from(serviceSelect.options).forEach(opt => {
      if (opt.value.toLowerCase() === preselectedService.toLowerCase()) {
        serviceSelect.value = opt.value;
      }
    });
  }

  /* 8. FORMULARIO DE COTIZACIÓN -> WHATSAPP OFICIAL */
  const quoteForm = document.getElementById('quoteForm');
  if (quoteForm) {
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = document.getElementById('clienteNombre').value.trim();
      const marca = document.getElementById('clienteMarca').value.trim() || 'No especificada';
      const servicio = document.getElementById('servicioSelect').value;
      const fecha = document.getElementById('clienteFecha').value.trim() || 'Por definir';
      const drive = document.getElementById('clienteDrive').value.trim() || 'Sin enlace adjunto';
      const detalles = document.getElementById('clienteDetalles').value.trim() || 'Sin detalles adicionales';

      const msg =
        `Hola Rodeo Studios, quiero solicitar una cotizacion:%0A%0A` +
        `*Nombre:* ${encodeURIComponent(nombre)}%0A` +
        `*Marca / Empresa:* ${encodeURIComponent(marca)}%0A` +
        `*Servicio:* ${encodeURIComponent(servicio)}%0A` +
        `*Fecha estimada:* ${encodeURIComponent(fecha)}%0A` +
        `*Carpeta Drive:* ${encodeURIComponent(drive)}%0A` +
        `*Detalles:* ${encodeURIComponent(detalles)}`;

      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, '_blank');
    });
  }

  /* 9. FORMULARIO DE TALENTO CREATIVO -> WHATSAPP OFICIAL */
  const talentForm = document.getElementById('talentForm');
  if (talentForm) {
    talentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = document.getElementById('talentoNombre').value.trim();
      const rol = document.getElementById('talentoRol').value;
      const ciudad = document.getElementById('talentoCiudad').value.trim();
      const portafolio = document.getElementById('talentoPortafolio').value.trim();

      const msg =
        `Hola Rodeo Studios, me postulo a *Talento Creativo*:%0A%0A` +
        `*Nombre:* ${encodeURIComponent(nombre)}%0A` +
        `*Especialidad:* ${encodeURIComponent(rol)}%0A` +
        `*Ciudad:* ${encodeURIComponent(ciudad)}%0A` +
        `*Portafolio / Drive:* ${encodeURIComponent(portafolio)}`;

      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, '_blank');
    });
  }

  /* 10. ASISTENTE RODEO (LISTO PARA CONECTAR GEMINI API + BLOQUEO 3 STRIKES) */
  const AI_ENDPOINT_URL = '';

  const aiLauncher = document.getElementById('aiLauncher');
  const aiPanel = document.getElementById('aiPanel');
  const aiClose = document.getElementById('aiClose');
  const aiMessages = document.getElementById('aiMessages');
  const aiForm = document.getElementById('aiForm');
  const aiInput = document.getElementById('aiInput');
  const aiChips = document.querySelectorAll('.ai-chip');

  const STRIKE_KEY = 'rodeo_ai_strikes_v1';
  const BLOCK_KEY = 'rodeo_ai_blocked_v1';

  const appendMessage = (text, type = 'bot') => {
    if (!aiMessages) return;
    const div = document.createElement('div');
    div.className = `ai-msg ${type}`;
    div.textContent = text;
    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
  };

  const lockAssistant = () => {
    localStorage.setItem(BLOCK_KEY, 'true');
    if (aiInput) {
      aiInput.disabled = true;
      aiInput.placeholder = 'Chat suspendido por uso indebido.';
    }
    const submitBtn = aiForm ? aiForm.querySelector('button') : null;
    if (submitBtn) submitBtn.disabled = true;
    appendMessage('Asistente bloqueado por reiteración de mensajes fuera de lugar u ofensivos. Para cotizaciones reales escríbenos directo a WhatsApp.', 'blocked');
  };

  if (localStorage.getItem(BLOCK_KEY) === 'true' && aiInput) {
    aiInput.disabled = true;
    aiInput.placeholder = 'Chat suspendido.';
  }

  const isAbusiveOrOffTopic = (text) => {
    const lower = text.toLowerCase();
    const badWords = ['gonorrea', 'hijueputa', 'malparido', 'pirobo', 'estupido', 'idiota', 'imbecil', 'mierda', 'puta', 'verga'];
    const offTopic = ['python', 'javascript', 'html', 'css', 'código', 'codigo', 'tarea', 'ensayo', 'receta', 'ecuacion', 'matematica', 'traduce', 'hackear'];
    return badWords.some(w => lower.includes(w)) || offTopic.some(w => lower.includes(w));
  };

  const getRodeoAdvice = (query) => {
    const q = query.toLowerCase();

    if (q.includes('restaurante') || q.includes('comida') || q.includes('cafe') || q.includes('bar')) {
      return 'Para gastronomía y bares te recomiendo combinar Fotoproducto de platos/bebidas con Reels verticales dinámicos mostrando la experiencia del lugar. Si tienes promo próxima, un flyer animado dispara reservas. Puedes cotizarlo directo en la sección Cotizar.';
    }
    if (q.includes('evento') || q.includes('15') || q.includes('boda') || q.includes('fiesta')) {
      return 'Los eventos son nuestra especialidad. Cubrimos 15 años, bodas y eventos empresariales con fotografía, video, aftermovie y tomas con drone. Cuéntanos la fecha y ciudad en Cotizar para armarte la propuesta.';
    }
    if (q.includes('drive') || q.includes('material') || q.includes('enviar')) {
      return 'Sube tus videos o fotos a una carpeta en Google Drive, activa el permiso "Cualquier persona con el enlace (Lector)" y pega ese link en nuestro formulario de Cotizar. Nosotros nos encargamos del resto.';
    }
    if (q.includes('precio') || q.includes('cuanto') || q.includes('vale') || q.includes('costo')) {
      return 'Todos nuestros servicios se cotizan a la medida según duración, complejidad y objetivos de tu proyecto para que no pagues de más. Ve a Tienda o Cotizar y elige lo que buscas.';
    }
    if (q.includes('fisico') || q.includes('producto') || q.includes('nfc')) {
      return 'Pronto llegará nuestra línea física oficial. Mientras tanto puedes explorar todos nuestros servicios audiovisuales, de diseño y digitales en la sección Tienda.';
    }
    return 'En Rodeo Studios trabajamos Fotografía, Video (Reels, Aftermovies, Comerciales, Motion Graphics, Podcast), Diseño de Marca y soluciones digitales como Streaming, E-commerce y Drones. Dime qué tipo de proyecto o negocio tienes y te recomiendo la mejor ruta.';
  };

  const handleUserQuestion = async (rawText) => {
    const text = rawText.trim();
    if (!text) return;

    if (localStorage.getItem(BLOCK_KEY) === 'true') {
      appendMessage('Este chat se encuentra bloqueado.', 'blocked');
      return;
    }

    appendMessage(text, 'user');

    if (isAbusiveOrOffTopic(text)) {
      const strikes = parseInt(localStorage.getItem(STRIKE_KEY) || '0', 10) + 1;
      localStorage.setItem(STRIKE_KEY, String(strikes));

      if (strikes >= 3) {
        lockAssistant();
      } else {
        appendMessage(`Advertencia (${strikes}/3): Solo estoy autorizado para asesorar sobre servicios y proyectos de Rodeo Studios.`, 'bot');
      }
      return;
    }

    if (AI_ENDPOINT_URL) {
      try {
        const res = await fetch(AI_ENDPOINT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text })
        });
        const data = await res.json();
        if (data.blocked) {
          lockAssistant();
          return;
        }
        appendMessage(data.reply || getRodeoAdvice(text), 'bot');
        return;
      } catch (err) {
        // Si falla la red, responde el motor comercial local sin interrumpir
      }
    }

    setTimeout(() => {
      appendMessage(getRodeoAdvice(text), 'bot');
    }, 280);
  };

  if (aiLauncher && aiPanel) {
    aiLauncher.addEventListener('click', () => {
      aiPanel.classList.toggle('open');
    });
  }

  if (aiClose && aiPanel) {
    aiClose.addEventListener('click', () => {
      aiPanel.classList.remove('open');
    });
  }

  if (aiForm && aiInput) {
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
});