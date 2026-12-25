// Single source of truth for the course structure.
// `link` is set only for lessons that are written; the rest show as "coming soon".

export type Level = 'beginner' | 'intermediate' | 'advanced'
export interface Lesson { title: { en: string; az: string }; level: Level; min: number; link?: string; start?: boolean }
export interface Module { slug: string; title: { en: string; az: string }; blurb: { en: string; az: string }; lessons: Lesson[] }

const L = (en: string, az: string, level: Level, min: number, link?: string, start = false): Lesson =>
  ({ title: { en, az }, level, min, link, start })

export const modules: Module[] = [
  {
    slug: 'foundations',
    title: { en: 'Foundations', az: 'Əsaslar' },
    blurb: {
      en: 'The mental model: how code becomes instructions, how data is stored, and how a program decides what to do next.',
      az: 'Əsas model: kod necə təlimata çevrilir, məlumat necə saxlanılır və proqram növbəti addımı necə seçir.'
    },
    lessons: [
      L('How C# runs', 'C# necə işləyir', 'beginner', 6, '/foundations/how-csharp-runs', true),
      L('Variables, types & nullability', 'Variable-lar, tiplər və null', 'beginner', 7, '/foundations/variables-and-types'),
      L('Control flow', 'Control flow', 'beginner', 5, '/foundations/control-flow'),
      L('Methods & the call stack', 'Method-lar və call stack', 'beginner', 6, '/foundations/methods-and-call-stack'),
      L('Strings & text', 'String-lər və mətn', 'beginner', 6, '/foundations/strings')
    ]
  },
  {
    slug: 'oop',
    title: { en: 'Object-oriented C#', az: 'Object-oriented C#' },
    blurb: {
      en: 'Model a domain with objects that protect their state, share behavior, and depend on contracts instead of concrete classes.',
      az: 'Vəziyyətini qoruyan, davranış paylaşan və konkret class-lara deyil, müqavilələrə bağlı olan object-lərlə modelləşdirmə.'
    },
    lessons: [
      L('Classes & objects', 'Class-lar və object-lər', 'beginner', 6, '/oop/classes-and-objects'),
      L('Encapsulation & properties', 'Encapsulation və property-lər', 'beginner', 6, '/oop/encapsulation'),
      L('Inheritance & polymorphism', 'Inheritance və polymorphism', 'intermediate', 7, '/oop/inheritance-polymorphism'),
      L('Interfaces & abstract classes', 'Interface-lər və abstract class-lar', 'intermediate', 7, '/oop/interfaces-abstract-classes'),
      L('Records, structs & enums', 'Record-lar, struct-lar və enum-lar', 'intermediate', 7, '/oop/records-structs-enums'),
      L('Static members & extension methods', 'Static member-lər və extension method-lar', 'intermediate', 6, '/oop/static-and-extension-methods')
    ]
  },
  {
    slug: 'data',
    title: { en: 'Data & functional tools', az: 'Məlumat və funksional alətlər' },
    blurb: {
      en: 'Query collections, write reusable types, pass behavior around, and make decisions by shape.',
      az: 'Collection-ları sorğulamaq, təkrar istifadə olunan tiplər yazmaq, davranışı ötürmək və formaya görə qərar vermək.'
    },
    lessons: [
      L('Collections & LINQ', 'Collection-lar və LINQ', 'beginner', 7, '/linq/deferred-execution'),
      L('Generics', 'Generic-lər', 'intermediate', 6, '/data/generics'),
      L('Delegates, events & lambdas', 'Delegate-lər, event-lər və lambda-lar', 'intermediate', 7, '/data/delegates-events-lambdas'),
      L('Pattern matching', 'Pattern matching', 'intermediate', 6, '/data/pattern-matching'),
      L('Iterators & yield', 'Iterator-lar və yield', 'intermediate', 6, '/data/iterators-and-yield')
    ]
  },
  {
    slug: 'memory-concurrency',
    title: { en: 'Memory & concurrency', az: 'Memory və concurrency' },
    blurb: {
      en: 'Understand where data lives, how .NET cleans up, and how async code keeps threads free while work is waiting.',
      az: 'Məlumatın harada yaşadığını, .NET-in necə təmizlədiyini və async kodun gözləmə zamanı thread-ləri necə azad saxladığını anlayın.'
    },
    lessons: [
      L('Stack, heap & references', 'Stack, heap və reference-lər', 'intermediate', 7, '/memory/value-vs-reference'),
      L('Garbage collection & disposal', 'Garbage collection və Dispose', 'intermediate', 7, '/memory/garbage-collection'),
      L('async/await & Tasks', 'async/await və Task-lar', 'intermediate', 8, '/async/async-await'),
      L('Exceptions & error handling', 'Exception-lar və error handling', 'intermediate', 6, '/errors/exceptions'),
      L('Threads, locks & thread safety', 'Thread-lər, lock-lar və thread safety', 'advanced', 8, '/concurrency/threads-and-locks')
    ]
  },
  {
    slug: 'platform',
    title: { en: 'The .NET platform', az: '.NET platforması' },
    blurb: {
      en: 'Move from language features to the platform: projects, dependency injection, configuration and the ASP.NET Core request pipeline.',
      az: 'Dil imkanlarından platformaya keçid: layihələr, dependency injection, configuration və ASP.NET Core request pipeline-ı.'
    },
    lessons: [
      L('Projects, solutions & SDK', 'Layihələr, solution-lar və SDK', 'beginner', 6, '/platform/projects-and-sdk'),
      L('Dependency injection & hosting', 'Dependency injection və hosting', 'intermediate', 7, '/platform/dependency-injection'),
      L('Configuration, logging & options', 'Configuration, logging və options', 'intermediate', 7, '/platform/configuration-and-logging'),
      L('ASP.NET Core pipeline', 'ASP.NET Core pipeline', 'intermediate', 8, '/platform/aspnet-core-pipeline'),
      L('Entity Framework Core', 'Entity Framework Core', 'intermediate', 8, '/platform/ef-core')
    ]
  },
  {
    slug: 'testing',
    title: { en: 'Testing & quality', az: 'Test və keyfiyyət' },
    blurb: {
      en: 'Prove your code works and keep it working: unit tests, test doubles, integration tests and debugging.',
      az: 'Kodun işlədiyini sübut edin və elə saxlayın: unit testlər, test double-ları, inteqrasiya testləri və debugging.'
    },
    lessons: [
      L('Unit testing with xUnit', 'xUnit ilə unit testing', 'beginner', 6, '/testing/unit-testing'),
      L('Mocks & test doubles', 'Mock-lar və test double-lar', 'intermediate', 6, '/testing/mocks-and-test-doubles'),
      L('Integration tests', 'Integration test-lər', 'intermediate', 7, '/testing/integration-tests'),
      L('Debugging & diagnostics', 'Debugging və diagnostics', 'intermediate', 6, '/testing/debugging-and-diagnostics')
    ]
  },
  {
    slug: 'performance',
    title: { en: 'Performance & internals', az: 'Performance və internals' },
    blurb: {
      en: 'Look under the hood: allocations, Span<T>, the JIT, and how to measure instead of guess.',
      az: 'Mühərrikin içinə baxın: allocation-lar, Span<T>, JIT və təxmin etmək əvəzinə ölçmək.'
    },
    lessons: [
      L('Boxing & allocations', 'Boxing və allocation-lar', 'intermediate', 5, '/memory/boxing'),
      L('Span<T> & memory', 'Span<T> və memory', 'advanced', 7, '/performance/span-and-memory'),
      L('The JIT & tiered compilation', 'JIT və tiered compilation', 'advanced', 7, '/performance/jit-and-tiered-compilation'),
      L('Benchmarking', 'Benchmark', 'advanced', 6, '/performance/benchmarking'),
      L('Reflection, attributes & source generators', 'Reflection, attribute-lər və source generator-lar', 'advanced', 7, '/performance/reflection-and-source-generators')
    ]
  }
]

export const lessonCount = modules.reduce((n, m) => n + m.lessons.length, 0)

type Lang = 'en' | 'az'

/** Lesson links are stored language-neutral; English lives under /en/. */
export const localize = (link: string, lang: Lang) => (lang === 'en' ? '/en' + link : link)
export const quizLink = (m: Module) => '/quiz/' + m.slug
export const finalQuizLink = '/quiz/final'

const label = {
  en: { quiz: 'Module quiz', final: 'Final quiz', finalGroup: 'Wrap-up' },
  az: { quiz: 'Modul testi', final: 'Yekun test', finalGroup: 'Yekun' }
}
const esc = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Every page in reading order: lessons, then each module's quiz, then the final quiz. */
export function readingOrder(lang: Lang) {
  const pages: { title: string; link: string }[] = []
  for (const m of modules) {
    for (const l of m.lessons) if (l.link) pages.push({ title: l.title[lang], link: localize(l.link, lang) })
    pages.push({ title: `${label[lang].quiz}: ${m.title[lang]}`, link: localize(quizLink(m), lang) })
  }
  pages.push({ title: label[lang].final, link: localize(finalQuizLink, lang) })
  return pages
}

/** VitePress sidebar built from the modules, one per language. */
export function sidebar(lang: Lang) {
  return [
    ...modules.map((m, i) => ({
      text: `${String(i + 1).padStart(2, '0')} · ${m.title[lang]}`,
      collapsed: false,
      items: [
        ...m.lessons.filter((l) => l.link).map((l) => ({ text: esc(l.title[lang]), link: localize(l.link!, lang) })),
        { text: label[lang].quiz, link: localize(quizLink(m), lang) }
      ]
    })),
    { text: label[lang].finalGroup, collapsed: false, items: [{ text: label[lang].final, link: localize(finalQuizLink, lang) }] },
    {
      text: lang === 'az' ? 'Oyunlar' : 'Games',
      collapsed: false,
      items: [
        { text: lang === 'az' ? 'Bütün oyunlar' : 'All games', link: localize('/games/', lang) },
        { text: lang === 'az' ? 'Stack yoxsa Heap?' : 'Stack or Heap?', link: localize('/games/stack-or-heap', lang) },
        { text: lang === 'az' ? 'Nə çap edəcək?' : 'What does it print?', link: localize('/games/output', lang) },
        { text: lang === 'az' ? 'Bug ovu' : 'Bug hunt', link: localize('/games/bug-hunt', lang) },
        { text: lang === 'az' ? 'Sıraya düz' : 'Put it in order', link: localize('/games/order', lang) }
      ]
    },
    {
      text: lang === 'az' ? 'Müsahibə' : 'Mock interview',
      collapsed: false,
      items: [
        { text: lang === 'az' ? 'Səviyyə seç' : 'Choose a level', link: localize('/interview/', lang) },
        ...['Junior', 'Middle', 'Senior'].map((n) => ({ text: n, link: localize('/interview/' + n.toLowerCase(), lang) }))
      ]
    }
  ]
}
