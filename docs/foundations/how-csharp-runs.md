# C# necə işləyir

<div class="tldr">
<b>Bir cümlədə</b> C# kodunuz əvvəlcə <b>IL</b> adlanan universal intermediate language-ə compile olunur, sonra isə proqram işləyərkən <b>.NET runtime</b> həmin IL-i məhz sizin kompüteriniz üçün real maşın təlimatlarına çevirir.
</div>

## Real bənzətmə

<div class="analogy">

Təsəvvür edin ki, bir resepti **azərbaycanca** (C#) yazırsınız. Paylaşmazdan əvvəl tərcüməçi onu dünyada hər kəsin başa düşəcəyi **şəkilli universal reseptə** (IL) çevirir. Yaponiyadakı aşpaz onu götürəndə **yerli köməkçi** (JIT compiler-i) şəkilli resepti oxuyur və hər addımı aşpaza lazım olduğu anda **yapon dilində** (həmin prosessor üçün machine code) izah edir.

</div>

Resepti bir dəfə yazırsınız və o, hər mətbəxdə işləyir. Elə buna görə eyni `.dll` faylı Windows, Linux və macOS-da işləyə bilir.

## Yolu izlə

**Başlat** düyməsini basın və ya istənilən mərhələyə klikləyin.

<script setup>
const stages = [
  {
    title: 'C# source code',
    text: 'Siz <code>.cs</code> fayllarında insanın oxuya biləcəyi kod yazırsınız. Kompüter bunu birbaşa icra edə bilmir.',
    sample: 'int Add(int a, int b)\n{\n    return a + b;\n}'
  },
  {
    title: 'Roslyn compiler-i',
    text: '<code>dotnet build</code> işlədəndə C# compiler-i (<b>Roslyn</b>) kodunuzu xətalara görə yoxlayır (səhv tiplər, unudulmuş nöqtəli vergül…) və onu tərcümə edir. Bu, <b>bir dəfə, sizin kompüterinizdə</b> baş verir.'
  },
  {
    title: '.dll daxilində IL',
    text: 'Nəticə <code>.dll</code> faylında (<b>assembly</b>) saxlanılan <b>IL (Intermediate Language)</b> olur. IL xəyali prosessor üçün assembly dilinə bənzəyir. .dll faylında həmçinin <b>metadata</b> da var: hər tipin və method-un təsviri.',
    sample: 'ldarg.1   // a-nı hesablama stack-inə qoy\nldarg.2   // b-ni qoy\nadd       // ikisini götür, a + b qoy\nret       // yuxarıdakı dəyəri qaytar'
  },
  {
    title: 'CLR onu yükləyir',
    text: 'Proqramı başladanda <b>CLR (Common Language Runtime)</b> assembly-ni yükləyir, IL-in təhlükəsiz olduğunu yoxlayır və tipləri hazırlayır. CLR .NET-in "mühərrikidir": yaddaşı (garbage collection), exception-ları və thread-ləri da o idarə edir.'
  },
  {
    title: 'JIT compiler-i',
    text: 'Method ilk dəfə çağırılanda <b>JIT (Just-In-Time) compiler-i</b> onun IL-ini prosessorunuz (x64, ARM…) üçün <b>native machine code-a</b> çevirir. Nəticə yadda saxlanılır, ona görə ikinci çağırış dərhal olur. Tez-tez işləyən method-lar sonra <b>daha çox optimallaşdırma ilə yenidən compile olunur</b> (buna <i>tiered compilation</i> deyilir).',
    sample: 'lea eax, [rdx+r8]   ; x64 machine code\nret'
  },
  {
    title: 'Prosessor icra edir',
    text: 'İndi prosessor real maşın təlimatlarını icra edir. <code>Add(2, 3)</code> çağırışınız <b>5</b> qaytarır.'
  }
]

// Memory animation
const memTitle = 'Proqram işləyəndə yaddaş'
const memCode = `int year = 2026;
string name = "Kodlab";
var langs = new List<string> { "C#", "F#" };
Console.WriteLine($"{name} {year} {langs.Count}");`
const yS = (vars) => [{ frame: 'Main', vars }]
const yYear = { name: 'year', type: 'int', value: '2026' }
const yName = { name: 'name', type: 'string', ref: '#1' }
const yLangs = { name: 'langs', type: 'List<string>', ref: '#2' }
const yH = (g) => [{ id: '#1', type: 'string', value: '"Kodlab"', garbage: g }, { id: '#2', type: 'List<string>', fields: [{ name: '_items', ref: '#3' }, { name: '_size', value: '2' }], garbage: g }, { id: '#3', type: 'string[4]', fields: [{ name: '[0]', ref: '#4' }, { name: '[1]', ref: '#5' }, { name: '[2]', value: 'null' }, { name: '[3]', value: 'null' }], garbage: g }, { id: '#4', type: 'string', value: '"C#"', garbage: g }, { id: '#5', type: 'string', value: '"F#"', garbage: g }]
const memSteps = [
  { line: 1, text: '<code>Main</code> işə düşəndə stack-də onun <b>çərçivəsi</b> yaranır. <code>int</code> kiçik dəyərdir və birbaşa həmin çərçivədə saxlanılır. Heap-ə heç nə getmir.', stack: yS([yYear]), heap: [], output: [] },
  { line: 2, text: '<code>string</code> isə object-dir: mətn heap-də yaşayır, stack-dəki <code>name</code> yalnız ona <b>reference</b> (ünvan) saxlayır.', stack: yS([yYear, yName]), heap: [yH()[0]], output: [] },
  { line: 3, badge: 'new', text: '<code>new</code> heap-də object yaradır. List özü bir object-dir, elementləri isə ayrıca <b>array</b>-dədir. Hər string də öz object-idir, array yalnız onlara reference saxlayır.', stack: yS([yYear, yName, yLangs]), heap: yH(), output: [] },
  { line: 4, text: 'Interpolation yeni mətn qurur və çap edir. <code>langs.Count</code> 2-dir.', stack: yS([yYear, yName, yLangs]), heap: yH(), output: ['Kodlab 2026 2'] },
  { line: 4, badge: 'Main bitdi', text: '<code>Main</code> bitəndə onun çərçivəsi silinir. Heap-dəki object-lərə artıq heç bir reference qalmır, onlar <b>garbage</b> olur və <b>garbage collector</b> onları təmizləyə bilər.', stack: [], heap: yH(true), output: ['Kodlab 2026 2'] }
]

const quiz = [
  {
    q: 'Roslyn compiler-i nə yaradır?',
    options: ['Prosessorunuz üçün machine code', '.dll daxilində IL (Intermediate Language)', 'JavaScript', 'Yalnız Windows üçün .exe'],
    answer: 1,
    why: 'Roslyn C#-ı IL-ə çevirir. Machine code-u sonra, proqram işləyəndə JIT yaradır.'
  },
  {
    q: 'JIT method-u nə vaxt compile edir?',
    options: ['<code>dotnet build</code> işlədəndə', 'Method ilk dəfə çağırılanda', 'Heç vaxt: IL interpretasiya olunur', 'Yalnız Debug rejimində'],
    answer: 1,
    why: 'Just-In-Time "lazım olandan bir az əvvəl" deməkdir: method-un ilk çağırışı onun compilation-ını işə salır.'
  },
  {
    q: 'Niyə eyni .dll həm Linux, həm də Windows-da işləyə bilir?',
    options: ['Çünki hər ikisi üçün machine code saxlayır', 'Çünki IL prosessordan asılı deyil və hər ƏS-in onu compile edən öz CLR-i var', 'Docker sayəsində', 'İşləyə bilməz'],
    answer: 1,
    why: 'IL heç bir prosessordan və ya əməliyyat sistemindən asılı deyil. Onu yerli runtime native koda çevirir.'
  }
]
</script>

<FlowAnim title="C#-dan prosessora qədər" :stages="stages" />

## Yaddaşda nə baş verir

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Dərinə

### ".NET" əslində nədir?

".NET" sözü bir neçə şeyi əhatə edir:

| Hissə | Nədir |
|---|---|
| **C#** | *Dil*: yazdığınız mətn. (F# və VB.NET də IL-ə compile olunur.) |
| **Roslyn** | *Compiler*: C# → IL. |
| **IL / CIL** | `.dll` fayllarında saxlanılan *intermediate language*. |
| **CLR** | *İcra mühərriki*: IL-i yükləyir, JIT ilə compile edir, yaddaşı idarə edir. |
| **BCL** | *Base Class Library*: `List<T>`, `File`, `HttpClient` kimi hazır kod. |
| **SDK** | *Alətlər*: `dotnet` əmri, compiler, şablonlar. |

### Niyə C++ kimi birbaşa machine code-a compile etmirik?

IL bir neçə böyük üstünlük verir:

- **Daşınan:** bir `.dll` .NET runtime olan istənilən ƏS və prosessorda işləyir.
- **Təhlükəsiz:** runtime kodu yoxlaya və yaddaşı sizin yerinizə idarə edə bilir.
- ***Sizin* kompüter üçün optimallaşdırılmış:** JIT hansı prosessorda işlədiyini dəqiq bilir və onun xüsusi təlimatlarından istifadə edə bilir.

Bunun qiyməti kiçik **başlanğıc xərcidir**, çünki method-lar ilk dəfə JIT ilə compile olunmalıdır. Başlanğıc sürəti həqiqətən vacib olanda .NET əvvəlcədən **Native AOT** ilə də compile edə bilir (proqramın sonrakı hissəsində).

### Özünüz baxın

İstənilən kodun IL-inə baxa bilərsiniz:

- Onlayn: kodu [sharplab.io](https://sharplab.io) saytına yapışdırın və sağda **IL** və ya **JIT Asm** seçin.
- Lokal: `.dll` faylını **ILSpy** və ya **dotPeek** ilə açın.

## Tipik səhvlər

- **"C# interpretasiya olunur."** Xeyr. IL icra olunmazdan əvvəl həmişə machine code-a **compile olunur** (JIT ilə, ya da AOT ilə əvvəlcədən).
- **".dll machine code-dur."** .NET `.dll` faylı prosessor təlimatlarını yox, **IL və metaməlumatı** saxlayır.
- **"Bir dəfə compile olundusa, bir daha olunmur."** Roslyn bir dəfə, build zamanı işləyir. JIT isə tətbiq hər başlayanda işləyir.

<Quiz :questions="quiz" />

**Növbəti:** [Variable-lar, tiplər və null →](/foundations/variables-and-types)
