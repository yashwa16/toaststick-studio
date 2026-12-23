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

    const normalized = rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`
    const matchedPage = doc.pages?.find(
      (p) => p.slug === rawUrl || p.slug === normalized || `/${p.slug.replace(/^\/+/, '')}` === normalized
    )

    if (matchedPage) {
      const clean = matchedPage.slug.replace(/^\/+|\/+$/g, '')
      if (matchedPage.isHome || !clean) {
        return isHomePage ? 'index.html' : '../index.html'
      }
      return isHomePage ? `${clean}/index.html` : `../${clean}/index.html`
    }

    if (normalized === '/') {
      return isHomePage ? 'index.html' : '../index.html'
    }

    return rawUrl
  }

  const sectionsToRender = targetPage ? targetPage.sections : doc.sections

  const navbarHTML = renderNavbar(doc, resolveHref)
  const sectionsHTML = sectionsToRender.map((s) => renderSection(s, slug, resolveHref)).join('\n')
  const footerHTML = renderFooter(doc, resolveHref)

  const hasForm = sectionsToRender.some((s) =>
    s.containers.some((c) => c.blocks.some((b) => b.type === 'form'))
  )

  const showBranding = options?.showBranding !== false

  const brandingHTML = showBranding
    ? `  <!-- Toaststick Branding Badge -->
  <footer style="margin-top: 3rem; padding: 2rem 1rem; text-align: center; border-top: 1px solid rgba(0,0,0,0.06);">
    <a href="${API_BASE_URL}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 7px; padding: 6px 14px; background: rgba(0,0,0,0.03); border: 1px solid rgba(0,0,0,0.08); border-radius: 9999px; font-size: 11px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-weight: 500; color: #71717a; text-decoration: none; transition: all 0.2s ease;">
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
    a { color: inherit; text-decoration: none; }
    h1, h2, h3, h4, p { overflow-wrap: break-word; }
    
    /* Layout Containers */
    .page-wrapper { max-width: 780px; width: 100%; margin: 0 auto; padding: 3rem; min-height: 100vh; }
    .section-block { margin-bottom: 1.5rem; }
    .container-stack { display: flex; flex-direction: column; gap: 1.5rem; }
    .container-columns-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; align-items: start; }
    .container-columns-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem; align-items: start; }
    
    /* Typography */
    h1 { font-size: 2.25rem; font-weight: 800; letter-spacing: -0.025em; line-height: 1.2; }
    h2 { font-size: 1.875rem; font-weight: 700; letter-spacing: -0.025em; line-height: 1.25; }
    h3 { font-size: 1.5rem; font-weight: 700; line-height: 1.3; }
    h4 { font-size: 1.25rem; font-weight: 700; line-height: 1.35; }
    .text-sm { font-size: 0.875rem; line-height: 1.625; opacity: 0.85; }
    .text-base { font-size: 1rem; line-height: 1.625; opacity: 0.85; }
    .text-lg { font-size: 1.125rem; line-height: 1.625; opacity: 0.85; }
    .text-xl { font-size: 1.25rem; line-height: 1.625; opacity: 0.85; }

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
    .btn-primary { background-color: var(--primary-color, #000); color: #fff; border: 1px solid transparent; }
    .btn-primary:hover { opacity: 0.9; transform: translateY(-1px); }
    .btn-secondary { background-color: var(--accent-color, #3b82f6); color: #fff; border: 1px solid transparent; }
    .btn-outline { background: transparent; color: var(--text-color, #000); border: 2px solid var(--primary-color, #000); }
    .btn-sm { padding: 0.45rem 1rem; font-size: 0.8125rem; }
    
    /* Header / Navbar Styles */
    .site-header { margin-bottom: 2rem; }
    .header-sticky { position: sticky; top: 0; z-index: 50; background-color: var(--bg-color, #ffffff); padding-top: 0.75rem; padding-bottom: 0.75rem; }
    .header-floating-pill.header-sticky { top: 1rem; background: rgba(255, 255, 255, 0.85); }
    .header-inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem 1rem; }
    .header-brand { font-weight: 700; font-size: 1.125rem; text-decoration: none; color: inherit; }
    .header-nav { display: flex; align-items: center; flex-wrap: wrap; gap: 0.75rem 1.25rem; }
    .nav-link { font-size: 0.875rem; color: inherit; opacity: 0.75; text-decoration: none; transition: opacity 0.2s; }
    .nav-link:hover { opacity: 1; }
    .nav-cta { margin-left: 0.5rem; }

    /* Minimal Split */
    .header-minimal-split { padding-bottom: 1rem; border-bottom: 1px solid rgba(128,128,128,0.3); }

    /* Floating Pill */
    .header-floating-pill {
      max-width: 600px;
      margin-left: auto;
      margin-right: auto;
      padding: 0.6rem 1.25rem;
      border-radius: 9999px;
      background: rgba(255, 255, 255, 0.85);
      color: #18181b;
      backdrop-filter: blur(12px);
      border: 1px solid rgba(128,128,128,0.25);
      box-shadow: 0 4px 20px rgba(0,0,0,0.04);
    }

    /* Centered Brand */
    .header-centered-brand .header-inner { flex-direction: column; gap: 1rem; text-align: center; }
    .header-centered-brand { padding-bottom: 1.5rem; border-bottom: 1px solid rgba(128,128,128,0.3); }

    /* Full Width */
    .header-full-width { padding: 1rem 0; border-bottom: 1px solid rgba(128,128,128,0.3); }

    /* Footer Styles */
    .site-footer { margin-top: 3.5rem; padding-top: 2rem; border-top: 1px solid rgba(128,128,128,0.3); }
    .footer-minimal { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem 1rem; font-size: 0.8125rem; opacity: 0.75; }
    .footer-minimal .footer-links { display: flex; flex-wrap: wrap; gap: 1rem; }
    .footer-socials-centered { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 1rem; }
    .footer-socials { display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; font-size: 0.875rem; opacity: 0.8; }
    .footer-copyright { font-size: 0.8125rem; opacity: 0.65; }
    .footer-columns { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2rem; font-size: 0.875rem; }
    .footer-heading { font-weight: 600; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.55; margin-bottom: 0.75rem; }

    /* Responsive Breakpoints */
    @media (max-width: 768px) {
      .page-wrapper { padding: 2rem 1.25rem; }
      .container-columns-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      .page-wrapper { padding: 1.5rem 1rem; }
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
      max-width: 28rem;
      margin: 0 auto;
      padding: 1.5rem;
      border: 1px solid rgba(0, 0, 0, 0.12);
      border-radius: var(--radius, 0.5rem);
      background: rgba(0, 0, 0, 0.02);
    }
    .form-group { display: flex; flex-direction: column; gap: 0.25rem; }
    .form-label { font-size: 0.75rem; font-weight: 600; opacity: 0.85; }
    .form-input, .form-textarea {
      padding: 0.625rem;
      border: 1px solid rgba(0, 0, 0, 0.15);
      border-radius: var(--radius, 0.375rem);
      font-family: inherit;
      font-size: 0.75rem;
      background: #ffffff;
      color: #18181b;
    }
    .form-input:focus, .form-textarea:focus { outline: 2px solid var(--primary-color, #000); }
    
    /* Spacers */
    .spacer-sm { height: 16px; }
    .spacer-md { height: 32px; }
    .spacer-lg { height: 64px; }
    .spacer-xl { height: 96px; }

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

  return `:root {
    --bg-color: ${theme.backgroundColor};
    --text-color: ${theme.textColor};
    --primary-color: ${theme.primaryColor};
    --accent-color: ${theme.accentColor};
    --font-stack: ${fontMap[theme.fontFamily] || fontMap.inter};
    --radius: ${radiusMap[theme.borderRadius] || radiusMap.md};
  }`
}

function renderSection(section: Section, slug: string | undefined, resolveHref: (url: string) => string): string {
  const containersHTML = section.containers.map((c) => renderContainer(c, slug, resolveHref)).join('\n')
  const padMap: Record<string, string> = {
    none: '0',
    sm: '1rem 1.25rem',
    md: '2rem 1.5rem',
    lg: '3rem 2rem',
  }
  const styles: string[] = []
  if (section.backgroundColor) styles.push(`background-color: ${section.backgroundColor}`)
  if (section.textColor) styles.push(`color: ${section.textColor}`)
  if (section.paddingY && section.paddingY !== 'none') {
    styles.push(`padding: ${padMap[section.paddingY] || '0'}`)
    styles.push('border-radius: var(--radius, 0.75rem)')
  }
  const styleAttr = styles.length > 0 ? ` style="${styles.join('; ')};"` : ''
  return `<section id="${escapeHTML(section.slug)}" class="section-block"${styleAttr}>\n${containersHTML}\n</section>`
}

function renderContainer(container: Container, slug: string | undefined, resolveHref: (url: string) => string): string {
  const layoutClass = `container-${container.layout}`
  const blocksHTML = container.blocks.map((b) => renderBlock(b, slug, resolveHref)).join('\n')
  return `  <div class="${layoutClass}">\n${blocksHTML}\n  </div>`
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
      <a href="${escapeHTML(resolveHref(block.url))}" target="${block.target}" class="btn btn-${block.variant} btn-${block.size}${custom}">
        ${escapeHTML(block.label)}
      </a>
    </div>`
    }
    case 'image': {
      return `    <div class="${alignClass}">
      <img src="${escapeHTML(block.url)}" alt="${escapeHTML(block.alt)}" loading="lazy" style="border-radius: var(--radius);">
      ${block.caption ? `<small style="opacity: 0.7;">${escapeHTML(block.caption)}</small>` : ''}
    </div>`
    }
    case 'divider': {
      return `    <hr style="border: none; border-top: ${block.thickness}px ${block.style} ${block.color || 'var(--text-color)'}; opacity: 0.2; margin: 1.5rem 0;">`
    }
    case 'spacer': {
      return `    <div class="spacer-${block.height}"></div>`
    }
    case 'embed': {
      return `    <div class="${alignClass}">
      <iframe src="${escapeHTML(block.url)}" style="width: 100%; height: 360px; border: none; border-radius: var(--radius);" allowfullscreen></iframe>
    </div>`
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
