# Benchmark

<div class="tldr">
<b>Bir cümlədə</b> Nəyin sürətli olduğunu təxmin etməyin: onu warm-up-ı, JIT-i, statistikanı və memory allocation-larını sizin yerinizə idarə edən <b>BenchmarkDotNet</b> ilə <b>ölçün</b>. Beləcə ehtimalları yox, real rəqəmləri müqayisə edirsiniz.
</div>

Performans intuisiyası çox vaxt səhv olur. "Aşkar şəkildə daha sürətli" versiya JIT və prosessor cache-ləri işə qarışanda daha yavaş ola bilər, bir çox "optimallaşdırma" isə ölçülə bilən heç bir qazanc olmadan kodu oxumağı çətinləşdirir. Yaxşı benchmark fikirləri məlumata çevirir.

## Real bənzətmə

<div class="analogy">

Maşını **açarı çevirdiyiniz andan saniyəölçənlə**, bir dəfə, soyuq mühərriklə ölçüb onun maksimal sürətini elan etmək: bu, bir çağırışın ətrafındakı `Stopwatch`-dur.

Real sınaq trası isə mühərrikin **qızmasına** imkan verir, **çoxlu yarış** keçirir, yanından quş uçduğu yarışı nəzərə almır və **ortanı və yayılmanı** bildirir. BenchmarkDotNet sınaq trasıdır.

</div>

## İzlə: BenchmarkDotNet nə edir

<script setup>
const stages = [
  { title: 'Release-də qur', text: 'Benchmark layihəniz optimallaşdırmalar açıq və debugger qoşulmadan <b>ayrı prosesdə</b> compile olunur və işə salınır.', sample: 'dotnet run -c Release' },
  { title: 'Pilot', text: 'Hər iteration-da method-unuzu neçə dəfə çağırmalı olduğunu hesablayır ki, hər ölçmə, hətta nanosaniyəlik əməliyyatlar üçün də, dəqiq ölçüləcək qədər uzun olsun.', sample: 'Pilot: hər iteration-da 1,048,576 əməliyyat' },
  { title: 'Warm-up', text: 'JIT optimallaşdırılmış tier 1 versiyasını yaradana və cache-lər qızana qədər kodu işə salır. Bu işlər atılır.', sample: 'WorkloadWarmup  1..6' },
  { title: 'Ölç', text: 'Çoxlu ölçülən iteration: kənar qiymətlər aşkarlanır və atılır, benchmark mexanizminin öz xərci isə çıxılır.', sample: 'WorkloadActual  1..15' },
  { title: 'Hesabat', text: 'Orta, xəta, standart sapma, <code>[MemoryDiagnoser]</code> ilə isə hər əməliyyata düşən ayrılmış baytlar və GC sayları.', sample: '| Method  | N    | Mean       | Allocated |\n| Concat  | 1000 | 377,532 ns | 2840456 B |\n| Builder | 1000 |   6,526 ns |   14712 B |' }
]

// Memory animation
const memTitle = '[MemoryDiagnoser] nəyi sayır'
const memCode = `[MemoryDiagnoser]
public class JoinBench
{
    string[] words = { "a", "b", "c" };

    [Benchmark]
    public string Concat()
    {
        string s = ">";
        foreach (var w in words) s += w;
        return s;
    }

    [Benchmark]
    public string Builder()
    {
        var sb = new StringBuilder(">");
        foreach (var w in words) sb.Append(w);
        return sb.ToString();
    }
}`
const yWords = { id: '#1', type: 'string[]', value: '{ "a", "b", "c" }' }
const yLit = { id: '#2', type: 'string', value: '">" (literal)' }
const yStr = (id, v, g) => ({ id, type: 'string', value: v, garbage: g })
const yC = (s, w) => [{ frame: 'Concat', vars: [{ name: 's', type: 'string', ref: s }, ...(w ? [{ name: 'w', value: w }] : [])] }]
const yB = (len, buf, res) => [{ frame: 'Builder', vars: [{ name: 'sb', ref: '#6' }] }]
const ySb = (len, buf) => [{ id: '#6', type: 'StringBuilder', fields: [{ name: 'chunk', ref: '#7' }, { name: 'Length', value: len }] }, { id: '#7', type: 'char[16]', value: buf }]
const memSteps = [
  { line: 9, badge: 'Concat', text: '<code>s</code> literal-a işarə edir. Literal-lar bir dəfə yaranır, onları ölçmə saymır.', stack: yC('#2'), heap: [yWords, yLit] },
  { line: 10, badge: 'w = "a"', text: 'String-lər immutable-dır, ona görə <code>s += w</code> köhnə mətni dəyişmir: <b>yeni</b> string ayırır və bütün simvolları ora kopyalayır.', stack: yC('#3', '"a"'), heap: [yWords, yLit, yStr('#3', '">a"')] },
  { line: 10, badge: 'w = "b"', text: 'Yenə yeni, daha uzun string. Əvvəlki artıq garbage-dir.', stack: yC('#4', '"b"'), heap: [yWords, yLit, yStr('#3', '">a"', true), yStr('#4', '">ab"')] },
  { line: 11, badge: 'w = "c"', text: 'Üç söz, üç yeni string. Söz sayı artdıqca hər addımda kopyalanan mətn də uzanır.', stack: yC('#5'), heap: [yWords, yLit, yStr('#3', '">a"', true), yStr('#4', '">ab"', true), yStr('#5', '">abc"')] },
  { line: 17, badge: 'Builder', text: 'İkinci benchmark ayrıca işləyir. <code>StringBuilder</code> özü bir object-dir və simvolları <b>dəyişə bilən buffer</b>-də (char array) saxlayır.', stack: yB(), heap: [yWords, ...ySb('1', '">"')] },
  { line: 18, text: '<code>Append</code> simvolları elə həmin buffer-ə yazır: yeni object yoxdur. Buffer dolanda o, daha böyük chunk ayırır, hər addımda yox.', stack: yB(), heap: [yWords, ...ySb('4', '">abc"')] },
  { line: 19, text: '<code>ToString()</code> sonda bir string yaradır. Burada hər iki üsul 3 object ayırdı. Fərq söz sayı artanda görünür, və <code>[MemoryDiagnoser]</code> bunu <b>Allocated</b> sütununda göstərir.', stack: yB(), heap: [yWords, ...ySb('4', '">abc"'), yStr('#8', '">abc"')] }
]

const quiz = [
  { q: 'Niyə bir çağırışın ətrafındakı <code>Stopwatch</code> pis benchmark-dır?', options: ['Stopwatch qeyri-dəqiqdir', 'JIT vaxtını daxil edir, optimallaşdırılmamış tier 0 kodunu işlədir və statistika yoxdur', 'Yalnız yaddaşı ölçür', 'Administrator hüquqları tələb edir'], answer: 1, why: 'Bir soyuq işə salma kodunuzun sabit vəziyyətdəki sürətini yox, JIT compilation-ını və səs-küyü ölçür.' },
  { q: '<code>[MemoryDiagnoser]</code> nə əlavə edir?', options: ['Daha sürətli işləmə', 'Hər əməliyyata düşən ayrılmış baytlar və GC collection-larının sayı', 'Memory leak detektoru', 'Debugging simvolları'], answer: 1, why: 'Allocation-lar çox vaxt xam sürətdən daha vacibdir, çünki yük altında GC təzyiqi yaradır.' },
  { q: 'Benchmark dəyər hesablayır və onu heç vaxt istifadə etmir. Nə baş verə bilər?', options: ['Heç nə', 'JIT işi tamamilə ləğv edə bilər və qeyri-mümkün dərəcədə sürətli nəticələr verər', 'Exception atır', 'İki dəfə işləyir'], answer: 1, why: 'Dead-code elimination-ın qarşısını almaq üçün nəticəni benchmark method-undan qaytarın ki, BenchmarkDotNet onu istehlak etsin.' },
  { q: 'A versiyasının Mean-i 100 ns ± 40 ns, B-ninki 110 ns ± 45 ns-dir. Nəticə?', options: ['A aşkar şəkildə sürətlidir', 'Fərq səs-küy daxilindədir; mənalı deyil', 'B sürətlidir', 'Hər ikisi xarabdır'], answer: 1, why: 'Xətaya və standart sapmaya baxın. Üst-üstə düşən aralıqlar qalib elan edə bilməyəcəyiniz deməkdir.' }
]
</script>

<FlowAnim title="BenchmarkDotNet işinin içi" :stages="stages" />

## Yaddaşda nə baş verir

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Dərinə

### İlk benchmark-ınız

```bash
dotnet new console -o Bench
cd Bench
dotnet add package BenchmarkDotNet
```

```csharp
using System.Text;
using BenchmarkDotNet.Attributes;
using BenchmarkDotNet.Running;

BenchmarkRunner.Run<StringBuilding>();

[MemoryDiagnoser]
public class StringBuilding
{
    [Params(10, 1000)]
    public int N;

    [Benchmark(Baseline = true)]
    public string Concat()
    {
        var s = "";
        for (int i = 0; i < N; i++) s += i;
        return s;                            // optimallaşdırılıb atılmasın deyə nəticəni qaytar
    }

    [Benchmark]
    public string Builder()
    {
        var sb = new StringBuilder();
        for (int i = 0; i < N; i++) sb.Append(i);
        return sb.ToString();
    }
}
```

```bash
dotnet run -c Release
```

### Nəticələri oxumaq

Bu, yuxarıdakı benchmark-ın real nəticəsidir (BenchmarkDotNet 0.15, .NET 8, 4 nüvəli Intel Xeon bulud maşını). Sizin rəqəmləriniz fərqli olacaq, amma mənzərə eyni olacaq:

```text
| Method  | N    | Mean          | Error        | StdDev        | Ratio | Gen0    | Allocated |
|-------- |----- |--------------:|-------------:|--------------:|------:|--------:|----------:|
| Concat  | 10   |     149.69 ns |     6.849 ns |     20.196 ns |  1.02 |  0.0024 |     336 B |
| Builder | 10   |      62.87 ns |     1.555 ns |      4.435 ns |  0.43 |  0.0011 |     152 B |
| Concat  | 1000 | 377,532.14 ns | 8,624.948 ns | 25,159.381 ns |  1.00 | 20.5078 | 2840456 B |
| Builder | 1000 |   6,526.15 ns |   449.656 ns |  1,325.821 ns |  0.02 |  0.1068 |   14712 B |
```

- **Mean**: bir əməliyyata düşən orta vaxt.
- **Error / StdDev**: işlər nə qədər fərqlənib. Böyük yayılma səs-küylü nəticə deməkdir.
- **Ratio**: `Baseline` (`Concat`) ilə müqayisə.
- **Gen0**: hər 1000 əməliyyata düşən Gen 0 collection-ları. **Allocated**: hər əməliyyata düşən idarə olunan yaddaş.

Onun danışdığı hekayəyə diqqət edin. N = 10 olanda builder təxminən **2 dəfə sürətlidir**, bu da bir neçə on nanosaniyədir və nadir hallarda vacibdir. N = 1000 olanda `+=` təxminən **58 dəfə uzun çəkir** (378 µs-ə qarşı 6,5 µs) və hər çağırışda **14 KB** əvəzinə **2,8 MB** allocate edir, yəni təxminən 190 dəfə çox garbage. `+=`-in xərci uzunluğun kvadratı ilə artır, string-lər dərsində proqnozlaşdırdığımız kimi.

### Faydalı attribute-lər

| Attribute | Məqsəd |
|---|---|
| `[Params(...)]` | bir neçə giriş ölçüsü ilə işə sal |
| `[GlobalSetup]` | məlumatı ölçmədən kənarda bir dəfə hazırla |
| `[Arguments(...)]` | bir benchmark method-una argument-lər ötür |
| `[SimpleJob(RuntimeMoniker.Net90)]` / `Net10_0` | .NET versiyalarını müqayisə et |
| `[DisassemblyDiagnoser]` | JIT-in machine code-u göstər |

### Mikro və makro

BenchmarkDotNet **mikro** performansı ölçür: təcrid olunmuş bir method. Bütün tətbiq üçün bunlardan istifadə edin:

- vaxtın **harada** sərf olunduğunu tapmaq üçün **profilerlər** (`dotnet-trace`, Visual Studio, Rider, PerfView),
- yük altında saniyədə request və gecikmə üçün **yük testi** (k6, NBomber, Bombardier),
- **istehsal metrikaları** (p50/p95/p99 gecikmə), istifadəçilərin həqiqətən hiss etdiyi rəqəmlər.

Workflow: qaynar nöqtəni tapmaq üçün **profil çıxarın**, alternativləri **benchmark edin**, kodu **dəyişin**, sonra real tətbiqdə **yoxlayın**.

## Tipik səhvlər

- **Debug-da** və ya debugger qoşulu halda işə salmaq. BenchmarkDotNet sizi xəbərdar edir, ona qulaq asın.
- **Benchmark-ın içində hazırlıq.** Ölçülən method-da test məlumatı yaratmaq hazırlığı ölçür. `[GlobalSetup]` istifadə edin.
- **Dead-code elimination.** Nəticəni həmişə qaytarın və ya istehlak edin.
- **Qaynar olmayan kodu optimallaşdırmaq.** Hər request-də bir dəfə işləyən kodda 50 ns qənaət 20 ms-lik verilənlər bazası çağırışının yanında heç nədir.
- **Allocation-lara məhəl qoymamaq.** 5% sürətli, amma 10 dəfə çox yaddaş allocate edən versiya real yük altında daha yavaş ola bilər.

<Quiz :questions="quiz" />

**Növbəti:** [Reflection, attribute-lər və source generator-lar →](/performance/reflection-and-source-generators)
