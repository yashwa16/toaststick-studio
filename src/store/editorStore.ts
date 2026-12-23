import { create } from 'zustand'
import { compileSiteToFiles, compileToStaticHTML } from '../compiler'
import { apiUrl } from '../config/api'
import type {
  Block,
  Container,
  DocumentAST,
  Footer,
  Navbar,
  Page,
  Section,
  Theme,
} from '../types/schema'

// Helper to normalize document AST to ensure multi-page and navbar/footer are always populated
export function normalizeDoc(incoming: DocumentAST): DocumentAST {
  const doc = JSON.parse(JSON.stringify(incoming)) as DocumentAST

  // 1. Ensure pages exist
  if (!doc.pages || doc.pages.length === 0) {
    doc.pages = [
      {
        id: 'page-home',
        title: 'Home',
        slug: '/',
        isHome: true,
        sections: doc.sections && doc.sections.length > 0 ? doc.sections : [],
      },
    ]
  }

  // 2. Ensure navbar exists
  if (!doc.navbar) {
    doc.navbar = {
      enabled: true,
      layout: 'minimal-split',
      brandType: 'text',
      brandText: doc.title || 'Toaststick Site',
      links: doc.pages.map((p) => ({
        id: `nl-${p.id}`,
        label: p.title,
        url: p.slug,
        pageId: p.id,
        isExternal: false,
      })),
      ctaButton: {
        enabled: false,
        label: 'Get Started',
        url: '#',
        variant: 'primary',
      },
      sticky: false,
    }
  }

  // 3. Ensure footer exists
  if (!doc.footer) {
    doc.footer = {
      enabled: true,
      layout: 'minimal',
      copyrightText: `© ${new Date().getFullYear()} ${doc.navbar?.brandText || doc.title || 'Toaststick'}. All rights reserved.`,
      links: [],
      socials: [],
      columns: [],
    }
  }

  // Keep doc.sections synced with home page
  const homePage = doc.pages.find((p) => p.isHome) || doc.pages[0]
  if (homePage) {
    doc.sections = homePage.sections
  }

  return doc
}

// Starter site with multi-page support (polished English-audience defaults)
const defaultStarterDoc: DocumentAST = normalizeDoc({
  version: '1.0',
  title: 'Jordan Reid — Product Studio',
  description: 'Independent product designer & developer crafting fast, focused digital experiences.',
  theme: {
    mode: 'light',
    primaryColor: '#18181b',
    accentColor: '#2563eb',
    backgroundColor: '#fafafa',
    textColor: '#18181b',
    fontFamily: 'inter',
    borderRadius: 'md',
  },
  navbar: {
    enabled: true,
    layout: 'minimal-split',
    brandType: 'text',
    brandText: 'Jordan Reid',
    links: [
      { id: 'nl-home', label: 'Home', url: '/', isExternal: false },
      { id: 'nl-about', label: 'About', url: '/about', isExternal: false },
      { id: 'nl-contact', label: 'Contact', url: '/contact', isExternal: false },
    ],
    ctaButton: {
      enabled: true,
      label: 'Get in Touch',
      url: '/contact',
      variant: 'primary',
    },
    sticky: true,
  },
  footer: {
    enabled: true,
    layout: 'minimal',
    copyrightText: '© 2026 Jordan Reid. All rights reserved.',
    links: [
      { id: 'fl-1', label: 'Privacy', url: '#', isExternal: false },
      { id: 'fl-2', label: 'Terms', url: '#', isExternal: false },
    ],
    socials: [
      { platform: 'twitter', url: 'https://x.com' },
      { platform: 'github', url: 'https://github.com' },
    ],
    columns: [],
  },
  pages: [
    {
      id: 'page-home',
      title: 'Home',
      slug: '/',
      isHome: true,
      sections: [
        {
          id: 'sec-hero',
          name: 'Hero Section',
          slug: 'home',
          containers: [
            {
              id: 'con-hero',
              layout: 'stack',
              alignment: 'center',
              paddingY: 'lg',
              blocks: [
                {
                  id: 'b-head',
                  type: 'heading',
                  text: 'Design that feels effortless.',
                  level: 'h1',
                  align: 'center',
                },
                {
                  id: 'b-sub',
                  type: 'text',
                  content: 'Independent product designer & developer building clean, high-converting websites for modern brands.',
                  size: 'lg',
                  align: 'center',
                },
                {
                  id: 'b-cta',
                  type: 'button',
                  label: 'Explore Projects',
                  url: '#projects',
                  variant: 'primary',
                  size: 'md',
                  target: '_self',
                  align: 'center',
                },
                {
                  id: 'b-space',
                  type: 'spacer',
                  height: 'md',
                  align: 'center',
                },
                {
                  id: 'b-img',
                  type: 'image',
                  url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80',
                  alt: 'Workspace',
                  aspectRatio: 'video',
                  rounded: 'lg',
                  align: 'center',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'page-about',
      title: 'About',
      slug: '/about',
      isHome: false,
      sections: [
        {
          id: 'sec-about',
          name: 'About Section',
          slug: 'about',
          containers: [
            {
              id: 'con-about',
              layout: 'stack',
              alignment: 'left',
              paddingY: 'lg',
              blocks: [
                {
                  id: 'b-ab-head',
                  type: 'heading',
                  text: 'About My Work & Craft',
                  level: 'h1',
                  align: 'left',
                },
                {
                  id: 'b-ab-text',
                  type: 'text',
                  content: 'I have spent the last 8 years designing and engineering high-impact web products. Passionate about minimalism, speed, and accessible interactions.',
                  size: 'lg',
                  align: 'left',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'page-contact',
      title: 'Contact',
      slug: '/contact',
      isHome: false,
      sections: [
        {
          id: 'sec-contact',
          name: 'Contact Section',
          slug: 'contact',
          containers: [
            {
              id: 'con-contact',
              layout: 'stack',
              alignment: 'center',
              paddingY: 'lg',
              blocks: [
                {
                  id: 'b-ct-head',
                  type: 'heading',
                  text: 'Let\'s collaborate on something great',
                  level: 'h1',
                  align: 'center',
                },
                {
                  id: 'b-ct-form',
                  type: 'form',
                  submitLabel: 'Send Inquiry',
                  successMessage: 'Thank you! Your message has been sent.',
                  align: 'center',
                  fields: [
                    { id: 'name', type: 'text', label: 'Your Name', placeholder: 'Alex Smith', required: true },
                    { id: 'email', type: 'email', label: 'Email Address', placeholder: 'alex@example.com', required: true },
                    { id: 'message', type: 'textarea', label: 'Project Details', placeholder: 'Tell me about your idea or project...', required: true },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  sections: [],
})

const DRAFT_STORAGE_KEY = 'toaststick_studio_draft'

function loadSavedDraft(): { doc: DocumentAST; siteId: number | null; siteSlug: string | null } {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.doc) {
        return {
          doc: normalizeDoc(parsed.doc as DocumentAST),
          siteId: typeof parsed.siteId === 'number' ? parsed.siteId : null,
          siteSlug: typeof parsed.siteSlug === 'string' ? parsed.siteSlug : null,
        }
      }
    }
  } catch {
    // ignore invalid localStorage draft
  }
  return { doc: defaultStarterDoc, siteId: null, siteSlug: null }
}

const initialDraft = loadSavedDraft()

interface EditorState {
  doc: DocumentAST
  past: DocumentAST[]
  future: DocumentAST[]
  selectedBlockId: string | null
  selectedSectionId: string | null
  selectedArea: 'header' | 'footer' | null
  activePageId: string
  viewport: 'desktop' | 'mobile'
  activeSiteId: number | null
  activeSiteSlug: string | null
  isDirty: boolean
  isSaving: boolean
  lastSavedAt: string | null

  // Viewport & Selection
  setViewport: (viewport: 'desktop' | 'mobile') => void
  selectBlock: (id: string | null) => void
  selectSection: (id: string | null) => void
  selectArea: (area: 'header' | 'footer' | null) => void
  setActivePage: (pageId: string) => void

  // Multi-Page Management
  addPage: (title: string, slug?: string) => void
  renamePage: (pageId: string, title: string, slug?: string) => void
  deletePage: (pageId: string) => void

  // Header / Navbar & Footer Customization
  updateNavbar: (updates: Partial<Navbar>) => void
  updateFooter: (updates: Partial<Footer>) => void
  updateSection: (sectionId: string, updates: Partial<Section>, recordHistory?: boolean) => void
  updateContainer: (sectionId: string, updates: Partial<Container>) => void
  addSection: (preset?: 'blank' | 'hero' | 'columns-2' | 'columns-3' | 'carousel' | 'cta') => void
  removeSection: (sectionId: string) => void
  moveSection: (sectionId: string, direction: 'up' | 'down') => void
  duplicateSection: (sectionId: string) => void

  // Theme & Block Mutations (with Undo/Redo)
  updateTheme: (theme: Partial<Theme>) => void
  updateBlock: (blockId: string, updates: Partial<Block>, recordHistory?: boolean) => void
  addBlock: (sectionIndex: number, containerIndex: number, block: Block) => void
  removeBlock: (blockId: string) => void
  moveBlock: (blockId: string, direction: 'up' | 'down') => void
  duplicateBlock: (blockId: string) => void

  undo: () => void
  redo: () => void
  loadDoc: (doc: DocumentAST, meta?: { siteId?: number | null; siteSlug?: string | null }) => void
  saveSite: (token: string | null) => Promise<{ success: boolean; message?: string }>

  // Helper getters
  getActivePage: () => Page
  getActiveSections: () => Section[]
}

export const useEditorStore = create<EditorState>((set, get) => ({
  doc: initialDraft.doc,
  past: [],
  future: [],
  selectedBlockId: null,
  selectedSectionId: null,
  selectedArea: null,
  activePageId: initialDraft.doc.pages?.[0]?.id || 'page-home',
  viewport: 'desktop',
  activeSiteId: initialDraft.siteId,
  activeSiteSlug: initialDraft.siteSlug,
  isDirty: false,
  isSaving: false,
  lastSavedAt: null,

  setViewport: (viewport) => set({ viewport }),
  selectBlock: (id) =>
    set({
      selectedBlockId: id,
      selectedSectionId: id ? null : get().selectedSectionId,
      selectedArea: id ? null : get().selectedArea,
    }),
  selectSection: (id) =>
    set({
      selectedSectionId: id,
      selectedBlockId: null,
      selectedArea: id ? null : get().selectedArea,
    }),
  selectArea: (area) =>
    set({
      selectedArea: area,
      selectedBlockId: null,
      selectedSectionId: null,
    }),

  setActivePage: (pageId) => {
    const { doc } = get()
    const pageExists = doc.pages?.some((p) => p.id === pageId)
    if (pageExists) {
      set({ activePageId: pageId, selectedBlockId: null })
    }
  },

  getActivePage: () => {
    const { doc, activePageId } = get()
    if (!doc.pages || doc.pages.length === 0) {
      return {
        id: 'page-home',
        title: 'Home',
        slug: '/',
        isHome: true,
        sections: doc.sections || [],
      }
    }
    return doc.pages.find((p) => p.id === activePageId) || doc.pages[0]
  },

  getActiveSections: () => {
    return get().getActivePage().sections || []
  },

  addPage: (title, slug) => {
    const { doc, past } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    if (!newDoc.pages) newDoc.pages = []

    const cleanTitle = title.trim() || 'Untitled Page'
    const generatedSlug = slug
      ? slug.startsWith('/') ? slug : `/${slug}`
      : `/${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`

    const newPageId = `page-${Date.now().toString(36)}`
    const newPage: Page = {
      id: newPageId,
      title: cleanTitle,
      slug: generatedSlug,
      isHome: false,
      sections: [
        {
          id: `sec-${Date.now().toString(36)}`,
          name: `${cleanTitle} Section`,
          slug: generatedSlug.replace('/', '') || 'section',
          containers: [
            {
              id: `con-${Date.now().toString(36)}`,
              layout: 'stack',
              alignment: 'center',
              paddingY: 'lg',
              blocks: [
                {
                  id: `b-${Date.now().toString(36)}`,
                  type: 'heading',
                  text: cleanTitle,
                  level: 'h1',
                  align: 'center',
                },
                {
                  id: `b-sub-${Date.now().toString(36)}`,
                  type: 'text',
                  content: 'Welcome to this page. You can customize blocks and layout from the left sidebar.',
                  size: 'base',
                  align: 'center',
                },
              ],
            },
          ],
        },
      ],
    }

    newDoc.pages.push(newPage)

    // Automatically sync into navbar links if navbar exists
    if (newDoc.navbar && newDoc.navbar.links) {
      newDoc.navbar.links.push({
        id: `nl-${newPageId}`,
        label: cleanTitle,
        url: generatedSlug,
        pageId: newPageId,
        isExternal: false,
      })
    }

    set({
      past: [...past, doc],
      future: [],
      doc: newDoc,
      activePageId: newPageId,
      selectedBlockId: null,
    })
  },

  renamePage: (pageId, title, slug) => {
    const { doc, past } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    if (!newDoc.pages) return

    const pageIndex = newDoc.pages.findIndex((p) => p.id === pageId)
    if (pageIndex !== -1) {
      const page = newDoc.pages[pageIndex]
      page.title = title.trim() || page.title
      if (slug) {
        page.slug = slug.startsWith('/') ? slug : `/${slug}`
      }

      // Sync navbar link label
      if (newDoc.navbar && newDoc.navbar.links) {
        const link = newDoc.navbar.links.find((l) => l.pageId === pageId || l.url === page.slug)
        if (link) {
          link.label = page.title
          link.url = page.slug
        }
      }

      set({
        past: [...past, doc],
        future: [],
        doc: newDoc,
      })
    }
  },

  deletePage: (pageId) => {
    const { doc, past, activePageId } = get()
    if (!doc.pages || doc.pages.length <= 1) return // Do not delete the only remaining page

    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    if (!newDoc.pages) return
    newDoc.pages = newDoc.pages.filter((p) => p.id !== pageId)

    // Remove from navbar links
    if (newDoc.navbar && newDoc.navbar.links) {
      newDoc.navbar.links = newDoc.navbar.links.filter((l) => l.pageId !== pageId)
    }

    const nextActiveId = activePageId === pageId ? newDoc.pages[0].id : activePageId

    set({
      past: [...past, doc],
      future: [],
      doc: newDoc,
      activePageId: nextActiveId,
      selectedBlockId: null,
    })
  },

  updateNavbar: (updates) => {
    const { doc, past } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    newDoc.navbar = { ...(newDoc.navbar || defaultStarterDoc.navbar!), ...updates }

    set({
      past: [...past, doc],
      future: [],
      doc: newDoc,
    })
  },

  updateFooter: (updates) => {
    const { doc, past } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    newDoc.footer = { ...(newDoc.footer || defaultStarterDoc.footer!), ...updates }

    set({
      past: [...past, doc],
      future: [],
      doc: newDoc,
    })
  },

  updateSection: (sectionId, updates, recordHistory = true) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sections = activePage ? activePage.sections : newDoc.sections
    const target = sections.find((s) => s.id === sectionId)
    if (target) {
      Object.assign(target, updates)
      if (activePage?.isHome || (!activePage && newDoc.sections)) {
        newDoc.sections = activePage ? activePage.sections : newDoc.sections
      }
      set({
        past: recordHistory ? [...past.slice(-49), doc] : past,
        future: recordHistory ? [] : get().future,
        doc: newDoc,
      })
    }
  },

  updateContainer: (sectionId, updates) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sections = activePage ? activePage.sections : newDoc.sections
    const target = sections.find((s) => s.id === sectionId)
    if (target) {
      if (!target.containers || target.containers.length === 0) {
        target.containers = [
          {
            id: `con-${Date.now()}`,
            layout: 'stack',
            alignment: 'center',
            paddingY: 'md',
            blocks: [],
          },
        ]
      }
      Object.assign(target.containers[0], updates)
      if (activePage?.isHome || (!activePage && newDoc.sections)) {
        newDoc.sections = activePage ? activePage.sections : newDoc.sections
      }
      set({
        past: [...past.slice(-49), doc],
        future: [],
        doc: newDoc,
      })
    }
  },

  addSection: (preset = 'blank') => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sections = activePage ? activePage.sections : newDoc.sections
    const ts = Date.now().toString(36)

    let newSection: Section
    if (preset === 'hero') {
      newSection = {
        id: `sec-${ts}`,
        name: 'Hero Banner',
        slug: `hero-${sections.length + 1}`,
        backgroundImage: 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1600&q=80',
        backgroundOverlay: 45,
        backgroundOverlayColor: '#000000',
        backgroundPosition: 'center',
        textColor: '#ffffff',
        paddingY: 'lg',
        minHeight: 520,
        containers: [
          {
            id: `con-${ts}`,
            layout: 'stack',
            verticalAlign: 'center',
            gap: 'md',
            alignment: 'center',
            paddingY: 'lg',
            blocks: [
              {
                id: `b-${ts}-1`,
                type: 'heading',
                text: 'Crafted for clarity and impact.',
                level: 'h1',
                align: 'center',
                color: '#ffffff',
              },
              {
                id: `b-${ts}-2`,
                type: 'text',
                content: 'Place headlines, descriptions, and actions cleanly on top of any full-bleed background photo.',
                size: 'lg',
                align: 'center',
                color: '#f4f4f5',
              },
              {
                id: `b-${ts}-3`,
                type: 'button',
                label: 'Explore Work',
                url: '#work',
                variant: 'primary',
                size: 'md',
                target: '_self',
                align: 'center',
              },
            ],
          },
        ],
      }
    } else if (preset === 'columns-2') {
      newSection = {
        id: `sec-${ts}`,
        name: 'Split Section',
        slug: `section-${sections.length + 1}`,
        paddingY: 'md',
        containers: [
          {
            id: `con-${ts}`,
            layout: 'columns-2',
            columnRatio: 'equal',
            verticalAlign: 'center',
            gap: 'lg',
            alignment: 'left',
            paddingY: 'md',
            blocks: [
              {
                id: `b-${ts}-1`,
                type: 'text',
                content: 'Tell your story here with clear, concise copy that pairs naturally with the visual beside it.',
                size: 'lg',
                align: 'left',
              },
              {
                id: `b-${ts}-2`,
                type: 'image',
                url: 'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?w=1200&q=80',
                alt: 'Editorial workspace',
                aspectRatio: 'video',
                rounded: doc.theme.borderRadius || 'md',
                align: 'center',
              },
            ],
          },
        ],
      }
    } else if (preset === 'columns-3') {
      newSection = {
        id: `sec-${ts}`,
        name: 'Feature Grid',
        slug: `features-${sections.length + 1}`,
        paddingY: 'md',
        containers: [
          {
            id: `con-${ts}`,
            layout: 'columns-3',
            gap: 'md',
            alignment: 'left',
            paddingY: 'md',
            blocks: [
              {
                id: `b-${ts}-1`,
                type: 'card',
                eyebrow: '01',
                title: 'Fast & Focused',
                description: 'Built as pure static HTML with clean responsive layouts for every screen.',
                align: 'left',
              },
              {
                id: `b-${ts}-2`,
                type: 'card',
                eyebrow: '02',
                title: 'Flexible Grid',
                description: 'Combine copy, imagery, sliders, and forms in multi-column sections.',
                align: 'left',
              },
              {
                id: `b-${ts}-3`,
                type: 'card',
                eyebrow: '03',
                title: 'Custom Styling',
                description: 'Adjust colors, spacing, typography, and section heights effortlessly.',
                align: 'left',
              },
            ],
          },
        ],
      }
    } else if (preset === 'carousel') {
      newSection = {
        id: `sec-${ts}`,
        name: 'Gallery Carousel',
        slug: `gallery-${sections.length + 1}`,
        paddingY: 'md',
        containers: [
          {
            id: `con-${ts}`,
            layout: 'stack',
            alignment: 'center',
            paddingY: 'md',
            blocks: [
              {
                id: `b-${ts}-1`,
                type: 'carousel',
                aspectRatio: 'video',
                showArrows: true,
                showDots: true,
                autoplay: false,
                intervalMs: 4000,
                align: 'center',
                slides: [
                  {
                    id: `sl-${ts}-1`,
                    url: 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1200&q=80',
                    alt: 'Mountain landscape',
                    title: 'Alpine Series',
                    caption: 'Shot on medium format at dawn.',
                  },
                  {
                    id: `sl-${ts}-2`,
                    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&q=80',
                    alt: 'Modern architecture',
                    title: 'Form & Glass',
                    caption: 'Architectural study in natural light.',
                  },
                  {
                    id: `sl-${ts}-3`,
                    url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&q=80',
                    alt: 'Creative desk',
                    title: 'Studio Process',
                    caption: 'Behind the scenes in the studio.',
                  },
                ],
              },
            ],
          },
        ],
      }
    } else if (preset === 'cta') {
      newSection = {
        id: `sec-${ts}`,
        name: 'Call to Action',
        slug: `cta-${sections.length + 1}`,
        paddingY: 'lg',
        containers: [
          {
            id: `con-${ts}`,
            layout: 'stack',
            alignment: 'center',
            paddingY: 'md',
            blocks: [
              {
                id: `b-${ts}-1`,
                type: 'heading',
                text: 'Ready to start your next project?',
                level: 'h2',
                align: 'center',
              },
              {
                id: `b-${ts}-2`,
                type: 'text',
                content: 'Reach out today for availability, rates, and timelines.',
                size: 'lg',
                align: 'center',
              },
              {
                id: `b-${ts}-3`,
                type: 'button',
                label: 'Get in Touch',
                url: '#contact',
                variant: 'primary',
                size: 'md',
                target: '_self',
                align: 'center',
              },
            ],
          },
        ],
      }
    } else {
      newSection = {
        id: `sec-${ts}`,
        name: `Section ${sections.length + 1}`,
        slug: `section-${sections.length + 1}`,
        paddingY: 'md',
        containers: [
          {
            id: `con-${ts}`,
            layout: 'stack',
            alignment: 'center',
            paddingY: 'md',
            blocks: [
              {
                id: `b-${ts}-1`,
                type: 'heading',
                text: 'New Section Heading',
                level: 'h2',
                align: 'left',
              },
              {
                id: `b-${ts}-2`,
                type: 'text',
                content: 'Add paragraphs, images, cards, carousels, or forms to this section.',
                size: 'base',
                align: 'left',
              },
            ],
          },
        ],
      }
    }

    sections.push(newSection)
    if (activePage?.isHome || (!activePage && newDoc.sections)) {
      newDoc.sections = activePage ? activePage.sections : newDoc.sections
    }

    set({
      past: [...past.slice(-49), doc],
      future: [],
      doc: newDoc,
      selectedSectionId: newSection.id,
      selectedBlockId: null,
      selectedArea: null,
    })
  },

  removeSection: (sectionId) => {
    const { doc, past, activePageId, selectedSectionId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sections = activePage ? activePage.sections : newDoc.sections
    if (sections.length <= 1) return

    const filtered = sections.filter((s) => s.id !== sectionId)
    if (activePage) {
      activePage.sections = filtered
      if (activePage.isHome) newDoc.sections = filtered
    } else {
      newDoc.sections = filtered
    }

    set({
      past: [...past.slice(-49), doc],
      future: [],
      doc: newDoc,
      selectedSectionId: selectedSectionId === sectionId ? null : selectedSectionId,
      selectedBlockId: null,
    })
  },

  moveSection: (sectionId, direction) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sections = activePage ? activePage.sections : newDoc.sections
    const idx = sections.findIndex((s) => s.id === sectionId)
    if (idx === -1) return
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= sections.length) return

    const temp = sections[idx]
    sections[idx] = sections[targetIdx]
    sections[targetIdx] = temp

    if (activePage?.isHome || (!activePage && newDoc.sections)) {
      newDoc.sections = activePage ? activePage.sections : newDoc.sections
    }

    set({
      past: [...past.slice(-49), doc],
      future: [],
      doc: newDoc,
    })
  },

  duplicateSection: (sectionId) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sections = activePage ? activePage.sections : newDoc.sections
    const idx = sections.findIndex((s) => s.id === sectionId)
    if (idx === -1) return

    const clone = JSON.parse(JSON.stringify(sections[idx])) as Section
    const ts = Date.now().toString(36)
    clone.id = `sec-${ts}`
    clone.name = `${clone.name} (Copy)`
    clone.slug = `${clone.slug}-copy-${ts.slice(-3)}`
    for (const c of clone.containers) {
      c.id = `con-${ts}-${Math.random().toString(36).slice(2, 5)}`
      for (const b of c.blocks) {
        b.id = `b-${ts}-${Math.random().toString(36).slice(2, 6)}`
      }
    }
    sections.splice(idx + 1, 0, clone)

    if (activePage?.isHome || (!activePage && newDoc.sections)) {
      newDoc.sections = activePage ? activePage.sections : newDoc.sections
    }

    set({
      past: [...past.slice(-49), doc],
      future: [],
      doc: newDoc,
      selectedSectionId: clone.id,
      selectedBlockId: null,
    })
  },

  updateTheme: (themeUpdates) => {
    const { doc, past } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST
    newDoc.theme = { ...newDoc.theme, ...themeUpdates }

    // When global borderRadius changes, sync image blocks so all images reflect it
    const nextRadius = themeUpdates.borderRadius
    if (nextRadius) {
      const syncImages = (sections: Section[]) => {
        for (const section of sections) {
          for (const container of section.containers) {
            for (const block of container.blocks) {
              if (block.type === 'image') {
                block.rounded = nextRadius
              }
            }
          }
        }
      }
      if (newDoc.pages) {
        for (const p of newDoc.pages) syncImages(p.sections)
      }
      if (newDoc.sections) syncImages(newDoc.sections)
    }

    set({
      past: [...past, doc],
      future: [],
      doc: newDoc,
      isDirty: true,
    })
  },

  updateBlock: (blockId, updates, recordHistory = true) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST

    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sectionsToSearch = activePage ? activePage.sections : newDoc.sections

    let found = false
    for (const section of sectionsToSearch) {
      for (const container of section.containers) {
        const index = container.blocks.findIndex((b) => b.id === blockId)
        if (index !== -1) {
          container.blocks[index] = { ...container.blocks[index], ...updates } as Block
          found = true
          break
        }
      }
      if (found) break
    }

    if (found) {
      // Sync home page sections with doc.sections for backward compatibility
      if (activePage?.isHome || (!activePage && newDoc.sections)) {
        newDoc.sections = activePage ? activePage.sections : newDoc.sections
      }

      set({
        past: recordHistory ? [...past.slice(-49), doc] : past,
        future: recordHistory ? [] : get().future,
        doc: newDoc,
      })
    }
  },

  moveBlock: (blockId, direction) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST

    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sectionsToSearch = activePage ? activePage.sections : newDoc.sections

    for (const section of sectionsToSearch) {
      for (const container of section.containers) {
        const index = container.blocks.findIndex((b) => b.id === blockId)
        if (index !== -1) {
          const targetIndex = direction === 'up' ? index - 1 : index + 1
          if (targetIndex >= 0 && targetIndex < container.blocks.length) {
            const [movedBlock] = container.blocks.splice(index, 1)
            container.blocks.splice(targetIndex, 0, movedBlock)

            if (activePage?.isHome || (!activePage && newDoc.sections)) {
              newDoc.sections = activePage ? activePage.sections : newDoc.sections
            }

            set({
              past: [...past.slice(-49), doc],
              future: [],
              doc: newDoc,
            })
          }
          return
        }
      }
    }
  },

  duplicateBlock: (blockId) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST

    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sectionsToSearch = activePage ? activePage.sections : newDoc.sections

    for (const section of sectionsToSearch) {
      for (const container of section.containers) {
        const index = container.blocks.findIndex((b) => b.id === blockId)
        if (index !== -1) {
          const original = container.blocks[index]
          const clone = JSON.parse(JSON.stringify(original)) as Block
          clone.id = `b-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`
          container.blocks.splice(index + 1, 0, clone)

          if (activePage?.isHome || (!activePage && newDoc.sections)) {
            newDoc.sections = activePage ? activePage.sections : newDoc.sections
          }

          set({
            past: [...past.slice(-49), doc],
            future: [],
            doc: newDoc,
            selectedBlockId: clone.id,
          })
          return
        }
      }
    }
  },

  addBlock: (sectionIndex, containerIndex, block) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST

    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sectionsToModify = activePage ? activePage.sections : newDoc.sections

    if (sectionsToModify[sectionIndex]?.containers[containerIndex]) {
      sectionsToModify[sectionIndex].containers[containerIndex].blocks.push(block)

      if (activePage?.isHome || (!activePage && newDoc.sections)) {
        newDoc.sections = activePage ? activePage.sections : newDoc.sections
      }

      set({
        past: [...past, doc],
        future: [],
        doc: newDoc,
        selectedBlockId: block.id,
      })
    }
  },

  removeBlock: (blockId) => {
    const { doc, past, activePageId } = get()
    const newDoc = JSON.parse(JSON.stringify(doc)) as DocumentAST

    const activePage = newDoc.pages?.find((p) => p.id === activePageId) || newDoc.pages?.[0]
    const sectionsToModify = activePage ? activePage.sections : newDoc.sections

    for (const section of sectionsToModify) {
      for (const container of section.containers) {
        container.blocks = container.blocks.filter((b) => b.id !== blockId)
      }
    }

    if (activePage?.isHome || (!activePage && newDoc.sections)) {
      newDoc.sections = activePage ? activePage.sections : newDoc.sections
    }

    set({
      past: [...past, doc],
      future: [],
      doc: newDoc,
      selectedBlockId: null,
    })
  },

  undo: () => {
    const { past, doc, future } = get()
    if (past.length === 0) return
    const previous = past[past.length - 1]
    const newPast = past.slice(0, past.length - 1)
    set({
      doc: previous,
      past: newPast,
      future: [doc, ...future],
    })
  },

  redo: () => {
    const { future, doc, past } = get()
    if (future.length === 0) return
    const next = future[0]
    const newFuture = future.slice(1)
    set({
      doc: next,
      past: [...past, doc],
      future: newFuture,
    })
  },

  loadDoc: (incomingDoc, meta) => {
    const normalized = normalizeDoc(incomingDoc)
    const firstPageId = (normalized.pages && normalized.pages.length > 0) ? normalized.pages[0].id : 'page-home'
    const nextSiteId = meta?.siteId !== undefined ? meta.siteId : null
    const nextSiteSlug = meta?.siteSlug !== undefined ? meta.siteSlug : null
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ doc: normalized, siteId: nextSiteId, siteSlug: nextSiteSlug })
      )
    } catch {
      // ignore storage quota errors
    }
    set({
      doc: normalized,
      past: [],
      future: [],
      activePageId: firstPageId,
      selectedBlockId: null,
      activeSiteId: nextSiteId,
      activeSiteSlug: nextSiteSlug,
      isDirty: false,
    })
  },

  saveSite: async (token) => {
    const { doc, activeSiteId, activeSiteSlug } = get()
    set({ isSaving: true })

    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ doc, siteId: activeSiteId, siteSlug: activeSiteSlug })
      )
    } catch {
      // ignore storage quota errors
    }

    if (!token) {
      set({
        isSaving: false,
        isDirty: false,
        lastSavedAt: new Date().toISOString(),
      })
      return { success: true, message: 'Saved locally' }
    }

    try {
      const endpoint = activeSiteId
        ? apiUrl(`/api/sites/${activeSiteId}`)
        : apiUrl('/api/sites')
      const method = activeSiteId ? 'PUT' : 'POST'

      const compiledSlug = activeSiteSlug || undefined
      const html = compileToStaticHTML(doc, compiledSlug, { showBranding: true })
      const pages = compileSiteToFiles(doc, compiledSlug, { showBranding: true })

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: doc.title || 'My Site',
          doc,
          html,
          pages,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        set({ isSaving: false })
        return { success: false, message: data.message || 'Failed to save to server.' }
      }

      const savedSite = data.site
      const nextSiteId = savedSite?.id ?? activeSiteId
      const nextSiteSlug = savedSite?.slug ?? activeSiteSlug

      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ doc, siteId: nextSiteId, siteSlug: nextSiteSlug })
        )
      } catch {
        // ignore
      }

      set({
        activeSiteId: nextSiteId,
        activeSiteSlug: nextSiteSlug,
        isSaving: false,
        isDirty: false,
        lastSavedAt: new Date().toISOString(),
      })
      return { success: true, message: 'Saved' }
    } catch {
      set({ isSaving: false })
      return { success: false, message: 'Network error while saving.' }
    }
  },
}))

// Auto-persist every doc change to localStorage and mark dirty
let prevDocRef = useEditorStore.getState().doc
useEditorStore.subscribe((state) => {
  if (state.doc !== prevDocRef) {
    prevDocRef = state.doc
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          doc: state.doc,
          siteId: state.activeSiteId,
          siteSlug: state.activeSiteSlug,
        })
      )
    } catch {
      // ignore
    }
    if (!state.isDirty && !state.isSaving) {
      useEditorStore.setState({ isDirty: true })
    }
  }
})
