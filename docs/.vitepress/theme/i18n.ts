import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

export type Lang = 'en' | 'az'

export function useLang() {
  const { page } = useData()
  // Azerbaijani is the default (site root); English pages live under en/.
  const lang = computed<Lang>(() => (page.value.relativePath.startsWith('en/') ? 'en' : 'az'))
  /** Home page for the current language (with the site base). */
  const home = computed(() => withBase(lang.value === 'en' ? '/en/' : '/'))
  /** A language-neutral link ("/oop/encapsulation") for the current language, with the base. */
  const href = (link: string) => withBase(lang.value === 'en' ? '/en' + link : link)
  return { lang, home, href }
}

export const t = {
  en: {
    ui: {
      code: 'Code', stack: 'Stack', heap: 'Heap', console: 'Console', empty: 'empty', nothing: '(nothing printed yet)',
      back: '← Back', next: 'Next →', play: 'Play', pause: 'Pause', restart: 'Restart', stage: 'Stage',
      noRefs: 'no references · garbage', min: 'min',
      quiz: { title: 'Check yourself', correct: 'Correct!', wrong: 'Not quite.', score: 'Score', perfect: 'Perfect!', again: 'Try again', answered: 'answered', review: 'Review this lesson' },
      gc: { gen0: 'new & young · collected often', gen1: 'buffer · collected sometimes', gen2: 'long-lived · collected rarely', collecting: 'collecting', reachable: 'reachable', garbage: 'garbage', marked: 'marked by GC' }
    },
    eng: {
      journey: ['Read', 'Watch it run', 'Test yourself'], questions: (n: number) => `${n} questions`, xpOn: (n: number) => `+${n} XP`,
      pill: (n: number) => `Test yourself · ${n} questions`, toQuiz: 'Go to the test', minLeft: (n: number) => `${n} min left`,
      q: 'Question', of: 'of', nextQ: 'Next question', finish: 'See my result', review: 'Review answers', hideReview: 'Hide review',
      result: { perfect: 'Perfect score!', good: 'Nicely done.', low: 'Worth another look.' }, earned: (n: number) => `+${n} XP earned`,
      best: (n: number, t: number) => `Best: ${n}/${t}`, yourAnswer: 'Your answer', rightAnswer: 'Correct answer', keys: 'Keys 1–4 pick an answer',
      endTitle: 'Lesson checklist', did: { read: 'Read the lesson', watched: 'Stepped through an animation', quiz: 'Finished the test' },
      quizScore: (s: number, t: number) => `${s}/${t} correct`, notYet: 'not yet', takeQuiz: 'Take the test',
      module: (d: number, t: number) => `Module progress: ${d} of ${t} lessons`, streak: (n: number) => n === 1 ? '1 day in a row' : `${n} days in a row`,
      next: 'Next', xpTotal: 'XP', resume: 'Continue where you left off', resumeEmpty: 'Your progress is saved in this browser', done: 'done',
      lessonsDone: (d: number, t: number) => `${d} / ${t} lessons done`
    },
    acc: {
      signIn: 'Sign in', account: 'Account', close: 'Close',
      title: 'Keep your progress', lead: 'Sign in and your lessons, quiz scores and streak follow you to every device. Without an account everything still works and is kept in this browser.',
      google: 'Continue with Google', github: 'Continue with GitHub',
      stored: 'Only your progress is saved: lessons read, quiz scores and study days. Never your name or email.',
      status: { off: '', loading: 'Connecting…', syncing: 'Saving…', synced: 'Saved to your account', offline: 'Offline: saved in this browser, will sync later', error: 'Could not save. Will try again.' },
      errors: { otherMethod: 'This email already uses the other sign-in method. Please use that one.', network: 'No connection. Check your internet and try again.', unauthorizedDomain: 'Sign-in is not enabled for this address yet.', generic: 'Sign-in did not work. Please try again.', inUse: 'This account already has its own Kodlab progress.', linkFailed: 'Could not connect it. Please try again.' },
      methods: 'Sign-in methods', connected: 'Connected', connect: 'Connect', disconnect: 'Remove',
      methodsHint: 'Connect both to sign in with either one. Your progress stays the same.',
      pending: (which: string, other: string) => `This email already has a Kodlab account that uses ${other}. Continue with ${other} and ${which} will be connected to it.`,
      switchTo: (m: string) => `Switch to that ${m} account and bring this progress`,
      linkedNow: (m: string) => `${m} is connected.`,
      signOut: 'Sign out', del: 'Delete my saved progress', delConfirm: 'Delete your saved progress from your account and this browser? This cannot be undone.',
      via: (p: string) => `Signed in with ${p}`,
      nudge: 'Your progress is only in this browser.', nudgeBtn: 'Sign in to keep it everywhere'
    },
    tagline: 'C# & .NET field guide',
    nav: { curriculum: 'Curriculum', lab: 'Visual lab', how: 'How it works', interview: 'Interview', games: 'Games' },
    startLearning: 'Start learning',
    hero: {
      chip: 'C# & .NET · AZ / EN',
      title: ['Learn the', 'machine', 'behind the code.'],
      lead: 'A calm, visual field guide to C# and .NET — from your first variable to the request pipeline. Read the idea, watch it move, then check yourself.',
      primary: 'Start with foundations',
      secondary: 'Browse the map',
      stats: { concepts: 'Concepts', modules: 'Modules', languages: 'Languages' },
      caption: 'Every lesson has a moving diagram. Press replay and watch the idea work.'
    },
    panel: { file: 'Program.cs', running: 'Running', happened: 'What just happened', allocated: 'object allocated', runs: 'method runs', printed: 'printed' },
    path: {
      eyebrow: 'The path',
      title: ['From first variable', 'to production .NET.'],
      lead: 'Seven modules, one clear route. Start at the top if you are new, or jump straight to the concept that is slowing you down.',
      lessons: 'lessons',
      startHere: 'Start here',
      soon: 'Coming soon',
      quiz: 'Take the module quiz',
      finalMeta: 'Wrap-up',
      finalTitle: 'Final quiz',
      finalLead: 'Twenty questions from every module. A quick way to see what has stuck and what to revisit.',
      finalButton: 'Start the final quiz',
      level: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }
    },
    lab: {
      eyebrow: 'Visual lab',
      title: 'See the idea move.',
      lead: 'Three ideas that are easier to understand when you watch them. Pick one, then replay it until the shape clicks.',
      open: 'Open the full lesson',
      replay: 'Replay',
      motion: 'In motion'
    },
    how: {
      steps: [
        { title: 'Read the idea', text: 'Short explanations in plain language. The “why” comes before the syntax.' },
        { title: 'Watch it move', text: 'Every concept has an animated diagram you can replay until the shape clicks.' },
        { title: 'Check yourself', text: 'One quick question turns reading into understanding — and shows what to revisit.' }
      ]
    },
    cta: { eyebrow: 'Ready?', title: 'Trace your first program.', button: 'Start lesson 01' },
    footer: { line: 'A calm, visual field guide to C# and .NET.', built: 'Built for curious developers. Azerbaijani + English.', top: 'Back to top' }
  },
  az: {
    ui: {
      code: 'Kod', stack: 'Stack', heap: 'Heap', console: 'Konsol', empty: 'boş', nothing: '(hələ heç nə çap olunmayıb)',
      back: '← Geri', next: 'İrəli →', play: 'Başlat', pause: 'Dayan', restart: 'Yenidən', stage: 'Mərhələ',
      noRefs: 'reference yoxdur · garbage', min: 'dəq',
      quiz: { title: 'Özünü yoxla', correct: 'Düzdür!', wrong: 'Tam deyil.', score: 'Nəticə', perfect: 'Əla!', again: 'Yenidən cəhd et', answered: 'cavablandı', review: 'Bu dərsi təkrarla' },
      gc: { gen0: 'yeni və gənc · tez-tez yığılır', gen1: 'buffer · bəzən yığılır', gen2: 'uzunömürlü · nadir hallarda yığılır', collecting: 'yığılır', reachable: 'əlçatan', garbage: 'garbage', marked: 'GC tərəfindən işarələndi' }
    },
    eng: {
      journey: ['Oxu', 'İşləməsinə bax', 'Özünü yoxla'], questions: (n: number) => `${n} sual`, xpOn: (n: number) => `+${n} XP`,
      pill: (n: number) => `Özünü yoxla · ${n} sual`, toQuiz: 'Testə keç', minLeft: (n: number) => `${n} dəq qaldı`,
      q: 'Sual', of: '/', nextQ: 'Növbəti sual', finish: 'Nəticəni gör', review: 'Cavablara bax', hideReview: 'Gizlət',
      result: { perfect: 'Tam bal!', good: 'Yaxşı nəticə.', low: 'Bir daha baxmağa dəyər.' }, earned: (n: number) => `+${n} XP qazandın`,
      best: (n: number, t: number) => `Ən yaxşı: ${n}/${t}`, yourAnswer: 'Sənin cavabın', rightAnswer: 'Düzgün cavab', keys: '1–4 düymələri ilə seç',
      endTitle: 'Dərsin yekunu', did: { read: 'Dərsi oxudun', watched: 'Animasiyanı sona qədər izlədin', quiz: 'Testi bitirdin' },
      quizScore: (s: number, t: number) => `${s}/${t} düz`, notYet: 'hələ yox', takeQuiz: 'Testi həll et',
      module: (d: number, t: number) => `Modul: ${t} dərsdən ${d}-i bitib`, streak: (n: number) => `${n} gün ardıcıl`,
      next: 'Növbəti', xpTotal: 'XP', resume: 'Qaldığın yerdən davam et', resumeEmpty: 'İrəliləyişin bu brauzerdə saxlanılır', done: 'bitib',
      lessonsDone: (d: number, t: number) => `${d} / ${t} dərs bitib`
    },
    acc: {
      signIn: 'Daxil ol', account: 'Hesab', close: 'Bağla',
      title: 'İrəliləyişini saxla', lead: 'Daxil ol və dərslərin, test nəticələrin və ardıcıl günlərin bütün cihazlarında görünsün. Hesab olmadan da hər şey işləyir və bu brauzerdə saxlanılır.',
      google: 'Google ilə davam et', github: 'GitHub ilə davam et',
      stored: 'Yalnız irəliləyişin saxlanılır: oxunan dərslər, test nəticələri və günlər. Adın və email-in yox.',
      status: { off: '', loading: 'Qoşulur…', syncing: 'Saxlanılır…', synced: 'Hesabında saxlanılıb', offline: 'Oflayn: bu brauzerdə saxlanılıb, sonra sinxronlaşacaq', error: 'Saxlamaq alınmadı. Yenidən cəhd ediləcək.' },
      errors: { otherMethod: 'Bu email artıq digər giriş üsulu ilə istifadə olunur. Həmin üsulla daxil ol.', network: 'Bağlantı yoxdur. İnterneti yoxla və yenidən cəhd et.', unauthorizedDomain: 'Bu ünvan üçün giriş hələ aktiv deyil.', generic: 'Giriş alınmadı. Yenidən cəhd et.', inUse: 'Bu hesabın artıq ayrıca Kodlab irəliləyişi var.', linkFailed: 'Qoşmaq alınmadı. Yenidən cəhd et.' },
      methods: 'Giriş üsulları', connected: 'Qoşulub', connect: 'Qoş', disconnect: 'Ayır',
      methodsHint: 'İkisini də qoş ki, istənilən biri ilə daxil ola biləsən. İrəliləyişin eyni qalır.',
      pending: (which: string, other: string) => `Bu email-in artıq ${other} ilə Kodlab hesabı var. ${other} ilə davam et, ${which} da həmin hesaba qoşulacaq.`,
      switchTo: (m: string) => `Həmin ${m} hesabına keç və bu irəliləyişi apar`,
      linkedNow: (m: string) => `${m} qoşuldu.`,
      signOut: 'Çıxış et', del: 'Saxlanmış irəliləyişimi sil', delConfirm: 'Saxlanmış irəliləyişin hesabından və bu brauzerdən silinsin? Bunu geri qaytarmaq olmur.',
      via: (p: string) => `${p} ilə daxil olmusan`,
      nudge: 'İrəliləyişin yalnız bu brauzerdədir.', nudgeBtn: 'Hər yerdə saxlamaq üçün daxil ol'
    },
    tagline: 'C# və .NET bələdçisi',
    nav: { curriculum: 'Proqram', lab: 'Laboratoriya', how: 'Necə işləyir', interview: 'Müsahibə', games: 'Oyunlar' },
    startLearning: 'Öyrənməyə başla',
    hero: {
      chip: 'C# və .NET · AZ / EN',
      title: ['Kodun arxasındakı', 'maşını', 'öyrən.'],
      lead: 'C# və .NET üçün sakit, vizual bələdçi — ilk variable-dan request pipeline-ına qədər. İdeyanı oxu, hərəkətdə izlə, sonra özünü yoxla.',
      primary: 'Əsaslardan başla',
      secondary: 'Xəritəyə bax',
      stats: { concepts: 'Mövzu', modules: 'Modul', languages: 'Dillər' },
      caption: 'Hər dərsdə hərəkətli diaqram var. Təkrar düyməsini bas və ideyanın işini izlə.'
    },
    panel: { file: 'Program.cs', running: 'İşləyir', happened: 'Nə baş verdi', allocated: 'object yaradıldı', runs: 'method işləyir', printed: 'çap olundu' },
    path: {
      eyebrow: 'Yol',
      title: ['İlk variable-dan', 'real .NET layihəsinə.'],
      lead: 'Yeddi modul, bir aydın yol. Yenisənsə yuxarıdan başla, ya da səni ləngidən mövzuya birbaşa keç.',
      lessons: 'dərs',
      startHere: 'Buradan başla',
      soon: 'Tezliklə',
      quiz: 'Modul testini həll et',
      finalMeta: 'Yekun',
      finalTitle: 'Yekun test',
      finalLead: 'Bütün modullardan iyirmi sual. Nəyin yadda qaldığını və nəyi təkrarlamaq lazım olduğunu tez görmək üçün.',
      finalButton: 'Yekun testə başla',
      level: { beginner: 'Başlanğıc', intermediate: 'Orta', advanced: 'İrəli' }
    },
    lab: {
      eyebrow: 'Vizual laboratoriya',
      title: 'İdeyanı hərəkətdə gör.',
      lead: 'İzləyəndə daha asan başa düşülən üç ideya. Birini seç və forma yerinə oturana qədər təkrarla.',
      open: 'Tam dərsi aç',
      replay: 'Təkrar',
      motion: 'Hərəkətdə'
    },
    how: {
      steps: [
        { title: 'İdeyanı oxu', text: 'Sadə dildə qısa izahlar. “Niyə” sualı sintaksisdən əvvəl gəlir.' },
        { title: 'Hərəkətdə izlə', text: 'Hər mövzunun forma yerinə oturana qədər təkrarlaya biləcəyin animasiyalı diaqramı var.' },
        { title: 'Özünü yoxla', text: 'Bir qısa sual oxumağı anlamağa çevirir — və nəyi təkrarlamalı olduğunu göstərir.' }
      ]
    },
    cta: { eyebrow: 'Hazırsan?', title: 'İlk proqramını izlə.', button: '01-ci dərsə başla' },
    footer: { line: 'C# və .NET üçün sakit, vizual bələdçi.', built: 'Maraqlı developerlər üçün. Azərbaycan + ingilis dili.', top: 'Yuxarı qayıt' }
  }
}
