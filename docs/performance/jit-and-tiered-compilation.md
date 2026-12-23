# JIT və pilləli kompilyasiya

<div class="tldr">
<b>Bir cümlədə</b> .NET kodunuzu <b>IL</b> kimi göndərir, <b>JIT</b> kompilyatoru isə hər metodu ilk dəfə işləyəndə maşın koduna çevirir: əvvəlcə tez (<b>tier 0</b>), metod qaynar olduğunu sübut edəndən sonra isə yenidən, tam optimallaşdırma ilə (<b>tier 1</b>).
</div>

C# birbaşa maşın koduna kompilyasiya olunmur. Elə bu əlavə addım sayəsində eyni DLL Windows, Linux və macOS-da, Intel və ARM-da işləyir və .NET kodu **dəqiq prosessor** və işləyən proqramınızın **real davranışı** üçün optimallaşdıra bilir. Bunu başa düşmək qızışma (warm-up) vaxtlarını, benchmark-ların niyə qızışma tələb etdiyini və Native AOT-un nədən imtina etdiyini izah edir.

## Həyatdan bənzətmə

<div class="analogy">

**Beynəlxalq konfransda tərcüməçini** təsəvvür edin. Çıxış (sizin IL-iniz) neytral dildə yazılıb. İfadə ilk dəfə səslənəndə tərcüməçi heç kim gözləməsin deyə **tez, kobud tərcümə** verir. Təkrar-təkrar səslənən ifadələr **cilalanmış, diqqətlə seçilmiş tərcümə** alır və sonra ondan istifadə olunur. Yalnız bir dəfə deyilən ifadələr isə heç vaxt cilalanmır, çünki bu, boşa gedən əmək olardı.

**Native AOT** bütün çıxışı **əvvəlcədən** tərcümə etməkdir: başlanğıcda gecikmə yoxdur, amma auditoriyaya uyğunlaşmaq imkanı da yoxdur.

</div>

## İzlə: metodun həyatı

<script setup>
const stages = [
  { title: 'C# → IL', text: 'Qurulma zamanı Roslyn C#-ı <b>IL</b>-ə (aralıq dil) kompilyasiya edir. Bu, DLL-də saxlanılan prosessordan asılı olmayan bayt-koddur.', sample: 'static int Add(int a, int b) => a + b;\n\n// IL\nldarg.0\nldarg.1\nadd\nret' },
  { title: 'İlk çağırış: tier 0', text: 'İlk çağırış JIT-i işə salan stub-a düşür. JIT metodu başlanğıc tez olsun deyə <b>sürətlə, az optimallaşdırma ilə</b> kompilyasiya edir. (Metod ReadyToRun şəklindədirsə, əvəzinə əvvəlcədən kompilyasiya olunmuş kod istifadə olunur.)', sample: 'Add → JIT (tier 0) → maşın kodu (~tez hazırlanır)' },
  { title: 'Çağırışları saymaq', text: 'Runtime çağırışları (və döngü dövrələrini) sayır. Təxminən <b>30 çağırışdan</b> sonra metod qaynar sayılır.', sample: 'Add 30 dəfə çağırıldı → tier 1 növbəsinə' },
  { title: 'Tier 1 (PGO ilə)', text: 'Arxa fon axını qaynar metodu işlədiyi müddətdə toplanan profil məlumatından (Dynamic PGO) istifadə edərək <b>tam optimallaşdırma ilə</b> yenidən kompilyasiya edir: inlining, ümumi halın devirtualizasiyası və qaynar yolların birinci yerləşdirilməsi.', sample: 'Add → JIT (tier 1, optimallaşdırılmış) → çağıranlara inline olunur' },
  { title: 'Yamaq və icra', text: 'Metodun giriş nöqtəsi yeni koda dəyişdirilir. Gələcək çağırışlar optimallaşdırılmış versiyanı işə salır, yenidən başlatma lazım deyil.', sample: 'çağırışlar indi tier 1 koduna keçir' }
]

const quiz = [
  { q: 'Kompilyasiya olunmuş .NET DLL-in içində nə var?', options: ['Yalnız x64 üçün maşın kodu', 'İcra zamanı maşın koduna kompilyasiya olunan IL və metaməlumat', 'C# mənbə kodu', 'JavaScript'], answer: 1, why: 'IL platformadan asılı deyil. Prosessora xas kodu JIT (və ya AOT) yaradır.' },
  { q: 'Təzə başladılmış ASP.NET Core tətbiqinə ilk sorğu niyə yavaşdır?', options: ['Şəbəkə qızışır', 'Metodlar ilk dəfə JIT ilə kompilyasiya olunur', 'Əvvəlcə GC işləyir', 'Loq yavaşdır'], answer: 1, why: 'Yoldakı hər metod ilk çağırışında JIT ilə kompilyasiya olunur. ReadyToRun və ya Native AOT bunu azaldır.' },
  { q: 'Dynamic PGO tier 1 kodunu optimallaşdırmaq üçün nədən istifadə edir?', options: ['Şərhlərinizdən', 'Metod işləyərkən müşahidə olunan məlumatdan, məsələn, hansı tiplərin və budaqların daha çox rast gəlindiyindən', 'Mənbə faylının ölçüsündən', 'Heç nədən'], answer: 1, why: 'Profilə əsaslanan optimallaşdırma, məsələn, interfeys çağırışının adətən düşdüyü yeganə reallaşdırmanı inline edə bilər.' },
  { q: 'Native AOT-un əsas güzəşti nədir?', options: ['Daha yavaş başlanğıc', 'İcra zamanı kod yaradılması yoxdur: refleksiyaya çox söykənən və dinamik kod işləməyə bilər, tier 1 yenidən optimallaşdırması da yoxdur', 'Həmişə daha çox yaddaş', 'Yalnız Windows-da işləyir'], answer: 1, why: 'AOT sürətli başlanğıc və kiçik, özünə kifayət edən tətbiqlər verir, amma trimming-ə uyğun kod tələb edir və adaptiv JIT optimallaşdırmalarından imtina edir.' }
]
</script>

<FlowAnim title="C#-dan optimallaşdırılmış maşın koduna" :stages="stages" />

## Dərinə

### JIT nəyi optimallaşdırır

| Optimallaşdırma | Mənası |
|---|---|
| **Inlining** | kiçik metodun gövdəsini çağırana kopyalamaq: çağırış xərci olmur və əlavə optimallaşdırmalar mümkün olur |
| **Devirtualizasiya** | tip məlum olanda (və ya PGO ilə adətən eyni olanda) interfeys və ya virtual çağırışı birbaşa çağırışa çevirmək |
| **Sərhəd yoxlamasının aradan qaldırılması** | döngü `i`-nin həmişə keçərli olduğunu sübut edəndə `array[i]` aralıq yoxlamalarını atmaq |
| **Döngü optimallaşdırmaları** | dəyişməyən işi döngüdən çıxarmaq, döngünü açmaq, klonlamaq |
| **Vektorlaşdırma** | çoxlu dəyər üçün eyni anda SIMD təlimatlarından (AVX, NEON) istifadə |
| **Sabitlərin qatlanması** | `60 * 60 * 24`-ü kompilyasiya zamanı hesablamaq |
| **Struct-ın yüksəldilməsi** | struct sahələrini yaddaş əvəzinə prosessor registrlərində saxlamaq |

Sadə kod yazaraq ona kömək edə bilərsiniz: `sealed` siniflər, kiçik metodlar, massivlər və span-lar üzərində `for` döngüləri və `static readonly` dəyərlər (tier 1 onlara sabit kimi yanaşır).

### Pilləlilik və stekdə əvəzləmə

Uzun sürən döngüsü olan metod yalnız **bir dəfə** çağırıla, amma dəqiqələrlə işləyə bilər. **OSR (on-stack replacement)** runtime-a **döngünün ortasında** optimallaşdırılmış koda keçməyə imkan verir ki, metod əbədi tier 0-da qalmasın.

### Başlanğıc seçimləri

| Rejim | Necə | Başlanğıc | Pik sürət | Qeyd |
|---|---|---|---|---|
| JIT (standart) | IL icra zamanı kompilyasiya olunur | normal | ən yaxşı (PGO) | tam çeviklik |
| ReadyToRun | `<PublishReadyToRun>true</PublishReadyToRun>` | daha sürətli | ən yaxşı (qaynar kodu yenidən JIT edir) | fayllar böyükdür |
| Native AOT | `<PublishAot>true</PublishAot>` | ən sürətli | çox yaxşı | icra zamanı kod yaradılmır; refleksiya məhdudiyyətləri; tək native fayl |

Native AOT CLI alətləri, serverless funksiyalar və sıfırdan miqyaslanan konteynerlər üçün idealdır. Uyğun olmayan kodu tapmaq üçün trimming və AOT analizatorlarından istifadə edin.

### Özünüz baxın

```bash
# JIT-in metod üçün yaratdığı maşın kodunu çap et
DOTNET_JitDisasm="Add" dotnet run -c Release

# müqayisə üçün pilləliliyi söndür
DOTNET_TieredCompilation=0 dotnet run -c Release
```

sharplab.io kimi saytlar kod parçası üçün IL və assembler kodunu birbaşa brauzerdə göstərir.

### Bu, benchmark-lar üçün nə deməkdir

İlk çağırışlar optimallaşdırılmamış tier 0 kodunu işə saldığı üçün metodu dərhal `Stopwatch` ilə ölçmək **səhv kodu** ölçmək deməkdir. Benchmark alətləri əvvəlcə tier 1 işə düşənə qədər qızışır. Bu, BenchmarkDotNet istifadə etməyin bir çox səbəbindən biridir (növbəti dərs).

## Tipik səhvlər

- **Debug qurulmalarını ölçmək.** Optimallaşdırmalar söndürülüb, ona görə rəqəmlər heç nə demir. Həmişə `-c Release` istifadə edin.
- **İlk çağırışı ölçmək** və JIT xərci üçün kodu günahlandırmaq.
- Analizator xəbərdarlıqlarını yoxlamadan **ağır refleksiya ilə Native AOT istifadə etmək** (bəzi serializatorlar, DI skanlaması).
- Profil çıxarmadan **JIT üçün mikro-tənzimləmə**. Aydın kod və düzgün alqoritm demək olar ki, həmişə qalib gəlir.
- **Nəhəng metodlar.** Onların inline olunması və ya tam optimallaşdırılması ehtimalı azdır. Qaynar yolları ayırın.

<Quiz :questions="quiz" />

**Növbəti:** [Benchmark →](/performance/benchmarking)
