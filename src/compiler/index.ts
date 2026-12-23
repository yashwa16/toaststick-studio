import { API_BASE_URL, apiUrl } from '../config/api'
import type {
  Block,
  Container,
  DocumentAST,
  Section,
  Theme,
} from '../types/schema'

/**
 * Pure Compiler: Compiles DocumentAST -> Standalone, Production HTML5 + Minimal CSS
 * Principle: Zero runtime JavaScript (or minimal 10-line vanilla AJAX for form submission), sub-25 KB payload, 100/100 Lighthouse score.
 */
export function compileToStaticHTML(
  doc: DocumentAST,
  slug?: string,
  options?: { showBranding?: boolean; pageId?: string }
): string {
  const themeCSS = generateThemeCSS(doc.theme)

  // Use requested pageId, or home page sections, or doc.sections
  const targetPage =
    doc.pages && doc.pages.length > 0
      ? (options?.pageId
          ? doc.pages.find((p) => p.id === options.pageId)
          : doc.pages.find((p) => p.isHome)) || doc.pages[0]
      : null

  const isHomePage = !targetPage || targetPage.isHome || targetPage.slug === '/' || targetPage.slug === ''
  const resolveHref = (rawUrl: string): string => {
    if (!rawUrl) return '#'
    if (
      rawUrl.startsWith('http://') ||
      rawUrl.startsWith('https://') ||
      rawUrl.startsWith('mailto:') ||
      rawUrl.startsWith('tel:') ||
      rawUrl.startsWith('#')
    ) {
      return rawUrl
    }

    // Handle '/#anchor' links cleanly across multi-page static exports
    const hashIdx = rawUrl.indexOf('#')
    const basePart = hashIdx >= 0 ? rawUrl.slice(0, hashIdx) : rawUrl
    const hashPart = hashIdx >= 0 ? rawUrl.slice(hashIdx) : ''

    const normalized = basePart.startsWith('/') ? basePart : `/${basePart}`
    const matchedPage = doc.pages?.find(
      (p) => p.slug === basePart || p.slug === normalized || `/${p.slug.replace(/^\/+/, '')}` === normalized
    )

    if (matchedPage) {
      const clean = matchedPage.slug.replace(/^\/+|\/+$/g, '')
      if (matchedPage.isHome || !clean) {
        return (isHomePage ? 'index.html' : '../index.html') + hashPart
      }
      return (isHomePage ? `${clean}/index.html` : `../${clean}/index.html`) + hashPart
    }

    if (normalized === '/') {
      return (isHomePage ? 'index.html' : '../index.html') + hashPart
    }

    return rawUrl
  }

  const sectionsToRender = targetPage ? targetPage.sections : doc.sections
  const hasMultiplePages = !!(doc.pages && doc.pages.length > 1)
  const useInlinePageSwitcher = !slug && hasMultiplePages

  const navbarHTML = renderNavbar(doc, resolveHref)
  const sectionsHTML = useInlinePageSwitcher
    ? doc.pages!
        .map((pg) => {
          const clean = pg.slug.replace(/^\/+|\/+$/g, '')
          const key = pg.isHome || !clean ? 'index.html' : `${clean}/index.html`
          const active = pg.id === targetPage?.id
          const inner = pg.sections.map((s) => renderSection(s, slug, resolveHref)).join('\n')
          return `<div class="ts-page" data-page="${key}" style="display:${active ? 'block' : 'none'};">\n${inner}\n</div>`
        })
        .join('\n')
    : sectionsToRender.map((s) => renderSection(s, slug, resolveHref)).join('\n')
  const footerHTML = renderFooter(doc, resolveHref)

  const allSectionsForScripts = useInlinePageSwitcher
    ? doc.pages!.flatMap((p) => p.sections)
    : sectionsToRender
  const hasForm = allSectionsForScripts.some((s) =>
    s.containers.some((c) => c.blocks.some((b) => b.type === 'form'))
  )
  const hasCarousel = allSectionsForScripts.some((s) =>
    s.containers.some((c) => c.blocks.some((b) => b.type === 'carousel'))
  )

  const showBranding = options?.showBranding !== false

  const brandingHTML = showBranding
    ? `  <!-- Toaststick Branding Badge -->
  <footer style="margin-top: 3rem; padding: 2rem 1rem; text-align: center; border-top: 1px solid color-mix(in srgb, var(--text-color, #18181b) 15%, transparent);">
    <a href="${API_BASE_URL}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 7px; padding: 6px 14px; background: rgba(255,255,255,0.9); border: 1px solid rgba(0,0,0,0.08); border-radius: 9999px; font-size: 11px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-weight: 500; color: #52525b; text-decoration: none; transition: all 0.2s ease;">
      <img src="${API_BASE_URL}/toaststick-icon.png" alt="Toaststick" style="width: 14px; height: 14px; object-fit: contain; display: inline-block; vertical-align: middle;" />
      <span>Made with <strong style="color: #0d112d; font-weight: 700;">Toaststick</strong></span>
    </a>
  </footer>`
    : ''

  const formScript = hasForm
    ? `  <script>
    document.addEventListener('submit', function(e) {
      if (e.target && e.target.classList.contains('contact-form')) {
        e.preventDefault();
        var form = e.target;
        var btn = form.querySelector('button[type="submit"]');
        var oldText = btn.innerText;
        btn.disabled = true;
        btn.innerText = 'Submitting...';
        var formData = new FormData(form);
        var data = {};
        var siteSlug = formData.get('site_slug') || window.location.pathname.split('/')[2] || '${escapeHTML(slug || '')}';
        formData.forEach(function(val, key) {
          if (key !== 'site_slug') data[key] = val;
        });
        fetch('${apiUrl('/api/forms/submit')}', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ site_slug: siteSlug, data: data })
        }).then(function(r) { return r.json(); }).then(function(res) {
          if (res.success) {
            form.innerHTML = '<div style="padding: 1.25rem; border-radius: var(--radius); background: #ecfdf5; color: #065f46; font-weight: 600; text-align: center; border: 1px solid #a7f3d0;">✓ ' + (form.getAttribute('data-success') || 'Thank you! Your message has been received.') + '</div>';
          } else {
            alert(res.message || 'Error submitting form.');
            btn.disabled = false;
            btn.innerText = oldText;
          }
        }).catch(function() {
          alert('Network error submitting form.');
          btn.disabled = false;
          btn.innerText = oldText;
        });
      }
    });
  </script>`
    : ''

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHTML(doc.title)}</title>
  <meta name="description" content="${escapeHTML(doc.description)}">
  ${doc.favicon ? `<link rel="icon" href="${escapeHTML(doc.favicon)}">` : ''}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&family=Playfair+Display:wght@500;600;700;800&family=Roboto:wght@400;500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    /* CSS Reset & System Fallbacks */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { overflow-x: clip; }
    body {
      font-family: var(--font-stack, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
      background-color: var(--bg-color, #ffffff);
      color: var(--text-color, #111827);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    img { max-width: 100%; height: auto; display: block; }
    .text-center img { margin-left: auto; margin-right: auto; }
    .text-right img { margin-left: auto; margin-right: 0; }
    .image-caption { display: block; font-size: 0.75rem; opacity: 0.7; margin-top: 0.5rem; }
    a { color: inherit; text-decoration: none; }
    h1, h2, h3, h4, p { overflow-wrap: break-word; }
    
    /* Layout Containers (Full-Width Modern Website) */
    .page-wrapper { width: 100%; min-height: 100vh; display: flex; flex-direction: column; }
    .section-block { width: 100%; padding: 2rem clamp(1.25rem, 4vw, 3rem); }
    .container-stack { width: 100%; max-width: 1440px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .container-columns-2 { width: 100%; max-width: 1440px; margin: 0 auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; align-items: start; }
    .container-columns-3 { width: 100%; max-width: 1440px; margin: 0 auto; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem; align-items: start; }
    
    /* Typography (matched to Canvas.tsx with readable prose widths) */
    h1 { font-size: clamp(2rem, 3.6vw, 3rem); font-weight: 800; letter-spacing: -0.025em; line-height: 1.15; }
    h2 { font-size: clamp(1.5rem, 2.5vw, 2.15rem); font-weight: 700; letter-spacing: -0.025em; line-height: 1.2; }
    h3 { font-size: clamp(1.25rem, 2vw, 1.5rem); font-weight: 700; line-height: 1.25; }
    h4 { font-size: 1.25rem; font-weight: 700; line-height: 1.25; }
    h1.text-center, h2.text-center, h3.text-center, h4.text-center { max-width: 56rem; margin-left: auto; margin-right: auto; }
    p.text-center { max-width: 44rem; margin-left: auto; margin-right: auto; }
    .text-sm { font-size: 0.875rem; line-height: 1.6; opacity: 0.85; }
    .text-base { font-size: 1rem; line-height: 1.6; opacity: 0.85; }
    .text-lg { font-size: 1.125rem; line-height: 1.6; opacity: 0.85; }
    .text-xl { font-size: 1.25rem; line-height: 1.6; opacity: 0.85; }

    /* Elements */
    .text-center { text-align: center; }
    .text-left { text-align: left; }
    .text-right { text-align: right; }
    .text-justify { text-align: justify; }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      max-width: 100%;
      padding: 0.625rem 1.25rem;
      font-size: 0.875rem;
      font-weight: 600;
      border-radius: var(--radius, 0.5rem);
      transition: all 0.2s ease;
      cursor: pointer;
    }
    .btn-primary { background-color: var(--primary-color, #000); color: var(--primary-text, #fff); border: 1px solid transparent; }
    .btn-primary:hover { opacity: 0.9; transform: translateY(-1px); }
    .btn-secondary { background-color: var(--accent-color, #3b82f6); color: var(--accent-text, #fff); border: 1px solid transparent; }
    .btn-outline { background: transparent; color: var(--primary-color, var(--text-color, #000)); border: 2px solid var(--primary-color, #000); }
    .btn-sm { padding: 0.45rem 1rem; font-size: 0.8125rem; }
    
    /* Header / Navbar Styles (Full-Width) */
    .site-header { width: 100%; margin-bottom: 0; }
    .header-sticky { position: sticky; top: 0; z-index: 50; background-color: var(--bg-color, #ffffff); }
    .header-floating-pill.header-sticky { top: 1rem; background: rgba(255, 255, 255, 0.85); }
    .header-inner { width: 100%; max-width: 1440px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem 1.5rem; }
    .header-brand { font-weight: 700; font-size: 1rem; letter-spacing: -0.025em; padding: 0.125rem 0.25rem; text-decoration: none; color: inherit; }
    .header-nav { display: flex; align-items: center; flex-wrap: wrap; gap: 0.75rem 1.5rem; }
    .nav-link { font-size: 0.875rem; font-weight: 500; padding: 0.125rem 0.375rem; color: inherit; opacity: 0.75; text-decoration: none; transition: opacity 0.2s; }
    .nav-link:hover { opacity: 1; }
    .nav-cta { margin-left: 0.25rem; }

    /* Minimal Split */
    .header-minimal-split { padding: 1rem clamp(1.25rem, 4vw, 3rem); border-bottom: 1px solid rgba(128,128,128,0.28); border-bottom-color: color-mix(in srgb, var(--text-color, #18181b) 20%, transparent); }

    /* Floating Pill */
    .header-floating-pill {
      max-width: 36rem;
      margin: 1rem auto;
      padding: 0.6rem 1.25rem;
      border-radius: 9999px;
      background: rgba(255, 255, 255, 0.85);
      color: #18181b;
      backdrop-filter: blur(12px);
      border: 1px solid rgba(128,128,128,0.25);
      box-shadow: 0 4px 20px rgba(0,0,0,0.04);
    }

    /* Centered Brand */
    .header-centered-brand .header-inner { flex-direction: column; gap: 0.75rem; text-align: center; }
    .header-centered-brand { padding: 1.25rem clamp(1.25rem, 4vw, 3rem); border-bottom: 1px solid rgba(128,128,128,0.28); border-bottom-color: color-mix(in srgb, var(--text-color, #18181b) 20%, transparent); }

    /* Transparent */
    .header-transparent { padding: 1rem clamp(1.25rem, 4vw, 3rem); }

    /* Full Width */
    .header-full-width { padding: 1rem clamp(1.25rem, 4vw, 3rem); border-bottom: 1px solid rgba(128,128,128,0.28); border-bottom-color: color-mix(in srgb, var(--text-color, #18181b) 20%, transparent); }

    /* Footer Styles (Full-Width) */
    .site-footer { width: 100%; margin-top: auto; padding: 2rem clamp(1.25rem, 4vw, 3rem); border-top: 1px solid rgba(128,128,128,0.28); border-top-color: color-mix(in srgb, var(--text-color, #18181b) 20%, transparent); }
    .footer-minimal { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem 1rem; font-size: 0.8125rem; opacity: 0.75; }
    .footer-minimal .footer-links { display: flex; flex-wrap: wrap; gap: 1rem; }
    .footer-socials-centered { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
    .footer-socials { display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; font-size: 0.875rem; opacity: 0.8; }
    .footer-copyright { font-size: 0.8125rem; opacity: 0.65; }
    .footer-columns { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2rem; font-size: 0.875rem; }
    .footer-heading { font-weight: 600; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.55; margin-bottom: 0.75rem; }

    /* Responsive Breakpoints */
    @media (max-width: 768px) {
      .section-block { padding: 1.5rem 1.25rem; }
      .header-minimal-split, .header-centered-brand, .header-transparent, .header-full-width, .site-footer { padding-left: 1.25rem; padding-right: 1.25rem; }
      .container-columns-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      .section-block { padding: 1.25rem 1rem; }
      .header-minimal-split, .header-centered-brand, .header-transparent, .header-full-width, .site-footer { padding-left: 1rem; padding-right: 1rem; }
      h1 { font-size: 1.875rem; }
      h2 { font-size: 1.5rem; }
      h3 { font-size: 1.25rem; }
      h4 { font-size: 1.125rem; }
      .container-columns-2, .container-columns-3, .footer-columns { grid-template-columns: minmax(0, 1fr); }
      .header-inner { flex-direction: column; align-items: flex-start; }
      .header-centered-brand .header-inner { align-items: center; }
      .header-nav { width: 100%; }
      .footer-minimal { flex-direction: column; align-items: flex-start; }
      .contact-form { padding: 1.25rem; }
    }

    /* Form */
    .contact-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      width: 100%;
      max-width: 36rem;
      margin: 0 auto;
      padding: 1.75rem;
      border: 1px solid rgba(128, 128, 128, 0.25);
      border-radius: var(--radius, 0.5rem);
      background: rgba(128, 128, 128, 0.08);
    }
    .form-group { display: flex; flex-direction: column; gap: 0.375rem; text-align: left; }
    .form-label { font-size: 0.75rem; font-weight: 600; opacity: 0.9; }
    .form-input, .form-textarea {
      padding: 0.75rem;
      border: 1px solid rgba(128, 128, 128, 0.3);
      border-radius: var(--radius, 0.375rem);
      font-family: inherit;
      font-size: 0.875rem;
      background: rgba(255, 255, 255, 0.94);
      color: #18181b;
    }
    .form-input:focus, .form-textarea:focus { outline: 2px solid var(--primary-color, #000); }
    
    /* Spacers */
    .spacer-sm { height: 16px; }
    .spacer-md { height: 32px; }
    .spacer-lg { height: 64px; }
    .spacer-xl { height: 96px; }

    /* Carousel */
    .ts-carousel { position: relative; width: 100%; overflow: hidden; border-radius: var(--radius, 0.5rem); background: rgba(128,128,128,0.08); }
    .ts-carousel-slide { display: none; position: relative; width: 100%; }
    .ts-carousel-slide.is-active { display: block; }
    .ts-carousel-slide img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .ts-carousel-caption { position: absolute; left: 0; right: 0; bottom: 0; padding: 1.25rem 1.5rem; background: linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0)); color: #fff; text-align: left; }
    .ts-carousel-caption strong { display: block; font-size: 1.125rem; line-height: 1.25; }
    .ts-carousel-caption span { display: block; font-size: 0.875rem; opacity: 0.9; margin-top: 0.25rem; }
    .ts-carousel-btn { position: absolute; top: 50%; transform: translateY(-50%); width: 2.25rem; height: 2.25rem; border-radius: 9999px; border: none; background: rgba(255,255,255,0.92); color: #18181b; font-size: 1.25rem; line-height: 1; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.18); z-index: 5; }
    .ts-carousel-btn:hover { background: #fff; }
    .ts-carousel-prev { left: 0.75rem; }
    .ts-carousel-next { right: 0.75rem; }
    .ts-carousel-dots { position: absolute; bottom: 0.75rem; left: 50%; transform: translateX(-50%); display: flex; gap: 0.4rem; z-index: 5; }
    .ts-carousel-dot { width: 0.5rem; height: 0.5rem; border-radius: 9999px; border: none; background: rgba(255,255,255,0.5); cursor: pointer; padding: 0; }
    .ts-carousel-dot.is-active { background: #fff; transform: scale(1.2); }

    /* Cards & Testimonials */
    .ts-card { border: 1px solid rgba(128,128,128,0.22); border-radius: var(--radius, 0.5rem); overflow: hidden; background: rgba(128,128,128,0.06); display: flex; flex-direction: column; height: 100%; }
    .ts-card-media { width: 100%; aspect-ratio: 16 / 9; overflow: hidden; }
    .ts-card-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .ts-card-body { padding: 1.5rem; display: flex; flex-direction: column; gap: 0.625rem; flex: 1; }
    .ts-card-eyebrow { font-size: 0.6875rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.6; }
    .ts-card-title { font-size: 1.25rem; font-weight: 700; line-height: 1.3; }
    .ts-card-desc { font-size: 0.875rem; line-height: 1.6; opacity: 0.82; flex: 1; }
    .ts-testimonial { border: 1px solid rgba(128,128,128,0.22); border-radius: var(--radius, 0.5rem); padding: 2rem; background: rgba(128,128,128,0.06); display: flex; flex-direction: column; gap: 1rem; }
    .ts-testimonial-quote { font-size: 1.125rem; font-weight: 500; line-height: 1.6; }
    .ts-testimonial-meta { display: flex; align-items: center; gap: 0.75rem; }
    .ts-testimonial-avatar { width: 2.5rem; height: 2.5rem; border-radius: 9999px; object-fit: cover; }
    .ts-embed { position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; border-radius: var(--radius, 0.5rem); background: rgba(0,0,0,0.08); }
    .ts-embed iframe, .ts-embed video { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; object-fit: cover; }

    /* Column split overrides on mobile */
    @media (max-width: 768px) {
      .container-columns-2.has-ratio { grid-template-columns: minmax(0, 1fr) !important; }
    }

    /* Theme Variables */
    ${themeCSS}
  </style>
</head>
<body>
  <div class="page-wrapper">
    ${navbarHTML}
    ${sectionsHTML}
    ${footerHTML}
  </div>
${brandingHTML}
${formScript}
${hasCarousel ? `  <script>
    (function() {
      document.querySelectorAll('.ts-carousel').forEach(function(el) {
        var slides = el.querySelectorAll('.ts-carousel-slide');
        var dots = el.querySelectorAll('.ts-carousel-dot');
        if (slides.length <= 1) return;
        var idx = 0;
        function show(n) {
          idx = (n + slides.length) % slides.length;
          slides.forEach(function(s, i) { s.classList.toggle('is-active', i === idx); });
          dots.forEach(function(d, i) { d.classList.toggle('is-active', i === idx); });
        }
        var prev = el.querySelector('.ts-carousel-prev');
        var next = el.querySelector('.ts-carousel-next');
        if (prev) prev.addEventListener('click', function() { show(idx - 1); });
        if (next) next.addEventListener('click', function() { show(idx + 1); });
        dots.forEach(function(d, i) { d.addEventListener('click', function() { show(i); }); });
        if (el.getAttribute('data-autoplay') === 'true') {
          var ms = parseInt(el.getAttribute('data-interval') || '4000', 10) || 4000;
          setInterval(function() { show(idx + 1); }, ms);
        }
      });
    })();
  </script>` : ''}
${useInlinePageSwitcher ? `  <script>
    (function() {
      var pages = document.querySelectorAll('.ts-page');
      function showPage(key, hash) {
        var found = false;
        pages.forEach(function(p) {
          var match = p.getAttribute('data-page') === key;
          p.style.display = match ? 'block' : 'none';
          if (match) found = true;
        });
        if (!found && pages[0]) pages[0].style.display = 'block';
        if (hash) {
          var target = document.getElementById(hash.replace('#', ''));
          if (target) { target.scrollIntoView({ behavior: 'smooth' }); return; }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      document.addEventListener('click', function(e) {
        var a = e.target.closest('a[href]');
        if (!a) return;
        var href = a.getAttribute('href') || '';
        if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
        if (href.startsWith('#')) {
          var el = document.getElementById(href.slice(1));
          if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }); }
          return;
        }
        var parts = href.split('#');
        var path = parts[0].replace(/^\\.\\.\\//, '').replace(/^\\.\\//, '');
        var hash = parts[1] ? '#' + parts[1] : '';
        if (path && (path === 'index.html' || path.endsWith('/index.html'))) {
          e.preventDefault();
          showPage(path, hash);
        }
      });
    })();
  </script>` : ''}
</body>
</html>`
}

function renderNavbar(doc: DocumentAST, resolveHref: (url: string) => string): string {
  const nav = doc.navbar
  if (!nav || !nav.enabled) return ''

  const layout = nav.layout || 'minimal-split'
  const brand = escapeHTML(nav.brandText || doc.title || 'Brand')
  const links =
    nav.links && nav.links.length > 0
      ? nav.links
      : (doc.pages || []).map((p) => ({
          id: `nl-${p.id}`,
          label: p.title,
          url: p.slug,
          isExternal: false,
        }))

  const linksHTML = links
    .map(
      (l) =>
        `<a href="${escapeHTML(resolveHref(l.url))}" class="nav-link">${escapeHTML(l.label)}</a>`
    )
    .join('\n        ')

  const ctaHTML = nav.ctaButton?.enabled
    ? `<a href="${escapeHTML(resolveHref(nav.ctaButton.url))}" class="btn btn-${nav.ctaButton.variant || 'primary'} btn-sm nav-cta">${escapeHTML(nav.ctaButton.label)}</a>`
    : ''

  return `  <!-- Site Header / Navbar (${layout}) -->
  <header class="site-header header-${layout}${nav.sticky ? ' header-sticky' : ''}">
    <div class="header-inner">
      <a href="${escapeHTML(resolveHref('/'))}" class="header-brand">${brand}</a>
      <nav class="header-nav">
        ${linksHTML}
        ${ctaHTML}
      </nav>
    </div>
  </header>`
}

function renderFooter(doc: DocumentAST, resolveHref: (url: string) => string): string {
  const footer = doc.footer
  if (!footer || !footer.enabled) return ''

  const layout = footer.layout || 'minimal'
  const copyright = escapeHTML(
    footer.copyrightText || `© ${new Date().getFullYear()} All rights reserved.`
  )
  const links =
    footer.links && footer.links.length > 0
      ? footer.links
      : (doc.pages || []).map((p) => ({
          id: `fl-${p.id}`,
          label: p.title,
          url: p.slug,
          isExternal: false,
        }))

  if (layout === 'socials-centered') {
    const socialsList =
      footer.socials && footer.socials.length > 0
        ? footer.socials
        : [
            { platform: 'twitter', url: 'https://x.com' },
            { platform: 'instagram', url: 'https://instagram.com' },
            { platform: 'linkedin', url: 'https://linkedin.com' },
          ]

    const socialsHTML = socialsList
      .map((s) => {
        const label = s.platform === 'twitter' ? 'X / Twitter' : s.platform.charAt(0).toUpperCase() + s.platform.slice(1)
        return `<a href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`
      })
      .join('\n      <span>•</span>\n      ')

    return `  <!-- Site Footer (socials-centered) -->
  <footer class="site-footer footer-socials-centered">
    <div class="footer-brand" style="font-weight: 700; font-size: 0.95rem;">${escapeHTML(
      doc.navbar?.brandText || doc.title
    )}</div>
    <div class="footer-socials">
      ${socialsHTML}
    </div>
    <div class="footer-copyright">${copyright}</div>
  </footer>`
  }

  if (layout === 'columns') {
    const linksHTML = links
      .map((l) => `<a href="${escapeHTML(resolveHref(l.url))}">${escapeHTML(l.label)}</a>`)
      .join('<br>')

    return `  <!-- Site Footer (columns) -->
  <footer class="site-footer footer-columns">
    <div class="footer-col">
      <div style="font-weight: 700; margin-bottom: 0.5rem;">${escapeHTML(
        doc.navbar?.brandText || doc.title
      )}</div>
      <p style="opacity: 0.7; font-size: 0.8125rem;">${escapeHTML(doc.description || '')}</p>
    </div>
    <div class="footer-col">
      <div class="footer-heading">Pages</div>
      <div class="footer-links" style="line-height: 1.8;">${linksHTML}</div>
    </div>
    <div class="footer-col">
      <div class="footer-heading">Legal</div>
      <div class="footer-copyright">${copyright}</div>
    </div>
  </footer>`
  }

  // Default: minimal
  const linksHTML = links
    .map((l) => `<a href="${escapeHTML(resolveHref(l.url))}" class="footer-link">${escapeHTML(l.label)}</a>`)
    .join(' ')

  return `  <!-- Site Footer (minimal) -->
  <footer class="site-footer footer-minimal">
    <div class="footer-copyright">${copyright}</div>
    <div class="footer-links">${linksHTML}</div>
  </footer>`
}

function generateThemeCSS(theme: Theme): string {
  const fontMap: Record<string, string> = {
    inter: '"Inter", sans-serif',
    roboto: '"Roboto", sans-serif',
    playfair: '"Playfair Display", Georgia, serif',
    'space-grotesk': '"Space Grotesk", sans-serif',
    outfit: '"Outfit", sans-serif',
    system: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }

  const radiusMap: Record<string, string> = {
    none: '0px',
    sm: '0.25rem',
    md: '0.5rem',
    lg: '1rem',
    full: '9999px',
  }

  const isLightHex = (hex: string) => {
    const clean = hex?.replace('#', '') || ''
    if (clean.length !== 6) return false
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.65
  }

  return `:root {
    --bg-color: ${theme.backgroundColor};
    --text-color: ${theme.textColor};
    --primary-color: ${theme.primaryColor};
    --primary-text: ${isLightHex(theme.primaryColor) ? '#18181b' : '#ffffff'};
    --accent-color: ${theme.accentColor};
    --accent-text: ${isLightHex(theme.accentColor) ? '#18181b' : '#ffffff'};
    --font-stack: ${fontMap[theme.fontFamily] || fontMap.inter};
    --radius: ${radiusMap[theme.borderRadius] || radiusMap.md};
  }`
}

function renderSection(section: Section, slug: string | undefined, resolveHref: (url: string) => string): string {
  const containersHTML = section.containers.map((c) => renderContainer(c, slug, resolveHref)).join('\n')
  const padYMap: Record<string, string> = {
    none: '0',
    sm: '1.5rem',
    md: '2.5rem',
    lg: '3.5rem',
  }
  const styles: string[] = ['position: relative']
  if (section.backgroundColor) styles.push(`background-color: ${section.backgroundColor}`)
  if (section.backgroundImage) {
    styles.push(`background-image: url('${escapeHTML(section.backgroundImage)}')`)
    styles.push('background-size: cover')
    styles.push(`background-position: ${section.backgroundPosition || 'center'}`)
    styles.push('background-repeat: no-repeat')
  }
  if (section.textColor) styles.push(`color: ${section.textColor}`)
  if (section.paddingY) {
    const py = padYMap[section.paddingY] ?? '2rem'
    styles.push(`padding-top: ${py}`)
    styles.push(`padding-bottom: ${py}`)
  }
  if (section.minHeight && section.minHeight > 0) {
    styles.push(`min-height: ${Math.round(section.minHeight)}px`)
    styles.push('display: flex')
    styles.push('flex-direction: column')
    styles.push('justify-content: center')
  }
  if (section.marginTop) {
    styles.push(`margin-top: ${Math.round(section.marginTop)}px`)
  }
  if (section.zIndex !== undefined) {
    styles.push(`z-index: ${Math.round(section.zIndex)}`)
  } else if (section.marginTop && section.marginTop < 0) {
    styles.push('z-index: 10')
  }

  const overlayPct = section.backgroundImage ? Math.min(95, Math.max(0, section.backgroundOverlay ?? 0)) : 0
  const overlayHTML =
    overlayPct > 0
      ? `  <div style="position: absolute; inset: 0; background-color: ${section.backgroundOverlayColor || '#000000'}; opacity: ${(overlayPct / 100).toFixed(2)}; pointer-events: none;"></div>\n`
      : ''

  const wrappedContainers = overlayHTML
    ? `${overlayHTML}  <div style="position: relative; z-index: 1;">\n${containersHTML}\n  </div>`
    : containersHTML

  return `<section id="${escapeHTML(section.slug)}" class="section-block" style="${styles.join('; ')};">\n${wrappedContainers}\n</section>`
}

function renderContainer(container: Container, slug: string | undefined, resolveHref: (url: string) => string): string {
  const gapMap: Record<string, string> = { sm: '0.75rem', md: '1.25rem', lg: '2rem' }
  const vAlignMap: Record<string, string> = { start: 'start', center: 'center', end: 'end' }
  const styles: string[] = []
  let classes = `container-${container.layout}`
  if (container.gap && gapMap[container.gap]) {
    styles.push(`gap: ${gapMap[container.gap]}`)
  }
  if (container.layout !== 'stack' && container.verticalAlign && vAlignMap[container.verticalAlign]) {
    styles.push(`align-items: ${vAlignMap[container.verticalAlign]}`)
  }
  if (container.layout === 'columns-2' && (container.columnRatio === '1-2' || container.columnRatio === '2-1')) {
    classes += ' has-ratio'
    styles.push(
      container.columnRatio === '1-2'
        ? 'grid-template-columns: minmax(0, 1fr) minmax(0, 2fr)'
        : 'grid-template-columns: minmax(0, 2fr) minmax(0, 1fr)'
    )
  }
  const styleAttr = styles.length > 0 ? ` style="${styles.join('; ')};"` : ''
  const blocksHTML = container.blocks.map((b) => renderBlock(b, slug, resolveHref)).join('\n')
  return `  <div class="${classes}"${styleAttr}>\n${blocksHTML}\n  </div>`
}

function renderBlock(block: Block, slug: string | undefined, resolveHref: (url: string) => string): string {
  const alignClass = `text-${block.align}`
  const custom = block.customClasses ? ` ${block.customClasses}` : ''

  switch (block.type) {
    case 'heading': {
      const Tag = block.level
      const colorStyle = block.color ? ` style="color: ${block.color};"` : ''
      return `    <${Tag} class="${alignClass}${custom}"${colorStyle}>${escapeHTML(block.text)}</${Tag}>`
    }
    case 'text': {
      const colorStyle = block.color ? ` style="color: ${block.color};"` : ''
      return `    <p class="${alignClass} text-${block.size}${custom}"${colorStyle}>${escapeHTML(block.content)}</p>`
    }
    case 'button': {
      return `    <div class="${alignClass}">
      <a href="${escapeHTML(resolveHref(block.url))}" target="${block.target || '_self'}" class="btn btn-${block.variant} btn-${block.size}${custom}">
        ${escapeHTML(block.label)}
      </a>
    </div>`
    }
    case 'image': {
      const aspectStyleMap: Record<string, string> = {
        square: 'width: 100%; aspect-ratio: 1 / 1; object-fit: cover;',
        video: 'width: 100%; aspect-ratio: 16 / 9; object-fit: cover;',
        portrait: 'width: 100%; aspect-ratio: 4 / 5; object-fit: cover;',
      }
      const aspectStyle = aspectStyleMap[block.aspectRatio || 'auto'] || ''
      return `    <div class="${alignClass}">
      <img src="${escapeHTML(block.url)}" alt="${escapeHTML(block.alt)}" loading="lazy" style="border-radius: var(--radius); ${aspectStyle}">
      ${block.caption ? `<small class="image-caption">${escapeHTML(block.caption)}</small>` : ''}
    </div>`
    }
    case 'divider': {
      return `    <hr style="border: none; border-top: ${block.thickness}px ${block.style} ${block.color || 'var(--text-color)'}; opacity: 0.2; margin: 1.5rem 0;">`
    }
    case 'spacer': {
      return `    <div class="spacer-${block.height}"></div>`
    }
    case 'carousel': {
      const aspectMap: Record<string, string> = {
        video: 'aspect-ratio: 16 / 9;',
        square: 'aspect-ratio: 1 / 1;',
        portrait: 'aspect-ratio: 4 / 5;',
        auto: '',
      }
      const aspectStyle = aspectMap[block.aspectRatio || 'video'] || ''
      const slides = block.slides || []
      if (slides.length === 0) return ''
      const slidesHTML = slides
        .map(
          (s, i) => `      <div class="ts-carousel-slide${i === 0 ? ' is-active' : ''}" style="${aspectStyle}">
        <img src="${escapeHTML(s.url)}" alt="${escapeHTML(s.alt || s.title || 'Slide')}" loading="lazy">
        ${s.title || s.caption ? `<div class="ts-carousel-caption">${s.title ? `<strong>${escapeHTML(s.title)}</strong>` : ''}${s.caption ? `<span>${escapeHTML(s.caption)}</span>` : ''}</div>` : ''}
      </div>`
        )
        .join('\n')
      const arrowsHTML =
        block.showArrows !== false && slides.length > 1
          ? `      <button type="button" class="ts-carousel-btn ts-carousel-prev" aria-label="Previous">&#8249;</button>
      <button type="button" class="ts-carousel-btn ts-carousel-next" aria-label="Next">&#8250;</button>`
          : ''
      const dotsHTML =
        block.showDots !== false && slides.length > 1
          ? `      <div class="ts-carousel-dots">${slides.map((_, i) => `<button type="button" class="ts-carousel-dot${i === 0 ? ' is-active' : ''}" aria-label="Slide ${i + 1}"></button>`).join('')}</div>`
          : ''
      return `    <div class="ts-carousel${custom}" data-autoplay="${block.autoplay ? 'true' : 'false'}" data-interval="${block.intervalMs || 4000}">
${slidesHTML}
${arrowsHTML}
${dotsHTML}
    </div>`
    }
    case 'card': {
      const cardStyles: string[] = []
      if (block.backgroundColor) cardStyles.push(`background-color: ${block.backgroundColor}`)
      if (block.textColor) cardStyles.push(`color: ${block.textColor}`)
      if (block.borderColor) cardStyles.push(`border-color: ${block.borderColor}`)
      const cardStyleAttr = cardStyles.length > 0 ? ` style="${cardStyles.join('; ')};"` : ''
      const mediaHTML = block.imageUrl
        ? `      <div class="ts-card-media"><img src="${escapeHTML(block.imageUrl)}" alt="${escapeHTML(block.title)}" loading="lazy"></div>\n`
        : ''
      const eyebrowHTML = block.eyebrow ? `        <div class="ts-card-eyebrow">${escapeHTML(block.eyebrow)}</div>\n` : ''
      const btnHTML = block.buttonLabel
        ? `        <div style="padding-top: 0.5rem;"><a href="${escapeHTML(resolveHref(block.buttonUrl || '#'))}" class="btn btn-primary btn-sm">${escapeHTML(block.buttonLabel)}</a></div>\n`
        : ''
      return `    <div class="ts-card ${alignClass}${custom}"${cardStyleAttr}>
${mediaHTML}      <div class="ts-card-body">
${eyebrowHTML}        <div class="ts-card-title">${escapeHTML(block.title)}</div>
        <div class="ts-card-desc">${escapeHTML(block.description)}</div>
${btnHTML}      </div>
    </div>`
    }
    case 'testimonial': {
      const alignItems = block.align === 'center' ? 'align-items: center;' : block.align === 'right' ? 'align-items: flex-end;' : 'align-items: flex-start;'
      const avatarHTML = block.avatarUrl
        ? `<img src="${escapeHTML(block.avatarUrl)}" alt="${escapeHTML(block.author)}" class="ts-testimonial-avatar" loading="lazy">`
        : ''
      return `    <blockquote class="ts-testimonial ${alignClass}${custom}" style="${alignItems}">
      <p class="ts-testimonial-quote">“${escapeHTML(block.quote)}”</p>
      <div class="ts-testimonial-meta">
        ${avatarHTML}
        <div style="text-align: left;">
          <div style="font-weight: 700; font-size: 0.875rem;">${escapeHTML(block.author)}</div>
          ${block.role ? `<div style="font-size: 0.75rem; opacity: 0.65;">${escapeHTML(block.role)}</div>` : ''}
        </div>
      </div>
    </blockquote>`
    }
    case 'embed': {
      const raw = (block.url || '').trim()
      if (!raw) return ''
      if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(raw)) {
        return `    <div class="ts-embed${custom}"><video src="${escapeHTML(raw)}" controls></video></div>`
      }
      let src = raw
      const yt = raw.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/)
      if (yt) src = `https://www.youtube.com/embed/${yt[1]}`
      const vm = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/)
      if (vm) src = `https://player.vimeo.com/video/${vm[1]}`
      return `    <div class="ts-embed${custom}"><iframe src="${escapeHTML(src)}" allowfullscreen></iframe></div>`
    }
    case 'form': {
      const fieldsHTML = block.fields
        .map((f) => {
          if (f.type === 'textarea') {
            return `        <div class="form-group">
          <label class="form-label">${escapeHTML(f.label)}</label>
          <textarea name="${escapeHTML(f.id)}" placeholder="${escapeHTML(f.placeholder || '')}" ${f.required ? 'required' : ''} class="form-textarea" rows="4"></textarea>
        </div>`
          }
          return `        <div class="form-group">
          <label class="form-label">${escapeHTML(f.label)}</label>
          <input type="${f.type}" name="${escapeHTML(f.id)}" placeholder="${escapeHTML(f.placeholder || '')}" ${f.required ? 'required' : ''} class="form-input">
        </div>`
        })
        .join('\n')

      const formAlignStyle =
        block.align === 'left'
          ? ' style="margin-left: 0; margin-right: auto;"'
          : block.align === 'right'
          ? ' style="margin-left: auto; margin-right: 0;"'
          : ''

      return `    <form class="contact-form"${formAlignStyle} data-success="${escapeHTML(block.successMessage)}">
      <input type="hidden" name="site_slug" value="${escapeHTML(slug || '')}">
${fieldsHTML}
      <button type="submit" class="btn btn-primary" style="margin-top: 0.5rem;">
        ${escapeHTML(block.submitLabel)}
      </button>
    </form>`
    }
    default:
      return ''
  }
}

function escapeHTML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

/**
 * Multi-Page Compiler: Produces relative file paths and compiled HTML for all pages
 * e.g. '/' -> 'index.html', '/about' -> 'about/index.html'
 */
export function compileSiteToFiles(
  doc: DocumentAST,
  slug?: string,
  options?: { showBranding?: boolean }
): { path: string; html: string }[] {
  if (!doc.pages || doc.pages.length === 0) {
    return [{ path: 'index.html', html: compileToStaticHTML(doc, slug, options) }]
  }

  return doc.pages.map((page) => {
    const cleanSlug = page.slug.replace(/^\/+|\/+$/g, '')
    const filePath = page.isHome || !cleanSlug ? 'index.html' : `${cleanSlug}/index.html`
    return {
      path: filePath,
      html: compileToStaticHTML(doc, slug, { ...options, pageId: page.id }),
    }
  })
}
