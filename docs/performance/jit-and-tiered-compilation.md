# JIT və tiered compilation

<div class="tldr">
<b>Bir cümlədə</b> .NET kodunuzu <b>IL</b> kimi göndərir, <b>JIT</b> compiler-i isə hər method-u ilk dəfə işləyəndə machine code-a çevirir: əvvəlcə tez (<b>tier 0</b>), method qaynar olduğunu sübut edəndən sonra isə yenidən, tam optimallaşdırma ilə (<b>tier 1</b>).
</div>

C# birbaşa machine code-a compile olunmur. Elə bu əlavə addım sayəsində eyni DLL Windows, Linux və macOS-da, Intel və ARM-da işləyir və .NET kodu **dəqiq prosessor** və işləyən proqramınızın **real davranışı** üçün optimallaşdıra bilir. Bunu başa düşmək warm-up (warm-up) vaxtlarını, benchmark-ların niyə warm-up tələb etdiyini və Native AOT-un nədən imtina etdiyini izah edir.

## Həyatdan bənzətmə

<div class="analogy">

**Beynəlxalq konfransda tərcüməçini** təsəvvür edin. Çıxış (sizin IL-iniz) neytral dildə yazılıb. İfadə ilk dəfə səslənəndə tərcüməçi heç kim gözləməsin deyə **tez, kobud tərcümə** verir. Təkrar-təkrar səslənən ifadələr **cilalanmış, diqqətlə seçilmiş tərcümə** alır və sonra ondan istifadə olunur. Yalnız bir dəfə deyilən ifadələr isə heç vaxt cilalanmır, çünki bu, boşa gedən əmək olardı.

**Native AOT** bütün çıxışı **əvvəlcədən** tərcümə etməkdir: başlanğıcda gecikmə yoxdur, amma auditoriyaya uyğunlaşmaq imkanı da yoxdur.

</div>

## İzlə: method-un həyatı

<script setup>
const stages = [
  { title: 'C# → IL', text: 'Build zamanı Roslyn C#-ı <b>IL</b>-ə (intermediate language) compile edir. Bu, DLL-də saxlanılan prosessordan asılı olmayan bytecode-dur.', sample: 'static int Add(int a, int b) => a + b;\n\n// IL\nldarg.0\nldarg.1\nadd\nret' },
  { title: 'İlk çağırış: tier 0', text: 'İlk çağırış JIT-i işə salan stub-a düşür. JIT method-u başlanğıc tez olsun deyə <b>sürətlə, az optimallaşdırma ilə</b> compile edir. (Method ReadyToRun şəklindədirsə, əvəzinə əvvəlcədən compile olunmuş kod istifadə olunur.)', sample: 'Add → JIT (tier 0) → machine code (~tez hazırlanır)' },
  { title: 'Çağırışları saymaq', text: 'Runtime çağırışları (və loop dövrələrini) sayır. Təxminən <b>30 çağırışdan</b> sonra method qaynar sayılır.', sample: 'Add 30 dəfə çağırıldı → tier 1 növbəsinə' },
  { title: 'Tier 1 (PGO ilə)', text: 'Arxa fon thread-i qaynar method-u işlədiyi müddətdə toplanan profil məlumatından (Dynamic PGO) istifadə edərək <b>tam optimallaşdırma ilə</b> yenidən compile edir: inlining, ümumi halın devirtualizasiyası və qaynar yolların birinci yerləşdirilməsi.', sample: 'Add → JIT (tier 1, optimallaşdırılmış) → çağıranlara inline olunur' },
  { title: 'Yamaq və icra', text: 'Method-un giriş nöqtəsi yeni koda dəyişdirilir. Gələcək çağırışlar optimallaşdırılmış versiyanı işə salır, yenidən başlatma lazım deyil.', sample: 'çağırışlar indi tier 1 koduna keçir' }
]

const quiz = [
  { q: 'Compile olunmuş .NET DLL-in içində nə var?', options: ['Yalnız x64 üçün machine code', 'İcra zamanı machine code-a compile olunan IL və metadata', 'C# source code', 'JavaScript'], answer: 1, why: 'IL platformadan asılı deyil. Prosessora xas kodu JIT (və ya AOT) yaradır.' },
  { q: 'Təzə başladılmış ASP.NET Core tətbiqinə ilk request niyə yavaşdır?', options: ['Şəbəkə qızışır', 'Method-lar ilk dəfə JIT ilə compile olunur', 'Əvvəlcə GC işləyir', 'Log yavaşdır'], answer: 1, why: 'Yoldakı hər method ilk çağırışında JIT ilə compile olunur. ReadyToRun və ya Native AOT bunu azaldır.' },
  { q: 'Dynamic PGO tier 1 kodunu optimallaşdırmaq üçün nədən istifadə edir?', options: ['Şərhlərinizdən', 'Method işləyərkən müşahidə olunan məlumatdan, məsələn, hansı tiplərin və branch-ların daha çox rast gəlindiyindən', 'Source file-in ölçüsündən', 'Heç nədən'], answer: 1, why: 'Profilə əsaslanan optimallaşdırma, məsələn, interface çağırışının adətən düşdüyü yeganə reallaşdırmanı inline edə bilər.' },
  { q: 'Native AOT-un əsas güzəşti nədir?', options: ['Daha yavaş başlanğıc', 'İcra zamanı kod yaradılması yoxdur: reflection-a çox söykənən və dinamik kod işləməyə bilər, tier 1 yenidən optimallaşdırması da yoxdur', 'Həmişə daha çox yaddaş', 'Yalnız Windows-da işləyir'], answer: 1, why: 'AOT sürətli başlanğıc və kiçik, özünə kifayət edən tətbiqlər verir, amma trimming-ə uyğun kod tələb edir və adaptiv JIT optimallaşdırmalarından imtina edir.' }
]
</script>

<FlowAnim title="C#-dan optimallaşdırılmış machine code-a" :stages="stages" />

## Dərinə

### JIT nəyi optimallaşdırır

| Optimallaşdırma | Mənası |
|---|---|
| **Inlining** | kiçik method-un gövdəsini çağırana kopyalamaq: çağırış xərci olmur və əlavə optimallaşdırmalar mümkün olur |
| **Devirtualizasiya** | tip məlum olanda (və ya PGO ilə adətən eyni olanda) interface və ya virtual çağırışı birbaşa çağırışa çevirmək |
| **Bounds-check elimination** | loop `i`-nin həmişə keçərli olduğunu sübut edəndə `array[i]` aralıq yoxlamalarını atmaq |
| **Loop optimallaşdırmaları** | dəyişməyən işi loop-dan çıxarmaq, loop-u açmaq, klonlamaq |
| **Vektorlaşdırma** | çoxlu dəyər üçün eyni anda SIMD təlimatlarından (AVX, NEON) istifadə |
| **Constant folding** | `60 * 60 * 24`-ü compile zamanı hesablamaq |
| **Struct-ın yüksəldilməsi** | struct field-lərini yaddaş əvəzinə prosessor registrlərində saxlamaq |

Sadə kod yazaraq ona kömək edə bilərsiniz: `sealed` class-lar, kiçik method-lar, array-lər və span-lar üzərində `for` loop-ları və `static readonly` dəyərlər (tier 1 onlara sabit kimi yanaşır).

### Pilləlilik və on-stack replacement

Uzun sürən loop-u olan method yalnız **bir dəfə** çağırıla, amma dəqiqələrlə işləyə bilər. **OSR (on-stack replacement)** runtime-a **loop-un ortasında** optimallaşdırılmış koda keçməyə imkan verir ki, method əbədi tier 0-da qalmasın.

### Başlanğıc seçimləri

| Rejim | Necə | Başlanğıc | Pik sürət | Qeyd |
|---|---|---|---|---|
| JIT (standart) | IL icra zamanı compile olunur | normal | ən yaxşı (PGO) | tam çeviklik |
| ReadyToRun | `<PublishReadyToRun>true</PublishReadyToRun>` | daha sürətli | ən yaxşı (qaynar kodu yenidən JIT edir) | fayllar böyükdür |
| Native AOT | `<PublishAot>true</PublishAot>` | ən sürətli | çox yaxşı | icra zamanı kod yaradılmır; reflection məhdudiyyətləri; tək native fayl |

Native AOT CLI alətləri, serverless funksiyalar və sıfırdan miqyaslanan container-lər üçün idealdır. Uyğun olmayan kodu tapmaq üçün trimming və AOT analizatorlarından istifadə edin.

### Özünüz baxın

```bash
# JIT-in metod üçün yaratdığı maşın kodunu çap et
DOTNET_JitDisasm="Add" dotnet run -c Release

# müqayisə üçün pilləliliyi söndür
DOTNET_TieredCompilation=0 dotnet run -c Release
```

sharplab.io kimi saytlar kod parçası üçün IL və assembler kodunu birbaşa brauzerdə göstərir.

### Bu, benchmark-lar üçün nə deməkdir

İlk çağırışlar optimallaşdırılmamış tier 0 kodunu işə saldığı üçün method-u dərhal `Stopwatch` ilə ölçmək **səhv kodu** ölçmək deməkdir. Benchmark alətləri əvvəlcə tier 1 işə düşənə qədər qızışır. Bu, BenchmarkDotNet istifadə etməyin bir çox səbəbindən biridir (növbəti dərs).

## Tipik səhvlər

- **Debug build-lərini ölçmək.** Optimallaşdırmalar söndürülüb, ona görə rəqəmlər heç nə demir. Həmişə `-c Release` istifadə edin.
- **İlk çağırışı ölçmək** və JIT xərci üçün kodu günahlandırmaq.
- Analizator xəbərdarlıqlarını yoxlamadan **ağır reflection ilə Native AOT istifadə etmək** (bəzi serializer-lər, DI skanlaması).
- Profil çıxarmadan **JIT üçün mikro-tənzimləmə**. Aydın kod və düzgün alqoritm demək olar ki, həmişə qalib gəlir.
- **Nəhəng method-lar.** Onların inline olunması və ya tam optimallaşdırılması ehtimalı azdır. Qaynar yolları ayırın.

<Quiz :questions="quiz" />

**Növbəti:** [Benchmark →](/performance/benchmarking)
