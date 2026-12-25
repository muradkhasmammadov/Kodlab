# Delegate-lər, event-lər və lambda-lar

<div class="tldr">
<b>Bir cümlədə</b> <b>Delegate</b> <b>method</b> saxlayan variable-dır; <b>lambda</b> (<code>x =&gt; x * 2</code>) həmin method-u yerindəcə yazmağın qısa yoludur; <b>event</b> isə kənardakıların yalnız subscribe ola bildiyi, amma işə sala bilmədiyi delegate-dir.
</div>

Bəzən məlumatı yox, **davranışı** ötürmək istəyirsiniz: "bunları qiymətə görə sırala", "yükləmə bitəndə mənə xəbər ver", "yalnız ... olan elementləri saxla". Delegate-lər funksiyaları saxlaya, ötürə və sonra çağıra biləcəyiniz dəyərlərə çevirir. LINQ, event-lər, callback-lər və ASP.NET Core-un minimal API-ləri hamısı bu bir ideyaya söykənir.

## Real bənzətmə

<div class="analogy">

Delegate restorana **telefon nömrənizi** verməyə bənzəyir. Restoran kim olduğunuzu və nə edəcəyinizi bilmir. Sadəcə "masa hazır olanda zəng ediləcək nömrə" saxlayır və düzgün anda zəng edir.

Event isə **xəbər bülleteninə abunədir**: hər kəs ünvanını əlavə edə və ya silə bilər, amma bülleteni yalnız publisher göndərə bilər.

</div>

## İzlə: davranışı ötürmək

<script setup>
const code = `int[] prices = { 5, 12, 8, 30 };

Func<int, bool> isCheap = p => p < 10;
int limit = 20;
Func<int, bool> underLimit = p => p < limit;

Console.WriteLine(Count(prices, isCheap));
limit = 100;
Console.WriteLine(Count(prices, underLimit));

static int Count(int[] xs, Func<int, bool> test)
{
    int n = 0;
    foreach (var x in xs) if (test(x)) n++;
    return n;
}`

const base = [{ name: 'prices', type: 'int[]', ref: '#1' }]
const heapA = [{ id: '#1', type: 'int[]', value: '{ 5, 12, 8, 30 }' }, { id: '#2', type: 'Func<int,bool>', fields: [{ name: 'code', value: 'p => p < 10' }] }]
const heapB = (lim) => [...heapA, { id: '#3', type: 'Closure', fields: [{ name: 'limit', value: lim }] }, { id: '#4', type: 'Func<int,bool>', fields: [{ name: 'code', value: 'p => p < limit' }, { name: 'target', ref: '#3' }] }]
const steps = [
  { line: 3, text: 'Lambda <b>delegate object-inə</b> çevrilir. <code>isCheap</code> indi "int qəbul edib bool qaytaran method-a" reference saxlayır.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }] }], heap: heapA, output: [] },
  { line: 5, badge: 'closure', text: 'Bu lambda xarici <code>limit</code> variable-ından istifadə edir. Compiler <code>limit</code>-i gizli <b>closure</b> object-inə köçürür ki, lambda onu sonra da istifadə edə bilsin. O, 20 dəyərini yox, <b>variable-ı</b> tutur.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }, { name: 'limit', value: '→ closure' }, { name: 'underLimit', ref: '#4' }] }], heap: heapB('20'), output: [] },
  { line: 14, text: '<code>Count</code> delegate-i <code>test</code> kimi alır və testin əslində nə olduğunu bilmədən hər qiymət üçün onu çağırır. 5 və 8 keçir.', stack: [{ frame: 'Main', vars: [...base] }, { frame: 'Count', vars: [{ name: 'xs', type: 'int[]', ref: '#1' }, { name: 'test', ref: '#2' }, { name: 'n', value: '2' }] }], heap: heapB('20'), output: [] },
  { line: 7, text: '<b>2</b> çap olunur.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }, { name: 'underLimit', ref: '#4' }] }], heap: heapB('20'), output: ['2'] },
  { line: 8, text: '<code>limit</code>-i dəyişmək closure-un field-ini dəyişir və lambda bunu görəcək.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }, { name: 'underLimit', ref: '#4' }] }], heap: heapB('100'), output: ['2'] },
  { line: 9, text: 'İndi hər qiymət 100-dən azdır, ona görə 3 yox, <b>4</b> çap olunur. Tutulan variable-lar canlıdır: bu, güclüdür və bəzən təəccübləndirir.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }, { name: 'underLimit', ref: '#4' }] }], heap: heapB('100'), output: ['2', '4'] }
]

const evStages = [
  { title: 'Elan et', text: 'Publisher <code>event</code> elan edir. Kənardan yalnız <code>+=</code> və <code>-=</code> icazəlidir.', sample: 'class Downloader\n{\n    public event EventHandler<int>? Progress;\n}' },
  { title: 'Subscribe ol', text: 'Subscriber-lər handler-lər əlavə edir. Event delegate-lərin siyahısını saxlayır (<b>multicast</b> delegate).', sample: 'dl.Progress += (s, pct) => bar.Value = pct;\ndl.Progress += (s, pct) => log.Write(pct);' },
  { title: 'İşə sal', text: 'Onu yalnız publisher işə sala bilər. <code>?.Invoke</code> heç kimin subscribe olmadığı halı idarə edir.', sample: 'Progress?.Invoke(this, 50);' },
  { title: 'Hər handler işləyir', text: 'Handler-lər bir-birinin ardınca, sinxron olaraq, publisher-in thread-ində, abunə ardıcıllığı ilə işləyir.', sample: '→ bar.Value = 50\n→ log.Write(50)' },
  { title: 'Unsubscribe et', text: 'Subscriber-in işi bitəndə handler-ləri silin. Publisher hər subscriber-ə reference saxlayır və bu, onu yaşadır.', sample: 'dl.Progress -= handler;' }
]

const quiz = [
  { q: '<code>bool IsValid(string s)</code> method-una hansı delegate tipi uyğundur?', options: ['<code>Action&lt;string&gt;</code>', '<code>Func&lt;string, bool&gt;</code>', '<code>Func&lt;bool, string&gt;</code>', 'Tipsiz <code>Predicate</code>'], answer: 1, why: 'Func əvvəlcə parameter tiplərini, sonda qaytarılan tipi sadalayır. Action void qaytaran method-lar üçündür.' },
  { q: 'Bu nə çap edir? <code>var fs = new List&lt;Func&lt;int&gt;&gt;(); for (int i = 0; i &lt; 3; i++) fs.Add(() =&gt; i); Console.Write(fs[0]());</code>', options: ['0', '2', '3', 'Compile olunmur'], answer: 2, why: '<code>for</code> loop-unda bütün lambdaların paylaşdığı bir <code>i</code> variable-ı var və onlar işləyəndə o, 3-dür. (<code>foreach</code> hər dövrədə yeni variable yaradır, ona görə bu problem orada yoxdur.)' },
  { q: 'Class-dan <b>kənardakı</b> kod onun <code>event</code>-i ilə nə edə bilər?', options: ['İşə salmaq və subscribe olmaq', 'Yalnız subscribe olmaq və unsubscribe etmək', '<code>=</code> ilə bütün handler-ləri əvəz etmək', 'Heç nə'], answer: 1, why: '<code>event</code> keyword kənardakıları <code>+=</code> və <code>-=</code> ilə məhdudlaşdırır. Onu yalnız elan edən class çağıra və ya sıfırlaya bilər.' },
  { q: 'Uzunömürlü publisher-in heç vaxt unsubscribe etməyən qısaömürlü subscriber-i var. Nə baş verir?', options: ['Heç nə', 'Subscriber garbage collector tərəfindən yığıla bilmir: memory leak', 'Exception atılır', 'Handler çağırılmağı dayandırır'], answer: 1, why: 'Event subscriber-ə reference edən delegate saxlayır və publisher yaşadıqca onu əlçatan saxlayır.' }
]
</script>

<Stepper title="Lambdalar, delegate-lər və closure-lar" :code="code" :steps="steps" />

## Event-lər: publish et və subscribe ol

<FlowAnim title="Event-in həyatı" :stages="evStages" />

## Dərinə

### Daxili delegate tipləri

Öz delegate tiplərinizi nadir hallarda elan edirsiniz. Bunlar demək olar ki, hər şeyi əhatə edir:

| Tip | Forma | Nümunə |
|---|---|---|
| `Action` | argument-siz, heç nə qaytarmır | `Action log = () => Console.WriteLine("hi");` |
| `Action<T1, T2>` | argument-li, heç nə qaytarmır | `Action<string> greet = n => Console.WriteLine(n);` |
| `Func<TResult>` | argument-siz, dəyər qaytarır | `Func<DateTime> now = () => DateTime.UtcNow;` |
| `Func<T1, TResult>` | argument-li, dəyər qaytarır | `Func<int, int> square = x => x * x;` |
| `Predicate<T>` | bir argument, bool qaytarır | `Predicate<int> isEven = x => x % 2 == 0;` |

### Lambda sintaksisi

```csharp
x => x * 2                         // bir parameter, expression body
(a, b) => a + b                    // bir neçə parameter
() => Console.WriteLine("hi")      // parameter-siz
(int x, int y) => { var s = x + y; return s; }   // açıq tiplər, blok gövdəsi
static x => x * 2                  // 'static': təsadüfən heç nə tutmağa icazə vermir
```

Method qrupu da işləyir: `names.ForEach(Console.WriteLine);`

### Delegate-lər LINQ-i işlədir

```csharp
var expensive = products
    .Where(p => p.Price > 100)         // Func<Product, bool>
    .OrderBy(p => p.Name)              // Func<Product, string>
    .Select(p => p.Name);              // Func<Product, string>
```

Hər lambda LINQ-in hər element üçün çağırdığı kiçik funksiyadır. Bax: [Collection-lar və LINQ](/linq/deferred-execution).

### Closure-lar, dəqiq desək

Lambda özündən kənardakı lokal variable-dan istifadə edəndə compiler:

1. həmin variable-ı field kimi saxlayan gizli class yaradır,
2. həm method-u, həm də lambdanı həmin field-dən istifadə etməyə yönəldir,
3. həmin object-ə reference-i delegate-də saxlayır.

Elə buna görə tutulan variable-lar **ortaq və canlıdır**, tutmaq isə yaddaş allocate edir. Qaynar yollarda `static` lambdalar heç nə tutulmayacağına zəmanət verir.

### Öz event-inizi yazmaq

```csharp
public class Thermostat
{
    public event EventHandler<double>? TooHot;

    public void Report(double temp)
    {
        if (temp > 30) TooHot?.Invoke(this, temp);
    }
}

var t = new Thermostat();
t.TooHot += (sender, temp) => Console.WriteLine($"Alert: {temp}°C");
t.Report(35);
```

Qayda `EventHandler<TArgs>`-dir: `sender` və event məlumatı.

## Tipik səhvlər

- Uzunömürlü publisher-lərdən **unsubscribe etməyi unutmaq**: klassik .NET memory leak.
- **`for` loop-unda loop variable-ını tutmaq.** Əvvəlcə onu lokal variable-a kopyalayın (`int copy = i;`).
- **Event-i null yoxlaması olmadan işə salmaq.** Heç kim subscribe olmayanda `Progress(this, 5)` exception atır. `Progress?.Invoke(...)` istifadə edin.
- **`Action`-a ötürülən async lambdalar.** `Action` kimi `async () => await ...` `async void` olur: exception-lar prosesi çökdürür. `Func<Task>` istifadə edin.
- **Uzun lambdalar.** Bir-iki sətirdən uzundursa, ona ad verin və adi method edin.

<Quiz :questions="quiz" />

**Növbəti:** [Pattern matching →](/data/pattern-matching)
