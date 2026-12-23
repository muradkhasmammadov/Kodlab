# Iterator-lar və yield

<div class="tldr">
<b>Bir cümlədə</b> <code>yield return</code> istifadə edən method ardıcıllığı <b>hər dəfə bir element, tələb olunduqca</b> istehsal edir: hər elementdən sonra dayanır və çağıran növbətisini istəyəndə eyni yerdən davam edir.
</div>

`foreach` `IEnumerable<T>` reallaşdıran istənilən şeylə işləyir. `yield return` ilə öz ardıcıllıqlarınızı bir neçə sətirdə yaza bilərsiniz: sonsuz ID stream-i, 10 GB faylın sətirləri (onu yükləmədən) və ya alqoritmin addımları. LINQ operatorları da məhz belə qurulub.

## Həyatdan bənzətmə

<div class="analogy">

`List` qaytaran adi method **açılmazdan əvvəl bütün günün çörəyini bişirən çörəkxanadır**: hər şeyi gözləyirsiniz və hamısı rəfdə yer tutur.

İterator isə **müştəri istəyəndə hər çörəyi ayrıca bişirən çörəkçidir**. Birinci müştəri çörəyi demək olar ki, dərhal alır, rəflər boş qalır və dükan tez bağlansa, heç bir çörək israf olmur. Müştərilər arasında çörəkçi sadəcə **sobanın yanında gözləyir** və harada qaldığını dəqiq xatırlayır.

</div>

## İzlə: dayanmaq və davam etmək

<script setup>
const code = `IEnumerable<int> Countdown(int from)
{
    Console.WriteLine("start");
    for (int i = from; i > 0; i--)
        yield return i;
    Console.WriteLine("liftoff");
}

var seq = Countdown(2);
Console.WriteLine("got sequence");
foreach (var n in seq)
    Console.WriteLine(n);`

const it = (state, i) => ({ id: '#1', type: 'Countdown iterator', fields: [{ name: 'state', value: state }, { name: 'from', value: '2' }, { name: 'i', value: i }] })
const M = (n) => [{ frame: 'Main', vars: [{ name: 'seq', ref: '#1' }, ...(n ? [{ name: 'n', value: n }] : [])] }]
const steps = [
  { line: 9, badge: 'heç nə işləmir', text: '<code>Countdown(2)</code> çağırışı onun gövdəsindən <b>heç nəyi</b> işə salmır. Compiler method-u gizli class-a çevirib və biz yalnız <b>iterator object-i</b> alırıq. Diqqət edin: "start" çap olunmur.', stack: M(), heap: [it('başlamayıb', '?')], output: [] },
  { line: 10, text: 'Sübut: bizim öz sətrimiz birinci çap olunur.', stack: M(), heap: [it('başlamayıb', '?')], output: ['got sequence'] },
  { line: 5, badge: 'MoveNext() #1', text: '<code>foreach</code> birinci elementi istəyir (<code>MoveNext()</code> çağırır). <b>İndi</b> gövdə başlayır: "start" çap edir, loop-a girir və <code>yield return 2</code>-yə çatır. Sonra harada qaldığını yadda saxlayıb <b>dayanır</b>.', stack: [...M(), { frame: 'MoveNext', vars: [{ name: 'this', ref: '#1' }] }], heap: [it('yield-də dayanıb', '2')], output: ['got sequence', 'start'] },
  { line: 12, text: 'Çağıran 2 alır və çap edir. İterator heap-də donmuş halda durur, lokal <code>i</code> variable-ı field kimi saxlanılıb.', stack: M('2'), heap: [it('yield-də dayanıb', '2')], output: ['got sequence', 'start', '2'] },
  { line: 5, badge: 'MoveNext() #2', text: 'Növbəti element: icra yield-dən <b>dərhal sonra davam edir</b>, <code>i--</code> işləyir, 1 &gt; 0 yoxlanılır və 1 verilir.', stack: [...M('2'), { frame: 'MoveNext', vars: [{ name: 'this', ref: '#1' }] }], heap: [it('yield-də dayanıb', '1')], output: ['got sequence', 'start', '2'] },
  { line: 12, text: '1 çap olunur.', stack: M('1'), heap: [it('yield-də dayanıb', '1')], output: ['got sequence', 'start', '2', '1'] },
  { line: 6, badge: 'MoveNext() #3 → false', text: 'Yenidən davam: <code>i</code> 0 olur, loop bitir, "liftoff" çap olunur və method sonuna çatır. <code>MoveNext()</code> <b>false</b> qaytarır, ona görə <code>foreach</code> dayanır.', stack: M(), heap: [it('bitib', '0')], output: ['got sequence', 'start', '2', '1', 'liftoff'] }
]

const quiz = [
  { q: 'İterator method-unun içindəki kod nə vaxt işləməyə başlayır?', options: ['Method-u çağıranda', 'Birinci element istənəndə (ilk MoveNext)', 'Proqram başlayanda', 'Ardıcıllıq dispose olunanda'], answer: 1, why: 'İteratorlar tənbəldir. Method-u çağırmaq yalnız iterator object-ini yaradır.' },
  { q: '<code>yield break;</code> nə edir?', options: ['null qaytarır', 'Ardıcıllığı bitirir', 'Bir elementi buraxır', 'Exception atır'], answer: 1, why: 'İteratoru bitirir, ona görə növbəti MoveNext false qaytarır.' },
  { q: 'İteratora əsaslanan eyni <code>IEnumerable</code>-i <code>foreach</code> ilə iki dəfə gəzirsiniz. Nə baş verir?', options: ['İkinci loop boşdur', 'Bütün method yenidən əvvəldən işləyir', 'Nəticələr cache olunur', 'Exception atır'], answer: 1, why: 'Hər foreach təzə enumerator alır, ona görə yan təsirlər və bahalı iş yenidən baş verir. Nəticələri təkrar istifadə etmək lazımdırsa, <code>.ToList()</code> istifadə edin.' },
  { q: 'İterator method-u argument-ini ən başda <code>throw</code> ilə yoxlayır. Exception nə vaxt atılır?', options: ['Çağırılan kimi dərhal', 'Yalnız kimsə gəzintiyə başlayanda', 'Heç vaxt', 'Compile zamanı'], answer: 1, why: 'Hətta yoxlama da təxirə salınır. Onu yoxlayan adi method və yield edən private iteratora bölün.' }
]
</script>

<Stepper title="yield return method-u dayandırır" :code="code" :steps="steps" />

## Dərinə

### `IEnumerable<T>` və `IEnumerator<T>`

`foreach` sadəcə bunun qısa yoludur:

```csharp
using var e = seq.GetEnumerator();
while (e.MoveNext())
{
    var n = e.Current;
    // loop-un gövdəsi
}
```

`IEnumerable<T>` "məndən enumerator istəyə bilərsən" deməkdir. `IEnumerator<T>` isə `MoveNext()` və `Current` ilə kursordur. `yield return` compiler-i hər ikisini sizin üçün kiçik **state machine** kimi yazmağa məcbur edir.

### Sonsuz və nəhəng ardıcıllıqlar

Elementlər tələb olunduqca istehsal olunduğu üçün ardıcıllıq sonsuz ola bilər:

```csharp
IEnumerable<long> Fibonacci()
{
    long a = 0, b = 1;
    while (true)
    {
        yield return a;
        (a, b) = (b, a + b);
    }
}

var firstTen = Fibonacci().Take(10).ToList();
```

Və ya yaddaşdan böyük:

```csharp
IEnumerable<string> ErrorLines(string path)
{
    foreach (var line in File.ReadLines(path))   // bu da tənbəldir
        if (line.Contains("ERROR"))
            yield return line;
}
```

Fayl nə qədər böyük olsa da, yaddaşda eyni anda yalnız bir sətir olur.

### Öz LINQ operatorunuzu qurmaq

```csharp
public static IEnumerable<T> EveryOther<T>(this IEnumerable<T> source)
{
    bool take = true;
    foreach (var item in source)
    {
        if (take) yield return item;
        take = !take;
    }
}
```

`Where` və `Select` mahiyyətcə belə reallaşdırılıb. Bunun deferred execution üçün nə demək olduğunu [Collection-lar və LINQ](/linq/deferred-execution) dərsində görün.

### `finally` və təmizlik

İstehlakçı tez dayanarsa (`break` və ya `.First()`), `foreach` enumeratoru dispose edir və iteratorun içindəki istənilən `finally` bloku və ya `using` ifadəsi **yenə də işləyir**. `File.ReadLines` yalnız birinci sətri oxusanız belə faylı məhz belə bağlayır.

### Async stream-lər

Hər elementi istehsal etmək gözləmə tələb edəndə (verilənlər bazası səhifəsi, HTTP çağırışı) `IAsyncEnumerable<T>` istifadə edin:

```csharp
async IAsyncEnumerable<Order> GetOrdersAsync()
{
    for (int page = 1; ; page++)
    {
        var batch = await api.GetPageAsync(page);
        if (batch.Count == 0) yield break;
        foreach (var o in batch) yield return o;
    }
}

await foreach (var order in GetOrdersAsync()) { }
```

## Tipik səhvlər

- **Bir dəfədən çox gəzmək.** Hər `foreach`, `Count()` və ya `Any()` iteratoru yenidən başladır. Nəticələr bir neçə dəfə lazımdırsa, `.ToList()` ilə reallaşdırın.
- **Təxirə salınmış yoxlama.** İteratorun içindəki argument yoxlamaları yalnız ilk `MoveNext`-də işləyir. Yoxlamanı bükücü method-da edin.
- **İteratorların içində yan təsirlər.** Log yazmaq və ya bazaya yazmaq ardıcıllıq hər gəziləndə işləyir, heç gəzilməsə isə heç işləmir.
- **Dispose olunmuş resurs üzərində tənbəl ardıcıllıq qaytarmaq.** `db`-ni dispose edən method-dan `db.Orders.Where(...)` qaytarmaq sonra, kimsə nəhayət onu gəzəndə uğursuz olur.
- **`catch`-i olan `try` içində `yield`.** `catch`-i olan `try` blokunun içində `yield return` etmək olmur. Kodu yenidən qurun və ya əvvəlcə nəticələri toplayın.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Məlumat və funksional alətlər →](/quiz/data)
