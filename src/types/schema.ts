import { z } from 'zod'

// 1. Theme & Design Tokens Schema
export const ThemeSchema = z.object({
  mode: z.enum(['light', 'dark']).default('light'),
  primaryColor: z.string().default('#000000'),
  accentColor: z.string().default('#3b82f6'),
  backgroundColor: z.string().default('#ffffff'),
  textColor: z.string().default('#111827'),
  fontFamily: z.enum([
    'inter',
    'roboto',
    'playfair',
    'space-grotesk',
    'outfit',
    'system',
  ]).default('inter'),
  borderRadius: z.enum(['none', 'sm', 'md', 'lg', 'full']).default('md'),
})
export type Theme = z.infer<typeof ThemeSchema>

// 2. Base Block Element Properties
export const BaseBlockSchema = z.object({
  id: z.string(),
  type: z.string(),
  align: z.enum(['left', 'center', 'right', 'justify']).default('left'),
  customClasses: z.string().optional(),
})

// Heading Block
export const HeadingBlockSchema = BaseBlockSchema.extend({
  type: z.literal('heading'),
  text: z.string().default('New Heading'),
  level: z.enum(['h1', 'h2', 'h3', 'h4']).default('h1'),
  color: z.string().optional(),
})
export type HeadingBlock = z.infer<typeof HeadingBlockSchema>

// Text / Paragraph Block
export const TextBlockSchema = BaseBlockSchema.extend({
  type: z.literal('text'),
  content: z.string().default('Type your text here...'),
  size: z.enum(['sm', 'base', 'lg', 'xl']).default('base'),
  color: z.string().optional(),
})
export type TextBlock = z.infer<typeof TextBlockSchema>

// Button Block
export const ButtonBlockSchema = BaseBlockSchema.extend({
  type: z.literal('button'),
  label: z.string().default('Get Started'),
  url: z.string().default('#'),
  variant: z.enum(['primary', 'secondary', 'outline', 'ghost']).default('primary'),
  size: z.enum(['sm', 'md', 'lg']).default('md'),
  target: z.enum(['_self', '_blank']).default('_self'),
  icon: z.string().optional(),
})
export type ButtonBlock = z.infer<typeof ButtonBlockSchema>

// Image Block
export const ImageBlockSchema = BaseBlockSchema.extend({
  type: z.literal('image'),
  url: z.string().default('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80'),
  alt: z.string().default('Hero image'),
  caption: z.string().optional(),
  aspectRatio: z.enum(['auto', 'square', 'video', 'portrait']).default('auto'),
  rounded: z.enum(['none', 'sm', 'md', 'lg', 'full']).default('md'),
})
export type ImageBlock = z.infer<typeof ImageBlockSchema>

// Divider Block
export const DividerBlockSchema = BaseBlockSchema.extend({
  type: z.literal('divider'),
  style: z.enum(['solid', 'dashed', 'dotted']).default('solid'),
  thickness: z.number().default(1),
  color: z.string().optional(),
})
export type DividerBlock = z.infer<typeof DividerBlockSchema>

// Spacer Block
export const SpacerBlockSchema = BaseBlockSchema.extend({
  type: z.literal('spacer'),
  height: z.enum(['sm', 'md', 'lg', 'xl']).default('md'), // sm: 16px, md: 32px, lg: 64px, xl: 96px
})
export type SpacerBlock = z.infer<typeof SpacerBlockSchema>

// Embed Block (YouTube, Vimeo, Twitter)
export const EmbedBlockSchema = BaseBlockSchema.extend({
  type: z.literal('embed'),
  provider: z.enum(['youtube', 'vimeo', 'custom']).default('youtube'),
  url: z.string().default(''),
})
export type EmbedBlock = z.infer<typeof EmbedBlockSchema>

// Contact / Lead Form Block
export const FormBlockSchema = BaseBlockSchema.extend({
  type: z.literal('form'),
  fields: z.array(z.object({
    id: z.string(),
    type: z.enum(['text', 'email', 'textarea']),
    label: z.string(),
    placeholder: z.string().optional(),
    required: z.boolean().default(true),
  })).default([
    { id: 'name', type: 'text', label: 'Name', placeholder: 'Your Name', required: true },
    { id: 'email', type: 'email', label: 'Email', placeholder: 'you@example.com', required: true },
    { id: 'message', type: 'textarea', label: 'Message', placeholder: 'How can we help?', required: true },
  ]),
  submitLabel: z.string().default('Send Message'),
  successMessage: z.string().default('Thank you! Your message has been sent.'),
})
export type FormBlock = z.infer<typeof FormBlockSchema>

// Carousel / Image Slider Block
export const CarouselSlideSchema = z.object({
  id: z.string(),
  url: z.string(),
  alt: z.string().default('Slide image'),
  title: z.string().optional(),
  caption: z.string().optional(),
})
export type CarouselSlide = z.infer<typeof CarouselSlideSchema>

export const CarouselBlockSchema = BaseBlockSchema.extend({
  type: z.literal('carousel'),
  slides: z.array(CarouselSlideSchema).default([]),
  aspectRatio: z.enum(['auto', 'video', 'square', 'portrait']).default('video'),
  showArrows: z.boolean().default(true),
  showDots: z.boolean().default(true),
  autoplay: z.boolean().default(false),
  intervalMs: z.number().default(4000),
})
export type CarouselBlock = z.infer<typeof CarouselBlockSchema>

// Feature / Editorial Card Block
export const CardBlockSchema = BaseBlockSchema.extend({
  type: z.literal('card'),
  eyebrow: z.string().optional(),
  title: z.string().default('Card Title'),
  description: z.string().default('Short supporting description goes here.'),
  imageUrl: z.string().optional(),
  buttonLabel: z.string().optional(),
  buttonUrl: z.string().optional(),
  backgroundColor: z.string().optional(),
  textColor: z.string().optional(),
  borderColor: z.string().optional(),
})
export type CardBlock = z.infer<typeof CardBlockSchema>

// Testimonial / Quote Block
export const TestimonialBlockSchema = BaseBlockSchema.extend({
  type: z.literal('testimonial'),
  quote: z.string().default('Working with this team completely elevated our online presence.'),
  author: z.string().default('Alex Rivera'),
  role: z.string().default('Founder, Studio North'),
  avatarUrl: z.string().optional(),
})
export type TestimonialBlock = z.infer<typeof TestimonialBlockSchema>

// Union of all available Block Elements
export const BlockSchema = z.discriminatedUnion('type', [
  HeadingBlockSchema,
  TextBlockSchema,
  ButtonBlockSchema,
  ImageBlockSchema,
  CarouselBlockSchema,
  CardBlockSchema,
  TestimonialBlockSchema,
  DividerBlockSchema,
  SpacerBlockSchema,
  EmbedBlockSchema,
  FormBlockSchema,
])
export type Block = z.infer<typeof BlockSchema>

// 3. Container / Section Hierarchy
export const ContainerSchema = z.object({
  id: z.string(),
  layout: z.enum(['stack', 'columns-2', 'columns-3']).default('stack'),
  columnRatio: z.enum(['equal', '1-2', '2-1']).optional(),
  verticalAlign: z.enum(['start', 'center', 'end']).optional(),
  gap: z.enum(['sm', 'md', 'lg']).optional(),
  alignment: z.enum(['left', 'center', 'right']).default('center'),
  paddingY: z.enum(['none', 'sm', 'md', 'lg', 'xl']).default('md'),
  blocks: z.array(BlockSchema).default([]),
})
export type Container = z.infer<typeof ContainerSchema>

export const SectionSchema = z.object({
  id: z.string(),
  name: z.string().default('Section'),
  slug: z.string().default('home'), // for anchor jumps like #about, #contact
  backgroundColor: z.string().optional(),
  backgroundImage: z.string().optional(),
  backgroundOverlay: z.number().optional(), // 0 - 90 (%)
  backgroundOverlayColor: z.string().optional(),
  backgroundPosition: z.enum(['center', 'top', 'bottom']).optional(),
  textColor: z.string().optional(),
  paddingY: z.enum(['none', 'sm', 'md', 'lg']).optional(),
  minHeight: z.number().optional(),
  marginTop: z.number().optional(), // negative values overlap the section above
  zIndex: z.number().optional(),
  containers: z.array(ContainerSchema).default([]),
})
export type Section = z.infer<typeof SectionSchema>

// 4. Navigation & Header/Footer Schemas
export const NavbarLinkSchema = z.object({
  id: z.string(),
  label: z.string().default('Link'),
  url: z.string().default('#'),
  pageId: z.string().optional(),
  isExternal: z.boolean().default(false),
})
export type NavbarLink = z.infer<typeof NavbarLinkSchema>

export const NavbarSchema = z.object({
  enabled: z.boolean().default(true),
  layout: z.enum([
    'minimal-split',
    'floating-pill',
    'centered-brand',
    'full-width',
    'transparent',
  ]).default('minimal-split'),
  brandType: z.enum(['text', 'image']).default('text'),
  brandText: z.string().default('Site Title'),
  brandLogoUrl: z.string().optional(),
  links: z.array(NavbarLinkSchema).default([]),
  ctaButton: z.object({
    enabled: z.boolean().default(false),
    label: z.string().default('Get Started'),
    url: z.string().default('#'),
    variant: z.enum(['primary', 'outline', 'ghost']).default('primary'),
  }).optional(),
  sticky: z.boolean().default(false),
})
export type Navbar = z.infer<typeof NavbarSchema>

export const FooterColumnSchema = z.object({
  id: z.string(),
  title: z.string(),
  links: z.array(NavbarLinkSchema).default([]),
})
export type FooterColumn = z.infer<typeof FooterColumnSchema>

export const FooterSocialLinkSchema = z.object({
  platform: z.enum(['instagram', 'twitter', 'youtube', 'spotify', 'github', 'linkedin', 'facebook', 'tiktok']),
  url: z.string(),
})
export type FooterSocialLink = z.infer<typeof FooterSocialLinkSchema>

export const FooterSchema = z.object({
  enabled: z.boolean().default(true),
  layout: z.enum(['minimal', 'socials-centered', 'columns']).default('minimal'),
  copyrightText: z.string().default('© 2026 Toaststick. All rights reserved.'),
  links: z.array(NavbarLinkSchema).default([]),
  socials: z.array(FooterSocialLinkSchema).default([]),
  columns: z.array(FooterColumnSchema).default([]),
})
export type Footer = z.infer<typeof FooterSchema>

// 5. Multi-Page Support
export const PageSchema = z.object({
  id: z.string(),
  title: z.string().default('Home'),
  slug: z.string().default('/'),
  isHome: z.boolean().default(false),
  sections: z.array(SectionSchema).default([]),
})
export type Page = z.infer<typeof PageSchema>

// 6. Complete Document AST
export const DocumentASTSchema = z.object({
  version: z.literal('1.0'),
  title: z.string().default('My Site'),
  description: z.string().default('Created with Toaststick'),
  favicon: z.string().optional(),
  theme: ThemeSchema.default({
    mode: 'light',
    primaryColor: '#000000',
    accentColor: '#3b82f6',
    backgroundColor: '#ffffff',
    textColor: '#111827',
    fontFamily: 'inter',
    borderRadius: 'md',
  }),
  navbar: NavbarSchema.optional(),
  footer: FooterSchema.optional(),
  pages: z.array(PageSchema).optional(),
  sections: z.array(SectionSchema).default([]),
})
export type DocumentAST = z.infer<typeof DocumentASTSchema>

