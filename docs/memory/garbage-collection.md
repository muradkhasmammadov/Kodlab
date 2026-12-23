# Zibil yığımı və azad etmə

<div class="tldr">
<b>Bir cümlədə</b> <b>Zibil yığıcı (GC)</b> müntəzəm olaraq artıq heç bir dəyişənin çata bilmədiyi heap obyektlərini tapır və onların yaddaşını sizin yerinizə azad edir, ona görə siz heç vaxt <code>free</code> və ya <code>delete</code> çağırmırsınız.
</div>

## Həyatdan bənzətmə

<div class="analogy">

Bir **restoran** təsəvvür edin. Qonaqlar (kodunuz) masalarda (yaddaş) oturur və boşqablardan (obyektlər) istifadə edir. Qonaqlar heç vaxt özlərindən sonra yığışdırmır. Arabir bir **ofisiant** (GC) dolaşıb soruşur: *"Bu boşqabdan hələ kimsə istifadə edir?"* Heç kimin istifadə etmədiyi boşqablar yığışdırılır, boş masalar isə bir-birinə yaxınlaşdırılır ki, böyük qruplar otura bilsin (**sıxlaşdırma**).

Ofisiant **ən yeni masaları ən tez-tez** yoxlayır, çünki təzəcə qəhvə içməyə oturanlar tez gedir. Saatlarla oturan qonaqlar çox güman ki, daha da qalacaq, ona görə ofisiant onların masalarını daha az yoxlayır. **Nəsillərin** (generations) arxasındakı ideya budur.

</div>

## Addım 1: obyekti nə "zibil" edir?

<script setup>
const code = `var a = new Person { Name = "Ann" };
var b = new Person { Name = "Bob" };
a = b;
b = null;
a = null;`

const ann = (g) => ({ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }], garbage: g })
const bob = (g) => ({ id: '#2', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }], garbage: g })
const steps = [
  { line: 1, text: '<code>a</code> Ann-a işarə edir. Ann <b>əlçatandır</b>: ona <b>kökdən</b> (lokal dəyişəndən) çatmaq olur.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#1' }] }], heap: [ann()] },
  { line: 2, text: '<code>b</code> Bob-a işarə edir. Hər iki obyekt əlçatandır.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#1' }, { name: 'b', ref: '#2' }] }], heap: [ann(), bob()] },
  { line: 3, text: 'İndi <code>a</code> da Bob-a işarə edir. <b>Artıq heç kim Ann-a işarə etmir</b>, ona görə Ann zibildir. Diqqət edin: o, <b>hələ azad olunmayıb</b>. Növbəti yığıma qədər sadəcə orada durur.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#2' }, { name: 'b', ref: '#2' }] }], heap: [ann(true), bob()] },
  { line: 4, text: '<code>b</code> Bob-u buraxır, amma <code>a</code> hələ də onu saxlayır, ona görə Bob yaşayır.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#2' }, { name: 'b', value: 'null' }] }], heap: [ann(true), bob()] },
  { line: 5, text: 'İndi Bob-a da heç nə çatmır. Hər iki obyekt zibildir və GC növbəti işində onları azad edəcək. Yadda saxlayın: <b>GC istinadları saymır, onları köklərdən izləyir.</b>', stack: [{ frame: 'Main', vars: [{ name: 'a', value: 'null' }, { name: 'b', value: 'null' }] }], heap: [ann(true), bob(true)] }
]

const quiz = [
  { q: 'Obyekt nə vaxt zibil yığımına uyğun olur?', options: ['Onu <code>null</code> edəndə', 'Heç bir kök ona artıq çata bilməyəndə', 'Onu yaradan metod qayıdanda', '60 saniyədən sonra'], answer: 1, why: 'Yalnız köklərdən (lokallar, statiklər, prosessor registrləri…) əlçatanlıq vacibdir.' },
  { q: 'Tamamilə yeni obyektlər harada ayrılır?', options: ['Gen 2', 'Gen 1', 'Gen 0 (və ya ≥ 85 KB olarsa, LOH)', 'Stekdə'], answer: 2, why: 'Obyektlər Gen 0-da başlayır, Large Object Heap-ə gedən böyük obyektlər istisnadır.' },
  { q: 'İki obyekt bir-birinə işarə edir, amma başqa heç nə onlara işarə etmir. Onlar yığılırmı?', options: ['Xeyr, bir-birini yaşadırlar', 'Bəli, çünki köklərdən əlçatmazdırlar', 'Yalnız <code>GC.Collect()</code> çağırsanız', 'Yalnız Gen 2-də'], answer: 1, why: '.NET GC köklərdən izləyir, ona görə əlçatmaz dövrələr yığılır. (Sadə istinad sayma burada sızma yaradardı.)' },
  { q: '<code>using var f = File.OpenRead(path);</code> nəyə zəmanət verir?', options: ['Fayl daha sürətli oxunur', '<code>f.Dispose()</code> istisna atılsa belə, əhatə dairəsinin sonunda işləyir', 'GC f-i dərhal yığır', 'Fayl heç vaxt kilidlənə bilməz'], answer: 1, why: '<code>using</code> Dispose çağırışlı try/finally-yə kompilyasiya olunur, ona görə fayl dəstəyi müəyyən anda azad olunur.' }
]
</script>

<Stepper :code="code" :steps="steps" />

## Addım 2: nəsillər

<GcAnim />

## Dərinə

### Köklər: GC haradan başlayır

GC **köklərdən** başlayır və hər oxun arxasınca gedir. Çata bilmədiyi hər şey zibildir. Köklərə daxildir:

- hər axının **stekindəki** lokal dəyişənlər və parametrlər (və prosessor registrləri)
- **statik** sahələr
- **GC dəstəkləri** (məsələn, bərkidilmiş obyektlər, native koda ötürülən obyektlər)
- **finalizasiya növbəsi**

### İşarələ → Süpür → Sıxlaşdır

1. **İşarələ:** köklərdən başla və çata bildiyin hər obyekti işarələ.
2. **Süpür:** işarələnməyən hər şey zibildir, onun yaddaşı boşdur.
3. **Sıxlaşdır:** sağ qalanları bir-birinə yaxınlaşdır ki, boş yaddaş bir böyük blok olsun. Yeni ayırmalar sonra sadəcə "göstəricini irəli çəkir", bu da stek qədər sürətlidir.

Yığımın bəzi hissələrində axınlarınız **dayandırılır** ("stop-the-world" fasiləsi). Gen 0 yığımları adətən bir millisaniyədən az çəkir.

### Workstation və Server GC

| | Workstation GC | Server GC |
|---|---|---|
| Kim istifadə edir | masaüstü tətbiqlər (standart) | ASP.NET Core (standart) |
| Heap-lər | bir | **hər prosessor nüvəsi üçün** bir |
| Məqsəd | kiçik fasilələr, az yaddaş | maksimum ötürmə qabiliyyəti |

### `GC.Collect()` çağırmalıyammı?

**Demək olar ki, heç vaxt.** GC özünü tənzimləyir və nə vaxt işləməli olduğunu sizdən daha yaxşı bilir. Yığımı məcburi etmək adətən qısaömürlü obyektləri köhnə nəsillərə *keçirir* və vəziyyəti pisləşdirir.

## Azad etmə: GC-nin təmizləyə bilmədiyini təmizləmək

### İdarə olunmayan resurslar ≠ yaddaş

GC yalnız **yaddaşı** azad edir və yalnız özü qərar verəndə. Fayl dəstəyi, soket, verilənlər bazası bağlantısı və ya əməliyyat sisteminin saxladığı kilid yaddaş yox, **resursdur**. Onun sahibi olan obyekti GC-nin azad etməsini gözləsəniz, fayl dəqiqələrlə kilidli qala və ya bağlantı hovuzu tükənə bilər. Belə tiplər `IDisposable` reallaşdırır, bu da "işin bitəndə `Dispose()` çağır" deməkdir.

### `using`: zəmanətli Dispose

```csharp
using (var file = File.OpenRead("data.txt"))
{
    // oxu...
}                                   // file.Dispose() burada işləyir, istisna atılsa belə

using var conn = new SqlConnection(cs);   // using elanı (C# 8):
await conn.OpenAsync();                   // əhatə edən blokun sonunda dispose olunur
```

Kompilyator `using`-i `Dispose()` çağıran `try/finally`-yə çevirir. Async təmizlik üçün (məsələn, şəbəkə axınını boşaltmaq) `await using` ilə `IAsyncDisposable` istifadə edin:

```csharp
await using var writer = new StreamWriter(stream);
```

### Dispose oluna bilən sinif yazmaq

Sinifiniz dispose oluna bilən bir şeyin **sahibidirsə**, özü də dispose oluna bilən olmalıdır:

```csharp
public sealed class ReportWriter : IDisposable
{
    private readonly StreamWriter _out = new("report.txt");
    private bool _disposed;

    public void Write(string line)
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        _out.WriteLine(line);
    }

    public void Dispose()
    {
        if (_disposed) return;      // Dispose-u iki dəfə çağırmaq təhlükəsiz olmalıdır
        _out.Dispose();
        _disposed = true;
    }
}
```

**Finalizatorlu** (`~ReportWriter()`) uzun "dispose şablonu" yalnız xam ƏS dəstəyini birbaşa saxlayanda lazımdır. Hətta onda da onu `SafeHandle`-a bükmək daha yaxşı seçimdir. Finalizator GC-nin gec, öz axınında işə saldığı ehtiyat torudur və obyekti əlavə bir yığımdan sağ çıxarır.

### Kim dispose edir?

- **Onu siz `new` ilə yaratmısınız** → siz dispose edirsiniz (adətən `using` ilə).
- **Onu DI konteyneri yaradıb** → konteyner öz əhatə dairəsi bitəndə onu dispose edir. İnyeksiya olunmuş servisləri özünüz dispose etməyin.
- **`HttpClient`** məşhur istisnadır: onu hər sorğu üçün `new` + `using` əvəzinə `IHttpClientFactory` vasitəsilə yaradın.

## Tipik səhvlər

- `x = null`-un yaddaşı dərhal azad etdiyini düşünmək. O, yalnız bir oxu silir.
- .NET-də də **yaddaş sızmaları olur**: obyekt ona *nəsə* istinad etdikcə yaşayır, məsələn, yalnız böyüyən statik siyahı və ya abunəsi heç vaxt ləğv olunmayan hadisə idarəedicisi.
- Qaynar döngülərdə çoxlu qısaömürlü zibil yaratmaq. Bu ucuzdur, amma pulsuz deyil.
- Fayllarda, bağlantılarda və axınlarda `using`-i unutmaq. GC nə vaxtsa təmizləyəcək, amma o vaxta qədər resurs kilidli qalır.
- Obyekti dispose etdikdən sonra istifadə etmək. `ObjectDisposedException` gözləyin.

<Quiz :questions="quiz" />

**Növbəti:** [async/await və Task-lar →](/async/async-await)
