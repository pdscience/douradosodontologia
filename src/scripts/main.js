import { professionals } from '../data/professionals.js';
import { specialties } from '../data/specialties.js';

(function () {
  'use strict';

  var $ = function (selector, context) { return (context || document).querySelector(selector); };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };

  var body = document.body;
  var header = $('#siteHeader');
  var menu = $('#mobileMenu');
  var menuToggle = $('#menuToggle');
  var progress = $('#scrollProgress');
  var toTop = $('#toTop');
  var mobileBar = $('#mobileBar');
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduceMotion = motionQuery.matches;

  document.documentElement.classList.remove('no-js');

  /* ----------------------------------------------------------
     HEADER, PROGRESSO E BOTÕES FLUTUANTES
     ---------------------------------------------------------- */
  var lastY = window.scrollY || 0;
  var ticking = false;

  function updateScroll() {
    var y = window.scrollY || window.pageYOffset || 0;

    if (header) header.classList.toggle('is-scrolled', y > 24);

    if (header && !body.classList.contains('menu-open') && !body.classList.contains('modal-open')) {
      if (y > 620 && y > lastY + 6) header.classList.add('is-hidden');
      else if (y < lastY - 6 || y < 180) header.classList.remove('is-hidden');
    }

    lastY = y;

    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    updateActiveNav();
    if (toTop) toTop.classList.toggle('show', y > 800);

    var closingSection = document.getElementById('contato');
    var nearClosing = closingSection ? closingSection.getBoundingClientRect().top < window.innerHeight * 0.8 : false;
    if (mobileBar) mobileBar.classList.toggle('show', y > window.innerHeight * 0.55 && !nearClosing);

    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScroll);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  /* ----------------------------------------------------------
     NAVEGAÇÃO ATIVA
     ---------------------------------------------------------- */
  var navLinks = $$('.nav-link');
  var navTargets = navLinks
    .map(function (link) { return document.getElementById(link.getAttribute('href').slice(1)); })
    .filter(Boolean)
    .sort(function (a, b) {
      return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
    });

  function setActiveNav(id) {
    navLinks.forEach(function (link) {
      var active = link.getAttribute('href') === '#' + id;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function updateActiveNav() {
    if (!navTargets || !navTargets.length) return;
    var y = window.scrollY || window.pageYOffset || 0;
    var reference = y + window.innerHeight * 0.35;
    var current = navTargets[0];
    navTargets.forEach(function (section) {
      var top = section.getBoundingClientRect().top + y;
      if (top - 80 <= reference) current = section;
    });
    setActiveNav(current.id);
  }

  /* ----------------------------------------------------------
     MENU MOBILE
     ---------------------------------------------------------- */
  var menuOpen = false;

  function setMenu(open) {
    menuOpen = open;
    body.classList.toggle('menu-open', open);
    if (menu) {
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    if (menuToggle) {
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    }
    if (open && header) header.classList.remove('is-hidden');
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', function () { setMenu(!menuOpen); });
  }

  if (menu) {
    $$('a', menu).forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
  }

  /* ----------------------------------------------------------
     REVEALS NO SCROLL
     ---------------------------------------------------------- */
  var revealElements = $$('[data-reveal]');

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealElements.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealElements.forEach(function (el) {
      var delay = parseFloat(el.getAttribute('data-delay') || '0');
      if (delay > 0) el.style.setProperty('--delay', delay + 's');
      revealObserver.observe(el);
    });
  }

  /* ----------------------------------------------------------
     CONTADORES
     ---------------------------------------------------------- */
  var statNumbers = $$('[data-count]');

  if (statNumbers.length && 'IntersectionObserver' in window && !reduceMotion) {
    var countObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);

        var el = entry.target;
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        var duration = 1100;
        var start = performance.now();

        function pad(value) { return value < 10 ? '0' + value : String(value); }

        el.textContent = '00';

        function frame(now) {
          var progressValue = Math.min((now - start) / duration, 1);
          var eased = 1 - Math.pow(1 - progressValue, 3);
          el.textContent = pad(Math.round(target * eased));
          if (progressValue < 1) window.requestAnimationFrame(frame);
        }

        window.requestAnimationFrame(frame);
      });
    }, { threshold: 0.55 });

    statNumbers.forEach(function (el) { countObserver.observe(el); });
  }

  /* ----------------------------------------------------------
     PRÉVIA DAS ESPECIALIDADES
     ---------------------------------------------------------- */
  var specRows = $$('.spec-row');
  var specImages = $$('.spec-frame img');
  var specCaption = $('#specCaption');
  var specCount = $('#specCount');
  var specNames = specialties;
  var specTotal = String(specNames.length).padStart(2, '0');

  function activateSpec(index) {
    specRows.forEach(function (row, i) { row.classList.toggle('is-active', i === index); });
    specImages.forEach(function (image, i) { image.classList.toggle('is-active', i === index); });
    if (specCaption) specCaption.textContent = specNames[index];
    if (specCount) specCount.textContent = String(index + 1).padStart(2, '0') + ' / ' + specTotal;
  }

  specRows.forEach(function (row, index) {
    row.addEventListener('mouseenter', function () { activateSpec(index); });
    row.addEventListener('focusin', function () { activateSpec(index); });
  });

  if (specRows.length) activateSpec(0);

  /* ----------------------------------------------------------
     MODAIS
     ---------------------------------------------------------- */
  var bookingModal = $('#bookingModal');
  var profileModal = $('#profileModal');
  var bookingForm = $('#bookingForm');
  var bookingSuccess = $('#bookingSuccess');
  var specialtySelect = $('#bookSpecialty');
  var doctorSelect = $('#bookDoctor');
  var phoneInput = $('#bookPhone');
  var successWhatsapp = $('#successWhatsapp');
  var activeModal = null;
  var lastFocus = null;

  function openModal(modal, trigger) {
    if (!modal) return;

    if (activeModal && activeModal !== modal) {
      activeModal.classList.remove('is-open');
      activeModal.setAttribute('aria-hidden', 'true');
    }

    activeModal = modal;
    if (trigger) lastFocus = trigger;
    else if (!lastFocus) lastFocus = document.activeElement;

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    body.classList.add('modal-open');

    var panel = $('.modal-panel', modal);
    if (panel) {
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      window.setTimeout(function () {
        try { panel.focus({ preventScroll: true }); } catch (error) { panel.focus(); }
      }, 90);
    }
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (activeModal === modal) activeModal = null;

    if (!$('.modal.is-open')) {
      body.classList.remove('modal-open');
      if (lastFocus && document.contains(lastFocus)) {
        try { lastFocus.focus({ preventScroll: true }); } catch (error) { lastFocus.focus(); }
      }
    }
  }

  function openBooking(options, trigger) {
    options = options || {};
    if (!bookingModal) return;

    if (bookingForm) {
      bookingForm.reset();
      bookingForm.hidden = false;
    }
    if (bookingSuccess) bookingSuccess.hidden = true;
    if (specialtySelect) specialtySelect.value = options.specialty || '';
    if (doctorSelect) doctorSelect.value = options.doctor || '';
    if (successWhatsapp) successWhatsapp.href = 'https://wa.me/5567998422189';
    bookingModal.classList.remove('is-success');

    openModal(bookingModal, trigger);
  }

  $$('[data-book]').forEach(function (button) {
    button.addEventListener('click', function (event) {
      event.preventDefault();
      if (body.classList.contains('menu-open')) setMenu(false);
      openBooking({
        specialty: button.getAttribute('data-specialty') || '',
        doctor: button.getAttribute('data-doctor') || ''
      }, button);
    });
  });

  $$('[data-close]').forEach(function (element) {
    element.addEventListener('click', function () {
      var modal = element.closest('.modal');
      if (modal) closeModal(modal);
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (activeModal) { closeModal(activeModal); return; }
      if (body.classList.contains('menu-open')) { setMenu(false); return; }
    }

    if (event.key === 'Tab' && activeModal) {
      var panel = $('.modal-panel', activeModal);
      if (!panel) return;

      var items = $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', panel)
        .filter(function (el) {
          return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
        });

      if (!items.length) { event.preventDefault(); panel.focus(); return; }

      var first = items[0];
      var last = items[items.length - 1];
      var current = document.activeElement;

      if (event.shiftKey && (current === first || current === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* ----------------------------------------------------------
     FORMULÁRIO DE AGENDAMENTO
     ---------------------------------------------------------- */
  function formatPhone(value) {
    var digits = value.replace(/\D/g, '').slice(0, 11);
    if (!digits.length) return '';
    if (digits.length <= 2) return '(' + digits;
    var ddd = digits.slice(0, 2);
    var rest = digits.slice(2);
    if (rest.length <= 4) return '(' + ddd + ') ' + rest;
    var split = rest.length > 8 ? 5 : 4;
    return '(' + ddd + ') ' + rest.slice(0, split) + '-' + rest.slice(split);
  }

  if (phoneInput) {
    phoneInput.addEventListener('input', function () {
      phoneInput.value = formatPhone(phoneInput.value);
    });
  }

  if (bookingForm) {
    bookingForm.addEventListener('submit', function (event) {
      event.preventDefault();

      if (!bookingForm.checkValidity()) {
        bookingForm.reportValidity();
        return;
      }

      var data = new FormData(bookingForm);
      var nome = String(data.get('nome') || '').trim();
      var telefone = String(data.get('telefone') || '').trim();
      var especialidade = String(data.get('especialidade') || '').trim();
      var profissional = String(data.get('profissional') || '').trim();
      var periodo = String(data.get('periodo') || '').trim();
      var mensagem = String(data.get('mensagem') || '').trim();

      var lines = [
        'Olá! Gostaria de agendar uma avaliação na Dourados Odontologia.',
        '',
        'Nome: ' + nome,
        'WhatsApp: ' + telefone
      ];

      if (especialidade) lines.push('Especialidade: ' + especialidade);
      if (profissional) lines.push('Profissional: ' + profissional);
      if (periodo) lines.push('Melhor período: ' + periodo);
      if (mensagem) lines.push('Mensagem: ' + mensagem);

      var url = 'https://wa.me/5567998422189?text=' + encodeURIComponent(lines.join('\n'));
      if (successWhatsapp) successWhatsapp.href = url;

      try { window.open(url, '_blank', 'noopener'); } catch (error) { /* o link de fallback continua disponível */ }

      bookingForm.hidden = true;
      bookingModal.classList.add('is-success');
      var modalPanel = $('.modal-panel', bookingModal);
      if (modalPanel) modalPanel.scrollTop = 0;
      if (bookingSuccess) {
        bookingSuccess.hidden = false;
        window.setTimeout(function () {
          try { bookingSuccess.focus({ preventScroll: true }); } catch (error) { bookingSuccess.focus(); }
        }, 30);
      }
    });
  }

  /* ----------------------------------------------------------
     PERFIS DOS PROFISSIONAIS
     ---------------------------------------------------------- */
  var doctors = Object.fromEntries(professionals.map(p => [p.id, p]));

  var currentDoctor = null;
  var profileTrigger = null;
  var profileInitials = $('#profileInitials');
  var profileCro = $('#profileCro');
  var profileName = $('#profileName');
  var profileSpecialty = $('#profileSpecialty');
  var profileBio = $('#profileBio');
  var profileSections = $('#profileSections');
  var profileEssence = $('#profileEssence');
  var profileTagline = $('#profileTagline');
  var profilePhoto = $('#profilePhoto');
  var profileBook = $('#profileBook');

  function renderProfileSections(doctor) {
    if (!profileSections) return;
    profileSections.innerHTML = '';
    if (!doctor.sections) return;

    doctor.sections.forEach(function (section) {
      var block = document.createElement('div');
      block.className = 'profile-block';

      if (section.title) {
        var title = document.createElement('h4');
        title.textContent = section.title;
        block.appendChild(title);
      }

      if (section.text) {
        var paragraph = document.createElement('p');
        paragraph.textContent = section.text;
        block.appendChild(paragraph);
      }

      if (section.list && section.list.length) {
        var list = document.createElement('ul');
        section.list.forEach(function (item) {
          var li = document.createElement('li');
          li.textContent = item;
          list.appendChild(li);
        });
        block.appendChild(list);
      }

      profileSections.appendChild(block);
    });
  }

  $$('[data-profile]').forEach(function (button) {
    button.addEventListener('click', function () {
      var doctor = doctors[button.getAttribute('data-profile')];
      if (!doctor || !profileModal) return;

      currentDoctor = doctor;
      profileTrigger = button;

      if (profileInitials) profileInitials.textContent = doctor.initials;
      if (profileCro) profileCro.textContent = doctor.cro;
      if (profileName) profileName.textContent = doctor.name;
      if (profileSpecialty) profileSpecialty.textContent = doctor.specialty;
      if (profileBio) profileBio.textContent = doctor.bio;
      renderProfileSections(doctor);
      if (profileEssence) profileEssence.textContent = doctor.essence || '';
      if (profileTagline) profileTagline.textContent = doctor.tagline || '';
      if (profilePhoto) {
        if (doctor.photo) {
          profilePhoto.src = doctor.photo;
          profilePhoto.alt = 'Foto de ' + doctor.name;
          profilePhoto.width = doctor.photoW || 600;
          profilePhoto.height = doctor.photoH || 800;
          profilePhoto.style.display = '';
        } else {
          profilePhoto.style.display = 'none';
        }
      }
      if (profileInitials) profileInitials.style.display = doctor.photo ? 'none' : '';

      openModal(profileModal, button);
    });
  });

  if (profileBook) {
    profileBook.addEventListener('click', function () {
      var doctor = currentDoctor;
      var trigger = profileTrigger;
      closeModal(profileModal);
      window.setTimeout(function () {
        openBooking({
          specialty: doctor ? doctor.bookSpecialty : '',
          doctor: doctor ? doctor.name : ''
        }, trigger);
      }, 40);
    });
  }

  /* ----------------------------------------------------------
     AJUSTES FINAIS
     ---------------------------------------------------------- */
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (window.innerWidth > 1000 && body.classList.contains('menu-open')) setMenu(false);
      updateScroll();
    }, 160);
  });

  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function (event) {
      reduceMotion = event.matches;
      if (reduceMotion) {
        $$('[data-reveal]').forEach(function (el) { el.classList.add('is-visible'); });
      }
    });
  }

  /* Estado inicial */
  updateScroll();
  updateActiveNav();

  /* Se o navegador restaurar a página no meio da rolagem */
  window.addEventListener('pageshow', function () { updateScroll(); });

  document.documentElement.classList.add('has-main');
})();
