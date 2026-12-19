import { defineConfig } from 'vitepress'
import { sidebar } from './theme/curriculum'

export default defineConfig({
  title: 'Kodlab',
  description: 'A calm, visual field guide to C# and .NET: plain explanations and step-by-step animations.',
  // GitHub Pages serves the site at https://<user>.github.io/Kodlab/
  base: '/Kodlab/',
  lastUpdated: true,
  cleanUrls: true,
  appearance: false,
  head: [
    ['link', { rel: 'icon', href: '/Kodlab/logo.svg' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap' }]
  ],

  locales: {
    root: { label: 'English', lang: 'en' },
    az: { label: 'Azərbaycanca', lang: 'az', link: '/az/' }
  },

  markdown: { lineNumbers: true },

  themeConfig: {
    siteTitle: false,
    nav: [],
    sidebar: { '/': sidebar() },
    search: { provider: 'local' },
    outline: { level: [2, 3], label: 'On this page' },
    docFooter: { prev: 'Previous lesson', next: 'Next lesson' }
  }
})
