/* ==========================================================================
   TVA Motors — core shell behaviour
   Preloader, navigation, theme toggle, scroll reveal, parallax, cursor.
   Component-level interactions live in interactive.js.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ------------------------------------------------------------- preloader */

  const preloader = document.getElementById('preloader');
  const progress = document.getElementById('preloader-progress');
  if (preloader) {
    let width = 0;
    const interval = setInterval(() => {
      if (width >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          preloader.classList.add('preloader-hidden');
          document.body.classList.add('is-loaded');
        }, 260);
      } else {
        width = Math.min(100, width + Math.floor(Math.random() * 20) + 12);
        if (progress) progress.style.width = width + '%';
      }
    }, 40);
    // Never let a stalled asset trap the visitor behind the curtain.
    setTimeout(() => preloader.classList.add('preloader-hidden'), 4000);
  }

  /* ------------------------------------------------------------ active nav */

  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  // A vehicle page has no nav entry of its own — it belongs under Inventory.
  const navPath = currentPath === 'vehicle-detail.html' ? 'inventory.html' : currentPath;
  document.querySelectorAll('header nav a, #nav-drawer nav a').forEach((link) => {
    if (link.getAttribute('href') === navPath) link.classList.add('is-active');
  });

  /* ---------------------------------------------------------- mobile drawer */

  const navDrawer = document.getElementById('nav-drawer');
  const navOpen = document.getElementById('nav-open');
  const navClose = document.getElementById('nav-close');
  const navOverlay = document.getElementById('nav-overlay');

  if (navDrawer && navOpen && navClose && navOverlay) {
    const closedClass = () =>
      document.documentElement.dir === 'rtl' ? 'translate-x-full' : '-translate-x-full';

    const openDrawer = () => {
      navDrawer.classList.remove('-translate-x-full', 'translate-x-full');
      navDrawer.classList.add('translate-x-0');
      navOverlay.classList.remove('hidden');
      requestAnimationFrame(() => navOverlay.classList.remove('opacity-0'));
      document.body.classList.add('overflow-hidden');
      // Stagger the links in for a bit of polish.
      navDrawer.querySelectorAll('nav a').forEach((link, i) => {
        link.style.transition = 'opacity .5s var(--ease), transform .5s var(--ease)';
        link.style.transitionDelay = 80 + i * 55 + 'ms';
        link.style.opacity = '1';
        link.style.transform = 'none';
      });
    };

    const closeDrawer = () => {
      navDrawer.classList.remove('translate-x-0');
      navDrawer.classList.add(closedClass());
      navOverlay.classList.add('opacity-0');
      setTimeout(() => navOverlay.classList.add('hidden'), 300);
      document.body.classList.remove('overflow-hidden');
      navDrawer.querySelectorAll('nav a').forEach((link) => {
        link.style.transitionDelay = '0ms';
        link.style.opacity = '0';
        link.style.transform = 'translateX(-14px)';
      });
    };

    navDrawer.querySelectorAll('nav a').forEach((link) => {
      link.style.opacity = '0';
      link.style.transform = 'translateX(-14px)';
    });

    navOpen.addEventListener('click', openDrawer);
    navClose.addEventListener('click', closeDrawer);
    navOverlay.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navDrawer.classList.contains('translate-x-0')) closeDrawer();
    });
  }

  /* ----------------------------------------------------------- theme toggle */

  // The dark class itself is set in tailwind-config.js during head parsing;
  // here we only keep the toggle icons in sync. Pages that pin their theme with
  // data-force-theme (the auth pages) get no toggle at all.
  const forcedTheme = document.documentElement.hasAttribute('data-force-theme');
  const themeToggles = forcedTheme
    ? []
    : document.querySelectorAll('.theme-toggle');

  const updateIcons = () => {
    const isDark = document.documentElement.classList.contains('dark');
    themeToggles.forEach((toggle) => {
      const sun = toggle.querySelector('.icon-sun');
      const moon = toggle.querySelector('.icon-moon');
      if (!sun || !moon) return;
      sun.classList.toggle('hidden', !isDark);
      moon.classList.toggle('hidden', isDark);
    });
  };

  themeToggles.forEach((toggle) => {
    toggle.setAttribute('aria-label', 'Toggle colour theme');
    toggle.addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('theme', isDark ? 'dark' : 'light'); } catch (e) { /* noop */ }
      updateIcons();
    });
  });

  if (window.lucide) lucide.createIcons();
  updateIcons();

  /* ------------------------------------------------------------ film grain */

  const noise = document.createElement('div');
  noise.className = 'noise-overlay';
  noise.setAttribute('aria-hidden', 'true');
  document.body.appendChild(noise);

  /* ---------------------------------------------------------- scroll reveal */

  const revealTargets = document.querySelectorAll('[data-reveal]');
  revealTargets.forEach((el) => {
    const delay = el.getAttribute('data-reveal-delay');
    if (delay) el.style.transitionDelay = delay + 'ms';
  });

  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealTargets.forEach((el) => el.classList.add('is-in'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    revealTargets.forEach((el) => revealObserver.observe(el));
    // Failsafe: nothing should stay invisible if an observer misfires.
    setTimeout(() => revealTargets.forEach((el) => el.classList.add('is-in')), 5000);
  }

  /* --------------------------------------------------------------- parallax */

  const parallaxLayers = Array.from(document.querySelectorAll('[data-parallax]'));
  if (parallaxLayers.length && !reduceMotion) {
    let ticking = false;
    const render = () => {
      const viewport = window.innerHeight;
      parallaxLayers.forEach((layer) => {
        const speed = parseFloat(layer.getAttribute('data-parallax')) || 0.25;
        const scale = parseFloat(layer.getAttribute('data-parallax-scale')) || 1.12;
        const frame = (layer.parentElement || layer).getBoundingClientRect();
        if (!frame.height) return;

        // Progress runs +1 (layer still below the fold) to -1 (fully scrolled past),
        // so the drift is measured against this layer, not the page scroll offset.
        const travel = (viewport + frame.height) / 2;
        const raw = (frame.top + frame.height / 2 - viewport / 2) / travel;
        const progress = Math.max(-1, Math.min(1, raw));

        // The upscale is the only slack available; capping the drift to it means
        // the image can never slide off its frame and expose the section behind.
        const slack = frame.height * (scale - 1) / 2;
        const amplitude = Math.min(speed * travel, slack);
        const shift = -progress * amplitude;
        layer.style.transform = `translate3d(0, ${shift}px, 0) scale(${scale})`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(render); }
    }, { passive: true });
    render();
  }

  /* ------------------------------------------------- experience hover swap */

  const experienceImg = document.getElementById('experience-img');
  document.querySelectorAll('[data-bg]').forEach((item) => {
    const swap = () => {
      const next = item.getAttribute('data-bg');
      if (experienceImg && next && experienceImg.src !== next) experienceImg.src = next;
    };
    item.addEventListener('mouseenter', swap);
    item.addEventListener('focusin', swap);
  });

  /* -------------------------------------------------------------- accordion */

  const accordions = document.querySelectorAll('.accordion-trigger');
  accordions.forEach((trigger) => {
    const item = trigger.closest('.accordion-item');
    const content = trigger.nextElementSibling;
    trigger.setAttribute('aria-expanded', 'false');

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');

      accordions.forEach((other) => {
        const otherItem = other.closest('.accordion-item');
        otherItem.classList.remove('is-open');
        other.setAttribute('aria-expanded', 'false');
        other.nextElementSibling.style.maxHeight = null;
        const otherIcon = other.querySelector('svg, [data-lucide]');
        if (otherIcon) otherIcon.style.transform = 'rotate(0deg)';
      });

      if (isOpen) return;
      item.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      content.style.maxHeight = content.scrollHeight + 'px';
      const icon = trigger.querySelector('svg, [data-lucide]');
      if (icon) icon.style.transform = 'rotate(45deg)';
    });
  });

  /* ----------------------------------------------------------- custom cursor */

  if (finePointer && !reduceMotion) {
    document.body.classList.add('has-custom-cursor');

    const cursor = document.createElement('div');
    cursor.id = 'custom-cursor';
    const follower = document.createElement('div');
    follower.id = 'custom-cursor-follower';
    [cursor, follower].forEach((el) => {
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    });

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let followerX = mouseX;
    let followerY = mouseY;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      cursor.style.transform = `translate(${mouseX - 4}px, ${mouseY - 4}px)`;
    });

    document.addEventListener('mouseleave', () => {
      cursor.style.opacity = '0';
      follower.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      cursor.style.opacity = '1';
      follower.style.opacity = '1';
    });

    (function trail() {
      followerX += (mouseX - followerX) * 0.16;
      followerY += (mouseY - followerY) * 0.16;
      follower.style.transform = `translate(${followerX - 19}px, ${followerY - 19}px)`;
      requestAnimationFrame(trail);
    })();

    // Delegated so dynamically injected markup (modals, tray) works too.
    const hoverSelector = 'a, button, input, textarea, select, [role="button"], [data-bg], .chip';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverSelector)) document.body.classList.add('cursor-hover');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverSelector)) document.body.classList.remove('cursor-hover');
    });
  }
});
