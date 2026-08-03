/**
 * Shared Tailwind CDN config for every page.
 * Must be loaded with a plain <script> tag immediately AFTER the Tailwind CDN
 * script so the runtime picks it up before it compiles the document.
 */

/* Apply the stored colour scheme while still in <head> so the first paint is
   already correct — otherwise dark-mode users get a white flash.

   A page can opt out of the toggle entirely with data-force-theme on <html>
   (the auth pages are dark-only, since their panels sit on dark photography). */
(function () {
  var root = document.documentElement;
  var forced = root.getAttribute('data-force-theme');
  if (forced) {
    root.classList.toggle('dark', forced === 'dark');
    return;
  }
  try {
    var stored = localStorage.getItem('theme');
    var dark = stored === 'dark' ||
      (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', dark);
  } catch (e) { /* storage blocked */ }
})();

tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary:   '#0A0A0B',
        secondary: '#FFFFFF',
        accent:    '#EAB308',
        accent2:   '#F7D257',
        canvas:    '#F5F4F1',
        lightcard: '#FFFFFF',
        darkcard:  '#111115',
      },
      fontFamily: {
        display: ['"Outfit"', 'sans-serif'],
        body:    ['"Inter"', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.875rem',
        sm:  '0.5rem',
        md:  '0.75rem',
        lg:  '1.125rem',
        xl:  '1.5rem',
        '2xl': '2rem',
      },
      boxShadow: {
        card:  '0 1px 2px rgba(10,10,11,.04), 0 12px 32px -12px rgba(10,10,11,.16)',
        lift:  '0 2px 4px rgba(10,10,11,.06), 0 28px 60px -20px rgba(10,10,11,.28)',
        glow:  '0 0 0 1px rgba(234,179,8,.35), 0 18px 50px -12px rgba(234,179,8,.45)',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(.16,1,.3,1)',
      },
    },
  },
};
