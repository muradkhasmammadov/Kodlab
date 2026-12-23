# İnterfeyslər və abstrakt siniflər

<div class="tldr">
<b>Bir cümlədə</b> <b>İnterfeys</b> tipin <i>necə</i> etdiyini yox, <i>nə</i> edə bildiyini deyən müqavilədir; <b>abstrakt sinif</b> isə kodu paylaşan, amma özü yaradıla bilməyən yarımçıq baza sinifdir.
</div>

İnterfeyslər dəyişdirilməsi və test edilməsi asan kod yazmaq üçün ən faydalı alətdir. Kodunuz `SmtpEmailSender` yerinə `IEmailSender`-dən asılı olanda, onu istifadə edən koda toxunmadan real göndəricini testlərdə saxta biri ilə, gələn il isə başqa provayderlə əvəz edə bilərsiniz.

## Həyatdan bənzətmə

<div class="analogy">

İnterfeys **divar rozetkasının standartıdır**. Rozetka lampa, noutbuk şarj cihazı və ya çaydan taxmağınıza fərq qoymur. Yalnız ştepselin düzgün formada olmasını tələb edir. "Ştepseli reallaşdıran" istənilən cihaz işləyir və binanın elektrik xətlərinin çaydanlardan xəbəri olmamalıdır.

Abstrakt sinif **bəzi divarları artıq tikilmiş ev dəstidir**. O, sizə bünövrə və santexnika (ortaq kod) verir, amma kimsə içində yaşamazdan əvvəl müəyyən otaqları özünüz tamamlamalısınız.

</div>

## İzlə: müqavilədən asılı olan kod

<script setup>
const code = `interface INotifier
{
    void Send(string message);
}

class EmailNotifier : INotifier
{
    public void Send(string message) => Console.WriteLine($"Email: {message}");
}

class SmsNotifier : INotifier
{
    public void Send(string message) => Console.WriteLine($"SMS: {message}");
}

class OrderService(INotifier notifier)
{
    public void Place() => notifier.Send("Order placed");
}

new OrderService(new EmailNotifier()).Place();
new OrderService(new SmsNotifier()).Place();`

const steps = [
  { line: 1, text: 'İnterfeys yalnız <b>nəyin</b> mövcud olmalı olduğunu sadalayır: <code>Send(string)</code> metodu. Kod da, məlumat da yoxdur.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 6, text: '<code>EmailNotifier</code> public <code>Send</code> yazmaqla müqaviləni yerinə yetirəcəyinə <b>söz verir</b>. Kompilyator sözün tutulduğunu yoxlayır.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 16, text: '<code>OrderService</code> <b>istənilən</b> <code>INotifier</code> istəyir. Onun e-poçt və ya SMS-in mövcudluğundan xəbəri yoxdur. Buna <b>abstraksiyadan asılı olmaq</b> deyilir.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 21, text: 'Ona <code>EmailNotifier</code> veririk.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Place', vars: [{ name: 'notifier', type: 'INotifier', ref: '#1' }] }], heap: [{ id: '#1', type: 'EmailNotifier' }], output: [] },
  { line: 8, badge: 'INotifier → EmailNotifier', text: 'İnterfeys çağırışı, virtual çağırış kimi, real obyektin metoduna yönləndirilir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Place', vars: [{ name: 'notifier', type: 'INotifier', ref: '#1' }] }, { frame: 'EmailNotifier.Send', vars: [{ name: 'message', value: '"Order placed"' }] }], heap: [{ id: '#1', type: 'EmailNotifier' }], output: ['Email: Order placed'] },
  { line: 22, text: 'Eyni <code>OrderService</code>, fərqli bildirişçi. <code>OrderService</code>-də heç nə dəyişmədi.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Place', vars: [{ name: 'notifier', type: 'INotifier', ref: '#2' }] }], heap: [{ id: '#2', type: 'SmsNotifier' }], output: ['Email: Order placed'] },
  { line: 13, text: 'Bu dəfə SMS. Unit testdə isə sadəcə mesajı qeyd edən <b>saxta</b> bildirişçi ötürərdiniz.', stack: [{ frame: 'Main', vars: [] }], heap: [{ id: '#2', type: 'SmsNotifier' }], output: ['Email: Order placed', 'SMS: Order placed'] }
]

const quiz = [
  { q: '<code>new INotifier()</code> yaza bilərsinizmi?', options: ['Bəli', 'Xeyr: interfeysdən nümunə yaratmaq olmur', 'Yalnız standart metodları varsa', 'Yalnız eyni fayl daxilində'], answer: 1, why: 'İnterfeys müqavilədir, əşya deyil. Onu reallaşdıran sinif yaradırsınız.' },
  { q: 'Bir sinif neçə interfeys reallaşdıra bilər?', options: ['Bir', 'İki', 'İstənilən sayda', 'Baza sinfi varsa, heç biri'], answer: 2, why: '<code>class Duck : Animal, IFly, ISwim, IQuack</code> tamam qaydasındadır: bir baza sinif, çoxlu interfeys.' },
  { q: 'Abstrakt sinif nə vaxt interfeysdən daha uyğundur?', options: ['Heç vaxt', 'Əlaqəli tiplərin sahələri, konstruktorları və ya ümumi kodu paylaşması lazım olanda', 'Çoxlu varislik lazım olanda', 'Metodlar public olmalı olanda'], answer: 1, why: 'Abstrakt siniflər vəziyyət və konstruktor saxlaya bilir, ona görə ortaq reallaşdırması olan sıx əlaqəli tiplərə uyğundur.' },
  { q: 'İnterfeyslər kodun test edilməsini niyə asanlaşdırır?', options: ['Daha sürətli işləyirlər', 'Real asılılığın yerinə saxta reallaşdırma ötürə bilərsiniz', 'Kompilyator sizin üçün test yazır', 'İstisnaların qarşısını alırlar'], answer: 1, why: '<code>IEmailSender</code>-dən asılı olan kodu heç nə göndərməyən saxta göndərici ilə test etmək olar.' }
]
</script>

<Stepper title="Sinfə yox, müqaviləyə bağlan" :code="code" :steps="steps" :showHeap="true" />

## Dərinə

### İnterfeyslər

```csharp
public interface IShape
{
    double Area();                 // metodlar
    string Name { get; }           // xassələr
    string Describe() => $"{Name}: {Area():F1}";   // standart reallaşdırma (C# 8)
}

public class Circle(double r) : IShape
{
    public double Area() => Math.PI * r * r;
    public string Name => "Circle";
}
```

- Qaydaya görə interfeys adları **I** ilə başlayır.
- Üzvlər standart olaraq public-dir.
- Sinif **çoxlu** interfeys reallaşdıra bilər. C# çoxlu varisliyin faydalarının çoxunu problemləri olmadan belə əldə edir.
- İnterfeyslər **bacarıqları** təsvir edir: `IDisposable`, `IComparable<T>`, `IEnumerable<T>`.

### Abstrakt siniflər

```csharp
public abstract class Report
{
    public DateTime Created { get; } = DateTime.UtcNow;   // ortaq vəziyyət

    public string Render() => Header() + Body();          // ortaq alqoritm

    protected virtual string Header() => $"Report {Created:d}\n";
    protected abstract string Body();                     // hər hesabat bunu yazmalıdır
}

public class SalesReport : Report
{
    protected override string Body() => "Sales: 120 units";
}
```

Yuxarıdakı şablon, yəni bir addımı alt siniflərə saxlanan sabit alqoritm, **template method** adlanır.

### Hansını seçməli?

| | İnterfeys | Abstrakt sinif |
|---|---|---|
| Sahələr / vəziyyət | yox | var |
| Konstruktorlar | yox | var |
| Reallaşdırma | yalnız standart metodlar | istənilən |
| Bir sinifdə neçə | çoxlu | bir |
| Münasibət | "edə bilir" (`IComparable`) | "bir növüdür" (`Report`) |

Standart olaraq **interfeys** seçin. Bir neçə sıx əlaqəli tip həqiqətən kod və vəziyyət paylaşanda abstrakt sinfə müraciət edin, onun üstünə yenə də interfeys qoya bilərsiniz.

### Açıq (explicit) reallaşdırma

İki interfeysdə eyni adlı üzv olanda və ya üzvü adi API-dən gizlətmək istəyəndə:

```csharp
class Logger : IDisposable
{
    void IDisposable.Dispose() { /* yalnız IDisposable istinadı vasitəsilə çağırıla bilər */ }
}
```

### İnterfeysə proqramlaşdırın

```csharp
IReadOnlyList<string> names = GetNames();   // List<string> yox
```

İşi görən ən kiçik müqavilədən asılı olmaq reallaşdırana sərbəstlik verir və niyyətinizi aydın edir. Bu, **SOLID**-dəki "D"-dir: konkret şeylərdən yox, abstraksiyalardan asılı olun. [Asılılıq inyeksiyası](/platform/dependency-injection) dərsi bunun üzərində qurulur.

## Tipik səhvlər

- **Kök interfeyslər.** 30 metodlu `IRepository` hər reallaşdıranı hamısını yazmağa məcbur edir. Kiçik, fokuslanmış interfeyslərə üstünlük verin (SOLID-dəki "I").
- **Hər şey üçün interfeys.** Heç vaxt saxtası yaradılmayacaq və ya əvəzlənməyəcək, cəmi bir reallaşdırması olan interfeys sadəcə əlavə mərasimdir.
- **Tək metod üçün abstrakt sinif.** Ortaq vəziyyəti və ya kodu yoxdursa, interfeys olmalıdır.
- **Konkret tipi sızdırmaq.** Parametr kimi `SmtpEmailSender` qəbul etmək çağıranları SMTP-yə bağlayır. `IEmailSender` qəbul edin.
- **Dərc olunmuş interfeysi dəyişmək.** Üzv əlavə etmək hər reallaşdıranı sındırır, əgər ona standart reallaşdırma verməsəniz.

<Quiz :questions="quiz" />

**Növbəti:** [Record-lar, struct-lar və enum-lar →](/oop/records-structs-enums)
