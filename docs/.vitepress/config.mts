import { defineConfig } from 'vitepress'
import { sidebar } from './theme/curriculum'

export default defineConfig({
  title: 'Kodlab',
  description: 'C# və .NET üçün sakit, vizual bələdçi: sadə izahlar və addım-addım animasiyalar.',
  // GitHub Pages serves the site at https://<user>.github.io/Kodlab/
  base: '/Kodlab/',
  lastUpdated: true,
  cleanUrls: true,
  appearance: false,
  head: [
    ['link', { rel: 'icon', href: '/Kodlab/logo.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'apple-touch-icon', href: '/Kodlab/apple-touch-icon.png' }],
    ['link', { rel: 'manifest', href: '/Kodlab/manifest.webmanifest' }],
    ['meta', { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }],
    ['meta', { name: 'theme-color', content: '#f3f2ee' }],
    ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-title', content: 'Kodlab' }],
    ['meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap' }]
  ],

  // Azerbaijani is the default language (site root); English lives under /en/.
  locales: {
    root: {
      label: 'Azərbaycanca',
      lang: 'az',
      themeConfig: {
        outline: { level: [2, 3], label: 'Bu səhifədə' },
        docFooter: { prev: 'Əvvəlki', next: 'Növbəti' },
        lastUpdatedText: 'Son yenilənmə',
        returnToTopLabel: 'Yuxarı qayıt',
        sidebarMenuLabel: 'Menyu'
      }
    },
    en: {
      label: 'English',
      lang: 'en',
      link: '/en/',
      description: 'A calm, visual field guide to C# and .NET: plain explanations and step-by-step animations.',
      themeConfig: {
        outline: { level: [2, 3], label: 'On this page' },
        docFooter: { prev: 'Previous', next: 'Next' }
      }
    }
  },

  markdown: { lineNumbers: true },

  themeConfig: {
    siteTitle: false,
    nav: [],
    sidebar: { '/en/': sidebar('en'), '/': sidebar('az') },
    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: 'Axtar', buttonAriaLabel: 'Axtar' },
              modal: {
                displayDetails: 'Ətraflı göstər',
                resetButtonTitle: 'Təmizlə',
                backButtonTitle: 'Bağla',
                noResultsText: 'Nəticə tapılmadı',
                footer: { selectText: 'seç', navigateText: 'keç', closeText: 'bağla' }
              }
            }
          }
        }
      }
    }
  }
})
