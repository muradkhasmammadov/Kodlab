import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Kodlab',
  description: 'Learn C# and .NET deeply: simple explanations and step-by-step animations.',
  // GitHub Pages serves the site at https://<user>.github.io/Kodlab/
  base: '/Kodlab/',
  lastUpdated: true,
  cleanUrls: true,
  head: [['link', { rel: 'icon', href: '/Kodlab/logo.svg' }]],

  markdown: {
    lineNumbers: true
  },

  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: 'Start here', link: '/guide/start-here' },
      { text: 'Roadmap', link: '/roadmap' },
      { text: 'Lessons', link: '/foundations/how-csharp-runs' }
    ],

    sidebar: [
      {
        text: '🧭 Guide',
        items: [
          { text: 'Start here', link: '/guide/start-here' },
          { text: 'Full roadmap', link: '/roadmap' }
        ]
      },
      {
        text: '1 · Foundations',
        collapsed: false,
        items: [
          { text: 'How C# code runs', link: '/foundations/how-csharp-runs' },
          { text: 'Variables & types', link: '/foundations/variables-and-types' }
        ]
      },
      {
        text: '2 · Memory',
        collapsed: false,
        items: [
          { text: 'Value vs reference types', link: '/memory/value-vs-reference' },
          { text: 'Boxing & unboxing', link: '/memory/boxing' },
          { text: 'Garbage collection', link: '/memory/garbage-collection' }
        ]
      },
      {
        text: '3 · LINQ',
        collapsed: false,
        items: [{ text: 'Deferred execution', link: '/linq/deferred-execution' }]
      },
      {
        text: '4 · Async',
        collapsed: false,
        items: [{ text: 'async / await', link: '/async/async-await' }]
      }
    ],

    socialLinks: [{ icon: 'github', link: 'https://github.com/muradkhasmammadov/Kodlab' }],
    search: { provider: 'local' },
    outline: { level: [2, 3], label: 'On this page' },
    docFooter: { prev: '← Previous lesson', next: 'Next lesson →' },
    footer: { message: 'Learn by seeing. Built with VitePress.' }
  }
})
