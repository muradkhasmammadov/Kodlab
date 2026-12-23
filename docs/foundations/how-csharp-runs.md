# C# necə işləyir

<div class="tldr">
<b>Bir cümlədə</b> C# kodunuz əvvəlcə <b>IL</b> adlanan universal aralıq dilə kompilyasiya olunur, sonra isə proqram işləyərkən <b>.NET runtime</b> həmin IL-i məhz sizin kompüteriniz üçün real maşın təlimatlarına çevirir.
</div>

## Həyatdan bənzətmə

<div class="analogy">

Təsəvvür edin ki, bir resepti **azərbaycanca** (C#) yazırsınız. Paylaşmazdan əvvəl tərcüməçi onu dünyada hər kəsin başa düşəcəyi **şəkilli universal reseptə** (IL) çevirir. Yaponiyadakı aşpaz onu götürəndə **yerli köməkçi** (JIT kompilyatoru) şəkilli resepti oxuyur və hər addımı aşpaza lazım olduğu anda **yapon dilində** (həmin prosessor üçün maşın kodu) izah edir.

</div>

Resepti bir dəfə yazırsınız və o, hər mətbəxdə işləyir. Elə buna görə eyni `.dll` faylı Windows, Linux və macOS-da işləyə bilir.

## Yolu izlə

**Başlat** düyməsini basın və ya istənilən mərhələyə klikləyin.

<script setup>
const stages = [
  {
    title: 'C# mənbə kodu',
    text: 'Siz <code>.cs</code> fayllarında insanın oxuya biləcəyi kod yazırsınız. Kompüter bunu birbaşa icra edə bilmir.',
    sample: 'int Add(int a, int b)\n{\n    return a + b;\n}'
  },
  {
    title: 'Roslyn kompilyatoru',
    text: '<code>dotnet build</code> işlədəndə C# kompilyatoru (<b>Roslyn</b>) kodunuzu xətalara görə yoxlayır (səhv tiplər, unudulmuş nöqtəli vergül…) və onu tərcümə edir. Bu, <b>bir dəfə, sizin kompüterinizdə</b> baş verir.'
  },
  {
    title: '.dll daxilində IL',
    text: 'Nəticə <code>.dll</code> faylında (<b>assembly</b>) saxlanılan <b>IL (Intermediate Language)</b> olur. IL xəyali prosessor üçün assembler dilinə bənzəyir. .dll faylında həmçinin <b>metaməlumat</b> da var: hər tipin və metodun təsviri.',
    sample: 'ldarg.1   // a-nı hesablama stekinə qoy\nldarg.2   // b-ni qoy\nadd       // ikisini götür, a + b qoy\nret       // yuxarıdakı dəyəri qaytar'
  },
  {
    title: 'CLR onu yükləyir',
    text: 'Proqramı başladanda <b>CLR (Common Language Runtime)</b> assembly-ni yükləyir, IL-in təhlükəsiz olduğunu yoxlayır və tipləri hazırlayır. CLR .NET-in "mühərrikidir": yaddaşı (zibil yığımı), istisnaları və axınları da o idarə edir.'
  },
  {
    title: 'JIT kompilyatoru',
    text: 'Metod ilk dəfə çağırılanda <b>JIT (Just-In-Time) kompilyatoru</b> onun IL-ini prosessorunuz (x64, ARM…) üçün <b>native maşın koduna</b> çevirir. Nəticə yadda saxlanılır, ona görə ikinci çağırış dərhal olur. Tez-tez işləyən metodlar sonra <b>daha çox optimallaşdırma ilə yenidən kompilyasiya olunur</b> (buna <i>pilləli kompilyasiya</i> deyilir).',
    sample: 'lea eax, [rdx+r8]   ; x64 maşın kodu\nret'
  },
  {
    title: 'Prosessor icra edir',
    text: 'İndi prosessor real maşın təlimatlarını icra edir. <code>Add(2, 3)</code> çağırışınız <b>5</b> qaytarır.'
  }
]

const quiz = [
  {
    q: 'Roslyn kompilyatoru nə yaradır?',
    options: ['Prosessorunuz üçün maşın kodu', '.dll daxilində IL (Intermediate Language)', 'JavaScript', 'Yalnız Windows üçün .exe'],
    answer: 1,
    why: 'Roslyn C#-ı IL-ə çevirir. Maşın kodunu sonra, proqram işləyəndə JIT yaradır.'
  },
  {
    q: 'JIT metodu nə vaxt kompilyasiya edir?',
    options: ['<code>dotnet build</code> işlədəndə', 'Metod ilk dəfə çağırılanda', 'Heç vaxt: IL interpretasiya olunur', 'Yalnız Debug rejimində'],
    answer: 1,
    why: 'Just-In-Time "lazım olandan bir az əvvəl" deməkdir: metodun ilk çağırışı onun kompilyasiyasını işə salır.'
  },
  {
    q: 'Niyə eyni .dll həm Linux, həm də Windows-da işləyə bilir?',
    options: ['Çünki hər ikisi üçün maşın kodu saxlayır', 'Çünki IL prosessordan asılı deyil və hər ƏS-in onu kompilyasiya edən öz CLR-i var', 'Docker sayəsində', 'İşləyə bilməz'],
    answer: 1,
    why: 'IL heç bir prosessordan və ya əməliyyat sistemindən asılı deyil. Onu yerli runtime native koda çevirir.'
  }
]
</script>

<FlowAnim title="C#-dan prosessora qədər" :stages="stages" />

## Dərinə

### ".NET" əslində nədir?

".NET" sözü bir neçə şeyi əhatə edir:

| Hissə | Nədir |
|---|---|
| **C#** | *Dil*: yazdığınız mətn. (F# və VB.NET də IL-ə kompilyasiya olunur.) |
| **Roslyn** | *Kompilyator*: C# → IL. |
| **IL / CIL** | `.dll` fayllarında saxlanılan *aralıq dil*. |
| **CLR** | *İcra mühərriki*: IL-i yükləyir, JIT ilə kompilyasiya edir, yaddaşı idarə edir. |
| **BCL** | *Base Class Library*: `List<T>`, `File`, `HttpClient` kimi hazır kod. |
| **SDK** | *Alətlər*: `dotnet` əmri, kompilyator, şablonlar. |

### Niyə C++ kimi birbaşa maşın koduna kompilyasiya etmirik?

IL bir neçə böyük üstünlük verir:

- **Daşınan:** bir `.dll` .NET runtime olan istənilən ƏS və prosessorda işləyir.
- **Təhlükəsiz:** runtime kodu yoxlaya və yaddaşı sizin yerinizə idarə edə bilir.
- ***Sizin* kompüter üçün optimallaşdırılmış:** JIT hansı prosessorda işlədiyini dəqiq bilir və onun xüsusi təlimatlarından istifadə edə bilir.

Bunun qiyməti kiçik **başlanğıc xərcidir**, çünki metodlar ilk dəfə JIT ilə kompilyasiya olunmalıdır. Başlanğıc sürəti həqiqətən vacib olanda .NET əvvəlcədən **Native AOT** ilə də kompilyasiya edə bilir (proqramın sonrakı hissəsində).

### Özünüz baxın

İstənilən kodun IL-inə baxa bilərsiniz:

- Onlayn: kodu [sharplab.io](https://sharplab.io) saytına yapışdırın və sağda **IL** və ya **JIT Asm** seçin.
- Lokal: `.dll` faylını **ILSpy** və ya **dotPeek** ilə açın.

## Tipik səhvlər

- **"C# interpretasiya olunur."** Xeyr. IL icra olunmazdan əvvəl həmişə maşın koduna **kompilyasiya olunur** (JIT ilə, ya da AOT ilə əvvəlcədən).
- **".dll maşın kodudur."** .NET `.dll` faylı prosessor təlimatlarını yox, **IL və metaməlumatı** saxlayır.
- **"Bir dəfə kompilyasiya olundusa, bir daha olunmur."** Roslyn bir dəfə, qurulma zamanı işləyir. JIT isə tətbiq hər başlayanda işləyir.

<Quiz :questions="quiz" />

**Növbəti:** [Dəyişənlər, tiplər və null →](/foundations/variables-and-types)
