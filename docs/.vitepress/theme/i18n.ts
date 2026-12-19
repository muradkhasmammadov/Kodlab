import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

export type Lang = 'en' | 'az'

export function useLang() {
  const { page } = useData()
  const lang = computed<Lang>(() => (page.value.relativePath.startsWith('az/') ? 'az' : 'en'))
  /** Home page for the current language (with the site base). */
  const home = computed(() => withBase(lang.value === 'az' ? '/az/' : '/'))
  return { lang, home }
}

export const t = {
  en: {
    tagline: 'C# & .NET field guide',
    nav: { curriculum: 'Curriculum', lab: 'Visual lab', how: 'How it works' },
    startLearning: 'Start learning',
    hero: {
      chip: 'C# & .NET · EN / AZ',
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
    footer: { line: 'A calm, visual field guide to C# and .NET.', built: 'Built for curious developers. English + Azerbaijani.', top: 'Back to top' }
  },
  az: {
    tagline: 'C# və .NET bələdçisi',
    nav: { curriculum: 'Proqram', lab: 'Vizual laboratoriya', how: 'Necə işləyir' },
    startLearning: 'Öyrənməyə başla',
    hero: {
      chip: 'C# və .NET · EN / AZ',
      title: ['Kodun arxasındakı', 'maşını', 'öyrən.'],
      lead: 'C# və .NET üçün sakit, vizual bələdçi — ilk dəyişəndən sorğu konveyerinə qədər. İdeyanı oxu, hərəkətdə izlə, sonra özünü yoxla.',
      primary: 'Əsaslardan başla',
      secondary: 'Xəritəyə bax',
      stats: { concepts: 'Mövzu', modules: 'Modul', languages: 'Dillər' },
      caption: 'Hər dərsdə hərəkətli diaqram var. Təkrar düyməsini bas və ideyanın işini izlə.'
    },
    panel: { file: 'Program.cs', running: 'İşləyir', happened: 'Nə baş verdi', allocated: 'obyekt yaradıldı', runs: 'metod işləyir', printed: 'çap olundu' },
    path: {
      eyebrow: 'Yol',
      title: ['İlk dəyişəndən', 'real .NET layihəsinə.'],
      lead: 'Yeddi modul, bir aydın marşrut. Yenisənsə yuxarıdan başla, ya da səni ləngidən mövzuya birbaşa keç.',
      lessons: 'dərs',
      startHere: 'Buradan başla',
      soon: 'Tezliklə',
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
    footer: { line: 'C# və .NET üçün sakit, vizual bələdçi.', built: 'Maraqlı developerlər üçün. İngilis + Azərbaycan dili.', top: 'Yuxarı qayıt' }
  }
}
