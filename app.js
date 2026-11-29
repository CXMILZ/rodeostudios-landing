/* ==========================================================================
   RODEO STUDIOS (rodeo.lat) — LÓGICA PRINCIPAL + TIENDA + ASISTENTE COMERCIAL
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

  /* 3. HEADER SCROLL */
  const siteHeader = document.getElementById('siteHeader');
  const heroLogo = document.getElementById('heroIntroLogo');

  const handleScroll = () => {
    const scrollY = window.scrollY;
    if (siteHeader) {
      siteHeader.classList.toggle('scrolled', scrollY > 60);
    }
    if (heroLogo) {
      const progress = Math.min(scrollY / 220, 1);
      heroLogo.style.transform = `translateY(${-progress * 45}px) scale(${1 - progress * 0.65})`;
      heroLogo.style.opacity = String(Math.max(1 - progress * 0.95, 0));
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

  /* 5. SCROLL REVEAL */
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
    }, 700);
  }

  /* 6. FILTROS, BUSCADOR Y CONTADOR EN TIENDA */
  const filterPills = document.querySelectorAll('.filter-pill');
  const serviceNodes = document.querySelectorAll('.service-node');
  const storeSearch = document.getElementById('storeSearch');
  const storeCount = document.getElementById('storeCount');

  let activeCategory = 'all';

  const applyStoreFilters = () => {
    const query = (storeSearch ? storeSearch.value : '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    let visibleCount = 0;

    serviceNodes.forEach(node => {
      const itemCat = node.getAttribute('data-category');
      const searchable = (node.textContent || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      const matchesCat = activeCategory === 'all' || itemCat === activeCategory;
      const matchesQuery = !query || searchable.includes(query);

      if (matchesCat && matchesQuery) {
        node.style.display = 'flex';
        node.classList.add('visible');
        visibleCount++;
      } else {
        node.style.display = 'none';
      }
    });

    if (storeCount) {
      storeCount.textContent = `${visibleCount} ${visibleCount === 1 ? 'servicio' : 'servicios'}`;
    }
  };

  if (filterPills.length > 0 && serviceNodes.length > 0) {
    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        activeCategory = pill.getAttribute('data-filter') || 'all';
        applyStoreFilters();
      });
    });

    if (storeSearch) {
      storeSearch.addEventListener('input', applyStoreFilters);
    }

    applyStoreFilters();
  }

  /* 6B. SELECCIÓN MÚLTIPLE DE SERVICIOS PARA COTIZAR */
  const pickButtons = document.querySelectorAll('.btn-select-item');
  const quoteTray = document.getElementById('quoteTray');
  const quoteTrayCount = document.getElementById('quoteTrayCount');
  const quoteTrayList = document.getElementById('quoteTrayList');
  const quoteTrayClear = document.getElementById('quoteTrayClear');
  const quoteTrayLink = document.getElementById('quoteTrayLink');
  const selectedServices = [];

  const syncQuoteTray = () => {
    if (!quoteTray) return;
    if (selectedServices.length === 0) {
      quoteTray.classList.remove('visible');
      return;
    }
    quoteTray.classList.add('visible');
    if (quoteTrayCount) {
      quoteTrayCount.textContent = `${selectedServices.length} ${selectedServices.length === 1 ? 'servicio seleccionado' : 'servicios seleccionados'}`;
    }
    if (quoteTrayList) {
      quoteTrayList.textContent = selectedServices.join(' • ');
    }
    if (quoteTrayLink) {
      const joined = encodeURIComponent(selectedServices.join(', '));
      quoteTrayLink.href = `cotizar.html?servicio=${joined}`;
    }
  };

  pickButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const serviceName = btn.getAttribute('data-pick');
      const card = btn.closest('.service-node');
      const idx = selectedServices.indexOf(serviceName);

      if (idx === -1) {
        selectedServices.push(serviceName);
        btn.classList.add('active');
        btn.textContent = 'Listo ✓';
        if (card) card.classList.add('is-selected');
      } else {
        selectedServices.splice(idx, 1);
        btn.classList.remove('active');
        btn.textContent = 'Agregar';
        if (card) card.classList.remove('is-selected');
      }
      syncQuoteTray();
    });
  });

  if (quoteTrayClear) {
    quoteTrayClear.addEventListener('click', () => {
      selectedServices.length = 0;
      pickButtons.forEach(btn => {
        btn.classList.remove('active');
        btn.textContent = 'Agregar';
        const card = btn.closest('.service-node');
        if (card) card.classList.remove('is-selected');
      });
      syncQuoteTray();
    });
  }

  /* 7. PRESELECCIÓN AUTOMÁTICA DE SERVICIO EN COTIZAR.HTML */
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedService = urlParams.get('servicio');
  const serviceSelect = document.getElementById('servicioSelect');
  const detailsTextarea = document.getElementById('clienteDetalles');

  if (preselectedService && serviceSelect) {
    const firstService = preselectedService.split(',')[0].trim();
    Array.from(serviceSelect.options).forEach(opt => {
      if (opt.value.toLowerCase() === firstService.toLowerCase()) {
        serviceSelect.value = opt.value;
      }
    });
    if (preselectedService.includes(',') && detailsTextarea && !detailsTextarea.value) {
      detailsTextarea.value = `Servicios seleccionados: ${preselectedService}`;
    }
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

  /* 10. ASISTENTE RODEO */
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

  const sessionMemory = {
    recommendedPack: null,
    history: []
  };

  const appendMessage = (text, type = 'bot', actionCta = null) => {
    if (!aiMessages) return;
    const div = document.createElement('div');
    div.className = `ai-msg ${type}`;
    div.textContent = text;

    if (actionCta) {
      const btn = document.createElement('a');
      btn.href = actionCta.url;
      btn.target = actionCta.external ? '_blank' : '_self';
      btn.textContent = actionCta.label;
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
    localStorage.setItem(BLOCK_KEY, 'true');
    if (aiInput) {
      aiInput.disabled = true;
      aiInput.placeholder = 'Chat suspendido por uso indebido.';
    }
    const submitBtn = aiForm ? aiForm.querySelector('button') : null;
    if (submitBtn) submitBtn.disabled = true;
    appendMessage('Asistente bloqueado por reiteración de mensajes fuera de lugar u ofensivos.', 'blocked');
  };

  if (localStorage.getItem(BLOCK_KEY) === 'true' && aiInput) {
    aiInput.disabled = true;
    aiInput.placeholder = 'Chat suspendido.';
  }

  const isAbusiveOrOffTopic = (text) => {
    const lower = text.toLowerCase();
    const badWords = ['gonorrea', 'hijueputa', 'malparido', 'pirobo', 'estupido', 'idiota', 'imbecil', 'mierda', 'puta', 'verga', 'marica', 'malparida'];
    const offTopic = ['python', 'javascript', 'html', 'css', 'código', 'codigo', 'tarea', 'ensayo', 'receta', 'ecuacion', 'matematica', 'traduce', 'hackear', 'horoscopo', 'futbol'];
    return badWords.some(w => lower.includes(w)) || offTopic.some(w => lower.includes(w));
  };

  const buildWhatsappCta = (customTopic) => {
    const topic = customTopic || sessionMemory.recommendedPack || 'Asesoría creativa Rodeo Studios';
    const text = encodeURIComponent(`Hola Rodeo Studios, vengo del asistente web. Me interesa cotizar: ${topic}`);
    return {
      label: 'Cotizar esto en WhatsApp →',
      url: `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`,
      external: true
    };
  };

  const handleUserQuestion = async (rawText) => {
    const text = rawText.trim();
    if (!text) return;

    if (localStorage.getItem(BLOCK_KEY) === 'true') {
      appendMessage('Este chat se encuentra bloqueado.', 'blocked');
      return;
    }

    appendMessage(text, 'user');
    sessionMemory.history.push({ role: 'user', text });

    if (isAbusiveOrOffTopic(text)) {
      const strikes = parseInt(localStorage.getItem(STRIKE_KEY) || '0', 10) + 1;
      localStorage.setItem(STRIKE_KEY, String(strikes));
      if (strikes >= 3) {
        lockAssistant();
      } else {
        appendMessage(`Advertencia (${strikes}/3): Solo estoy autorizado para asesorar sobre servicios y proyectos creativos de Rodeo Studios.`, 'bot');
      }
      return;
    }

    const typingNode = showTypingIndicator();

    if (AI_ENDPOINT_URL) {
      try {
        const res = await fetch(AI_ENDPOINT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: sessionMemory.history.slice(-6)
          })
        });
        const data = await res.json();
        if (typingNode) typingNode.remove();
        if (data.blocked) {
          lockAssistant();
          return;
        }
        appendMessage(data.reply, 'bot', buildWhatsappCta(data.topic || null));
        return;
      } catch (_) {
        // Fallback silencioso
      }
    }

    if (typingNode) typingNode.remove();
    appendMessage(
      'En Rodeo Studios armamos tu propuesta a medida para eventos, reels, foto, drone, diseño web o edición por Google Drive.',
      'bot',
      buildWhatsappCta()
    );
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