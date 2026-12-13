import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import astroMermaid from 'astro-mermaid';
import starlightAutoSidebar from 'starlight-auto-sidebar';
import starlightBlog from 'starlight-blog';
import starlightLinksValidator from 'starlight-links-validator';
import starlightLlmsTxt from 'starlight-llms-txt';
import starlightPageActions from 'starlight-page-actions';
import starlightSidebarSwipe from 'starlight-sidebar-swipe';

import {
  buildFounderPersonJsonLd,
  buildOrganizationJsonLd,
  buildSoftwareApplicationJsonLd,
  buildWebSiteJsonLd,
  OG_IMAGE_URL,
  SITE_URL,
  serializeJsonLd,
} from '@/lib/jsonld.ts';

const JSON_LD = serializeJsonLd({
  '@context': 'https://schema.org',
  '@graph': [
    buildWebSiteJsonLd(),
    buildOrganizationJsonLd(),
    buildFounderPersonJsonLd(),
    buildSoftwareApplicationJsonLd(
      'xtarterize',
      'Conformance CLI that brings existing JavaScript/TypeScript projects up to a production-grade baseline (linting, strict TypeScript, CI, editor configs) with dry-run previews and approval before writing.',
      `${SITE_URL}/xtarterize/`,
      'https://github.com/agustinusnathaniel/xtarter'
    ),
    buildSoftwareApplicationJsonLd(
      'create-xtarter-app',
      'Scaffolding CLI that creates new JavaScript/TypeScript projects from four production-grade starter templates with Biome, strict TypeScript, Git hooks, GitHub Actions workflows, editor configs, and agent skills preconfigured.',
      `${SITE_URL}/create-xtarter-app/`,
      'https://github.com/agustinusnathaniel/xtarter'
    ),
  ],
});

const LLMS_DETAILS = `**When to use xtarter:**
- Scaffold new JS/TS projects with \`pnpm create xtarter-app@latest\` (or \`npx create-xtarter-app@latest\`) — create-xtarter-app templates include Biome, strict TypeScript, Git hooks, GitHub Actions workflows, and editor configs.
- Bring existing repos to standard with \`pnpx xtarterize@latest\` — tasks for linting/typecheck/CI/editor, idempotent with dry-run preview before writing.
- Use \`check\` / \`dryRun\` to preview without writing; tasks are idempotent so running twice is safe.
- When NOT to use: not a runtime library/framework; JavaScript/TypeScript projects only.
- Full instructions in [xtarter agent instructions](${SITE_URL}/agents.md); discover routes via [sitemap](${SITE_URL}/sitemap-index.xml) and per-page \`.md\` twins (e.g. \`/xtarterize/guide/cli/overview.md\`).

For dedicated usage guidance, installation instructions, and machine-readable resource links, read [xtarter agent instructions](${SITE_URL}/agents.md).`;

const LLMS_OPTIONAL_LINKS = [
  {
    description: 'The machine-readable list of published routes.',
    label: 'XML sitemap',
    url: `${SITE_URL}/sitemap-index.xml`,
  },
  {
    label: 'About this project',
    url: `${SITE_URL}/about/`,
  },
  {
    label: 'Contact channels',
    url: `${SITE_URL}/contact/`,
  },
  {
    label: 'Privacy practices',
    url: `${SITE_URL}/privacy/`,
  },
  {
    description:
      'Usage guidance and machine-readable resource links for agents.',
    label: 'Agent instructions',
    url: `${SITE_URL}/agents.md`,
  },
  {
    label: 'GitHub repository',
    url: 'https://github.com/agustinusnathaniel/xtarter',
  },
  {
    label: 'xtarterize on npm',
    url: 'https://www.npmjs.com/package/xtarterize',
  },
  {
    label: 'create-xtarter-app on npm',
    url: 'https://www.npmjs.com/package/create-xtarter-app',
  },
];

export default defineConfig({
  integrations: [
    astroMermaid(),
    starlight({
      components: {
        Footer: './src/components/StarlightFooter.astro',
        Head: './src/components/StarlightHead.astro',
        Hero: './src/components/LandingHero.astro',
        SiteTitle: './src/components/SiteTitle.astro',
      },
      // favicon: '/favicon.svg',
      customCss: ['./src/styles/global.css'],
      description:
        'Production-grade starter templates and conformance tooling for JavaScript/TypeScript projects.',
      head: [
        {
          attrs: {
            content:
              'xtarter - Production-grade JS/TS starters & conformance tooling',
            property: 'og:title',
          },
          tag: 'meta',
        },
        {
          attrs: {
            content:
              'Start conformant, stay conformant. Scaffold a new JS/TS project or bring an existing repo up to one strict baseline: Biome, strict TypeScript, Git hooks, CI, and editor settings.',
            property: 'og:description',
          },
          tag: 'meta',
        },
        {
          attrs: {
            content: OG_IMAGE_URL,
            property: 'og:image',
          },
          tag: 'meta',
        },
        {
          attrs: { content: 'https://xtarter.sznm.dev', property: 'og:url' },
          tag: 'meta',
        },
        {
          attrs: { content: 'summary_large_image', name: 'twitter:card' },
          tag: 'meta',
        },
        {
          attrs: {
            href: '/favicon.svg',
            rel: 'icon',
            type: 'image/svg+xml',
          },
          tag: 'link',
        },
        {
          attrs: { type: 'application/ld+json' },
          content: JSON_LD,
          tag: 'script',
        },
      ],
      // Mark only: the wordmark is the site title as live text, so it
      // renders in the site's own typeface (styled via .site-title).
      logo: {
        alt: '',
        src: './src/assets/logo-mark.svg',
      },
      plugins: [
        starlightLinksValidator({
          exclude: [
            '/about/**',
            '/contact/**',
            '/privacy/**',
            '/sitemap-index.xml',
          ],
        }),
        starlightLlmsTxt({
          description:
            'Production-grade starter templates and conformance tooling for JavaScript/TypeScript projects. Includes xtarterize (conformance CLI) and create-xtarter-app (scaffolding CLI).',
          details: LLMS_DETAILS,
          optionalLinks: LLMS_OPTIONAL_LINKS,
          projectName: 'xtarter',
        }),
        starlightPageActions({
          prompt:
            'You are an expert on xtarterize and create-xtarter-app. Read {url} and help me understand how to use this tool effectively.',
          share: true,
        }),
        starlightBlog(),
        starlightAutoSidebar(),
        starlightSidebarSwipe(),
      ],
      sidebar: [
        {
          label: 'Home',
          link: '/',
        },
        {
          collapsed: false,
          items: [
            {
              label: 'Overview',
              link: '/xtarterize/',
            },
            {
              label: 'Getting Started',
              link: '/xtarterize/getting-started/',
            },
            {
              label: 'CLI Reference',
              link: '/xtarterize/guide/cli/overview/',
            },
            {
              label: 'Conformance Tasks',
              link: '/xtarterize/guide/tasks/overview/',
            },
            {
              label: 'Configuration',
              link: '/xtarterize/guide/config/overview/',
            },
            {
              label: 'Changelog',
              link: '/xtarterize/changelog/',
            },
            {
              collapsed: true,
              items: [
                {
                  label: 'Contributors',
                  link: '/xtarterize/contributing/contributors/',
                },
                {
                  label: 'Architecture',
                  link: '/xtarterize/contributing/architecture/overview/',
                },
                {
                  label: 'Pipeline',
                  link: '/xtarterize/contributing/core/pipeline/',
                },
                {
                  label: 'Task Architecture',
                  link: '/xtarterize/contributing/tasks/overview/',
                },
              ],
              label: 'Contributing',
            },
          ],
          label: 'xtarterize',
        },
        {
          collapsed: true,
          items: [
            {
              label: 'Overview',
              link: '/create-xtarter-app/',
            },
            {
              label: 'Getting Started',
              link: '/create-xtarter-app/getting-started/',
            },
            {
              label: 'CLI Reference',
              link: '/create-xtarter-app/guide/cli/',
            },
            {
              label: 'Templates',
              link: '/create-xtarter-app/guide/templates/',
            },
            {
              label: 'Vite+ Org Templates',
              link: '/create-xtarter-app/guide/org-templates/',
            },
          ],
          label: 'create-xtarter-app',
        },
        {
          collapsed: true,
          items: [
            {
              label: 'Overview',
              link: '/config/',
            },
            {
              label: 'Setup and rules',
              link: '/config/guide/',
            },
          ],
          label: '@xtarter/config',
        },
      ],
      social: [
        {
          href: 'https://github.com/agustinusnathaniel/xtarter',
          icon: 'github',
          label: 'GitHub',
        },
      ],
      title: 'xtarter',
    }),
  ],
  site: SITE_URL,
  vite: {
    plugins: [tailwindcss()],
  },
});
