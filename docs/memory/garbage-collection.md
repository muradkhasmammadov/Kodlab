# Garbage collection və Dispose

<div class="tldr">
<b>Bir cümlədə</b> <b>Garbage collector (GC)</b> müntəzəm olaraq artıq heç bir variable-ın çata bilmədiyi heap object-lərini tapır və onların yaddaşını sizin yerinizə azad edir, ona görə siz heç vaxt <code>free</code> və ya <code>delete</code> çağırmırsınız.
</div>

## Həyatdan bənzətmə

<div class="analogy">

Bir **restoran** təsəvvür edin. Qonaqlar (kodunuz) masalarda (yaddaş) oturur və boşqablardan (object-lər) istifadə edir. Qonaqlar heç vaxt özlərindən sonra yığışdırmır. Arabir bir **ofisiant** (GC) dolaşıb soruşur: *"Bu boşqabdan hələ kimsə istifadə edir?"* Heç kimin istifadə etmədiyi boşqablar yığışdırılır, boş masalar isə bir-birinə yaxınlaşdırılır ki, böyük qruplar otura bilsin (**sıxlaşdırma**).

Ofisiant **ən yeni masaları ən tez-tez** yoxlayır, çünki təzəcə qəhvə içməyə oturanlar tez gedir. Saatlarla oturan qonaqlar çox güman ki, daha da qalacaq, ona görə ofisiant onların masalarını daha az yoxlayır. **Nəsillərin** (generations) arxasındakı ideya budur.

</div>

## Addım 1: object-i nə "garbage" edir?

<script setup>
const code = `var a = new Person { Name = "Ann" };
var b = new Person { Name = "Bob" };
a = b;
b = null;
a = null;`

const ann = (g) => ({ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }], garbage: g })
const bob = (g) => ({ id: '#2', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }], garbage: g })
const steps = [
  { line: 1, text: '<code>a</code> Ann-a işarə edir. Ann <b>əlçatandır</b>: ona <b>kökdən</b> (lokal variable-dan) çatmaq olur.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#1' }] }], heap: [ann()] },
  { line: 2, text: '<code>b</code> Bob-a işarə edir. Hər iki object əlçatandır.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#1' }, { name: 'b', ref: '#2' }] }], heap: [ann(), bob()] },
  { line: 3, text: 'İndi <code>a</code> da Bob-a işarə edir. <b>Artıq heç kim Ann-a işarə etmir</b>, ona görə Ann garbage-dir. Diqqət edin: o, <b>hələ azad olunmayıb</b>. Növbəti collection-a qədər sadəcə orada durur.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#2' }, { name: 'b', ref: '#2' }] }], heap: [ann(true), bob()] },
  { line: 4, text: '<code>b</code> Bob-u buraxır, amma <code>a</code> hələ də onu saxlayır, ona görə Bob yaşayır.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#2' }, { name: 'b', value: 'null' }] }], heap: [ann(true), bob()] },
  { line: 5, text: 'İndi Bob-a da heç nə çatmır. Hər iki object garbage-dir və GC növbəti işində onları azad edəcək. Yadda saxlayın: <b>GC reference-ləri saymır, onları köklərdən izləyir.</b>', stack: [{ frame: 'Main', vars: [{ name: 'a', value: 'null' }, { name: 'b', value: 'null' }] }], heap: [ann(true), bob(true)] }
]

const quiz = [
  { q: 'Object nə vaxt garbage collection-a uyğun olur?', options: ['Onu <code>null</code> edəndə', 'Heç bir kök ona artıq çata bilməyəndə', 'Onu yaradan method qayıdanda', '60 saniyədən sonra'], answer: 1, why: 'Yalnız köklərdən (lokallar, static-lər, prosessor registrləri…) əlçatanlıq vacibdir.' },
  { q: 'Tamamilə yeni object-lər harada ayrılır?', options: ['Gen 2', 'Gen 1', 'Gen 0 (və ya ≥ 85 KB olarsa, LOH)', 'Stack-də'], answer: 2, why: 'Object-lər Gen 0-da başlayır, Large Object Heap-ə gedən böyük object-lər exception-dır.' },
  { q: 'İki object bir-birinə işarə edir, amma başqa heç nə onlara işarə etmir. Onlar yığılırmı?', options: ['Xeyr, bir-birini yaşadırlar', 'Bəli, çünki köklərdən əlçatmazdırlar', 'Yalnız <code>GC.Collect()</code> çağırsanız', 'Yalnız Gen 2-də'], answer: 1, why: '.NET GC köklərdən izləyir, ona görə əlçatmaz dövrələr yığılır. (Sadə reference sayma burada sızma yaradardı.)' },
  { q: '<code>using var f = File.OpenRead(path);</code> nəyə zəmanət verir?', options: ['Fayl daha sürətli oxunur', '<code>f.Dispose()</code> exception atılsa belə, əhatə dairəsinin sonunda işləyir', 'GC f-i dərhal yığır', 'Fayl heç vaxt lock oluna bilməz'], answer: 1, why: '<code>using</code> Dispose çağırışlı try/finally-yə compile olunur, ona görə fayl dəstəyi müəyyən anda azad olunur.' }
]
</script>

<Stepper :code="code" :steps="steps" />

## Addım 2: nəsillər

<GcAnim />

## Dərinə

### Köklər: GC haradan başlayır

GC **köklərdən** başlayır və hər oxun arxasınca gedir. Çata bilmədiyi hər şey garbage-dir. Köklərə daxildir:

- hər thread-in **stack-indəki** lokal variable-lar və parameter-lər (və prosessor registrləri)
- **static** field-lər
- **GC dəstəkləri** (məsələn, bərkidilmiş object-lər, native koda ötürülən object-lər)
- **finalizasiya növbəsi**

### İşarələ → Süpür → Sıxlaşdır

1. **İşarələ:** köklərdən başla və çata bildiyin hər object-i işarələ.
2. **Süpür:** işarələnməyən hər şey garbage-dir, onun yaddaşı boşdur.
3. **Sıxlaşdır:** sağ qalanları bir-birinə yaxınlaşdır ki, boş yaddaş bir böyük blok olsun. Yeni allocation-lar sonra sadəcə "göstəricini irəli çəkir", bu da stack qədər sürətlidir.

Collection-ın bəzi hissələrində thread-ləriniz **dayandırılır** ("stop-the-world" fasiləsi). Gen 0 collection-ları adətən bir millisaniyədən az çəkir.

### Workstation və Server GC

| | Workstation GC | Server GC |
|---|---|---|
| Kim istifadə edir | masaüstü tətbiqlər (standart) | ASP.NET Core (standart) |
| Heap-lər | bir | **hər prosessor nüvəsi üçün** bir |
| Məqsəd | kiçik fasilələr, az yaddaş | maksimum ötürmə qabiliyyəti |

### `GC.Collect()` çağırmalıyammı?

**Demək olar ki, heç vaxt.** GC özünü tənzimləyir və nə vaxt işləməli olduğunu sizdən daha yaxşı bilir. Collection-ı məcburi etmək adətən qısaömürlü object-ləri köhnə nəsillərə *keçirir* və vəziyyəti pisləşdirir.

## Azad etmə: GC-nin təmizləyə bilmədiyini təmizləmək

### İdarə olunmayan resurslar ≠ yaddaş

GC yalnız **yaddaşı** azad edir və yalnız özü qərar verəndə. Fayl dəstəyi, soket, verilənlər bazası bağlantısı və ya əməliyyat sisteminin saxladığı lock yaddaş yox, **resursdur**. Onun sahibi olan object-i GC-nin azad etməsini gözləsəniz, fayl dəqiqələrlə lock olunmuş qala və ya bağlantı hovuzu tükənə bilər. Belə tiplər `IDisposable` reallaşdırır, bu da "işin bitəndə `Dispose()` çağır" deməkdir.

### `using`: zəmanətli Dispose

```csharp
using (var file = File.OpenRead("data.txt"))
{
    // oxu...
}                                   // file.Dispose() burada işləyir, exception atılsa belə

using var conn = new SqlConnection(cs);   // using elanı (C# 8):
await conn.OpenAsync();                   // əhatə edən blokun sonunda dispose olunur
```

Compiler `using`-i `Dispose()` çağıran `try/finally`-yə çevirir. Async təmizlik üçün (məsələn, şəbəkə stream-ini boşaltmaq) `await using` ilə `IAsyncDisposable` istifadə edin:

```csharp
await using var writer = new StreamWriter(stream);
```

### Dispose oluna bilən class yazmaq

Class-ınız dispose oluna bilən bir şeyin **sahibidirsə**, özü də dispose oluna bilən olmalıdır:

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

**Finalizatorlu** (`~ReportWriter()`) uzun "dispose şablonu" yalnız xam ƏS dəstəyini birbaşa saxlayanda lazımdır. Hətta onda da onu `SafeHandle`-a bükmək daha yaxşı seçimdir. Finalizator GC-nin gec, öz thread-ində işə saldığı ehtiyat torudur və object-i əlavə bir collection-dan sağ çıxarır.

### Kim dispose edir?

- **Onu siz `new` ilə yaratmısınız** → siz dispose edirsiniz (adətən `using` ilə).
- **Onu DI container-i yaradıb** → container öz əhatə dairəsi bitəndə onu dispose edir. Injection olunmuş service-ləri özünüz dispose etməyin.
- **`HttpClient`** məşhur exception-dır: onu hər request üçün `new` + `using` əvəzinə `IHttpClientFactory` vasitəsilə yaradın.

## Tipik səhvlər

- `x = null`-un yaddaşı dərhal azad etdiyini düşünmək. O, yalnız bir oxu silir.
- .NET-də də **yaddaş sızmaları olur**: object ona *nəsə* reference etdikcə yaşayır, məsələn, yalnız böyüyən static siyahı və ya abunəsi heç vaxt ləğv olunmayan event handler.
- Qaynar loop-larda çoxlu qısaömürlü garbage yaratmaq. Bu ucuzdur, amma pulsuz deyil.
- Fayllarda, bağlantılarda və stream-lərdə `using`-i unutmaq. GC nə vaxtsa təmizləyəcək, amma o vaxta qədər resurs lock olunmuş qalır.
- Object-i dispose etdikdən sonra istifadə etmək. `ObjectDisposedException` gözləyin.

<Quiz :questions="quiz" />

**Növbəti:** [async/await və Task-lar →](/async/async-await)
