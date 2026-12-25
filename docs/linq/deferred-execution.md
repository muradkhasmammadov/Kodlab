# Collection-lar və LINQ

<div class="tldr">
<b>Bir cümlədə</b> LINQ query-sini yazmaq onu <b>işə salmır</b>. Bu, yalnız <b>resept</b> qurur. İş sonra, kimsə nəticə üzərində dövrə vuranda (<code>foreach</code>, <code>ToList()</code>, <code>Count()</code>…) <b>hər dəfə bir element</b> olmaqla görülür.
</div>

## Real bənzətmə

<div class="analogy">

LINQ query-si **söndürülmüş zavod pipeline-ına** bənzəyir. `Where` pis məhsulları atan işçi, `Select` isə hər məhsulu rəngləyən işçidir. Pipeline-ı qurmaq heç nəyə başa gəlmir. Nəhayət sonundan bir məhsul **çəkəndə** (`foreach`), pipeline yalnız **bir** məhsulu çatdırmağa kifayət qədər hərəkət edir: məhsul filtrdən keçir, rənglənir və sizə gəlir. Sonra növbətisini istəyənə qədər pipeline yenidən dayanır.

</div>

## Elementlərin bir-bir axmasını izləyin

**Konsol** panelinə diqqət edin. Sətirlərin ardıcıllığına baxın.

<script setup>
const code = `var numbers = new[] { 1, 2, 3, 4 };

var query = numbers
    .Where(n => { Log($"Where {n}"); return n % 2 == 0; })
    .Select(n => { Log($"Select {n}"); return n * 10; });

Log("Query created");

foreach (var x in query)
    Log($"  → got {x}");`

// Memory: the query is only two small iterator objects; no list of results is ever built.
const arr = { id: '#1', type: 'int[]', value: '{ 1, 2, 3, 4 }' }
const W = (idx, cur) => ({ id: '#2', type: 'Where iterator', fields: [{ name: 'source', ref: '#1' }, { name: 'filter', value: 'n % 2 == 0' }, { name: 'index', value: idx }, { name: 'current', value: cur }] })
const S = (cur) => ({ id: '#3', type: 'Select iterator', fields: [{ name: 'source', ref: '#2' }, { name: 'map', value: 'n * 10' }, { name: 'current', value: cur }] })
const mem = (x, w, s) => ({ stack: [{ frame: 'Main', vars: [{ name: 'numbers', type: 'int[]', ref: '#1' }, { name: 'query', ref: '#3' }, ...(x ? [{ name: 'x', type: 'int', value: x }] : [])] }], heap: [arr, W(...w), S(s)] })
const mem0 = { stack: [{ frame: 'Main', vars: [{ name: 'numbers', type: 'int[]', ref: '#1' }] }], heap: [arr] }

const steps = [
  { ...mem0, line: 1, text: '4 ədədlik array.', output: [] },
  { ...mem('', ['-', '-'], '-'), line: 3, text: 'Query-ni qururuq… və <b>heç nə çap olunmur</b>! <code>Where</code> və <code>Select</code> mənbəni yalnız nə edəcəyini yadda saxlayan object-lərə <b>bükür</b>. Bu, <b>deferred execution-dır</b>. Heap-ə baxın: yalnız iki kiçik iterator object-i yaranıb. Nəticə siyahısı <b>yoxdur</b>.', output: [] },
  { ...mem('', ['-', '-'], '-'), line: 7, text: 'Sübut: "Query created" konsoldakı ən <b>birinci</b> sətirdir. Hələ heç bir lambda işləməyib.', output: ['Query created'] },
  { ...mem('?', ['0', '1 ✗'], '-'), line: 9, text: '<code>foreach</code> query-dən soruşur: <i>"birinci elementini ver"</i>. <code>Select</code> <code>Where</code>-dən soruşur, o da array-dən → <b>1</b>. 1 cütdürmü? Xeyr, ona görə atılır. <code>Select</code> onu heç görmür.', output: ['Query created', 'Where 1'] },
  { ...mem('?', ['1', '2 ✓'], '-'), line: 9, text: '<code>Where</code> növbəti elementi çəkir → <b>2</b>. Cütdür, ona görə <code>Select</code>-ə ötürülür…', output: ['Query created', 'Where 1', 'Where 2'] },
  { ...mem('?', ['1', '2'], '20'), line: 9, text: '…<code>Select</code> 2-ni <b>20</b>-yə çevirir və loop-a verir.', output: ['Query created', 'Where 1', 'Where 2', 'Select 2'] },
  { ...mem('20', ['1', '2'], '20'), line: 10, text: 'Loop-un gövdəsi 3 və 4-ə hələ baxılmamış <b>işləyir</b>! Hər element növbəti başlamazdan əvvəl <b>bütün pipeline-dan</b> keçir.', output: ['Query created', 'Where 1', 'Where 2', 'Select 2', '  → got 20'] },
  { ...mem('20', ['3', '4 ✓'], '40'), line: 9, text: 'Növbəti çəkmə: 3 təkdir, atılır. Sonra 4 cütdür və Select-ə gedir.', output: ['Query created', 'Where 1', 'Where 2', 'Select 2', '  → got 20', 'Where 3', 'Where 4', 'Select 4'] },
  { ...mem('40', ['3', '4'], '40'), line: 10, text: 'Loop <b>40</b> alır. Mənbə artıq boşdur, loop bitir. Ziqzaq ardıcıllığa diqqət edin: bu, "əvvəlcə bütün Where, sonra bütün Select" <b>deyil</b>. Heap-də heç vaxt nəticə siyahısı yaranmadı: hər iterator eyni anda yalnız bir <code>current</code> dəyəri saxladı.', output: ['Query created', 'Where 1', 'Where 2', 'Select 2', '  → got 20', 'Where 3', 'Where 4', 'Select 4', '  → got 40'] }
]

const listTitle = 'List<T> dolanda yeni array ayırır'
const listCode = `var list = new List<int>();
list.Add(10);
list.Add(20);
list.Add(30);
list.Add(40);
list.Add(50);   // 5th item
Console.WriteLine($"{list.Count} / {list.Capacity}");`
const L = (items, size) => ({ id: '#1', type: 'List<int>', fields: [{ name: '_items', ref: items }, { name: '_size', value: size }] })
const LS = [{ frame: 'Main', vars: [{ name: 'list', ref: '#1' }] }]
const a4 = (v, g) => ({ id: '#2', type: 'int[4]', value: v, garbage: g })
const a8 = (v) => ({ id: '#3', type: 'int[8]', value: v })
const listSteps = [
  { line: 1, text: '<code>new List&lt;int&gt;()</code> heap-də <b>List object-i</b> yaradır. Elementlər onun özündə saxlanmır: List-in içində <code>_items</code> adlı <b>array</b> var. Hələlik bu, boş array-dir, Capacity 0-dır.', stack: LS, heap: [L('#0', '0'), { id: '#0', type: 'int[0]', value: '{ } (boş)' }], output: [] },
  { line: 2, badge: 'yeni allocation', text: 'İlk <code>Add</code>: yer yoxdur, ona görə List <b>4 yerlik yeni array</b> ayırır və 10-u ora yazır. <code>_size</code> 1 olur.', stack: LS, heap: [L('#2', '1'), a4('{ 10, _, _, _ }')], output: [] },
  { line: 4, text: '20 və 30 boş xanalara yazılır. Yeni allocation yoxdur, sadəcə array-in növbəti xanası doldurulur.', stack: LS, heap: [L('#2', '3'), a4('{ 10, 20, 30, _ }')], output: [] },
  { line: 5, text: '40 sonuncu boş xananı tutur. Array indi <b>doludur</b>: Count 4, Capacity 4.', stack: LS, heap: [L('#2', '4'), a4('{ 10, 20, 30, 40 }')], output: [] },
  { line: 6, badge: 'yeni allocation', text: '5-ci <code>Add</code>: yer qalmayıb. List <b>iki dəfə böyük</b> (8 yerlik) yeni array ayırır və köhnə 4 elementi ora <b>kopyalayır</b>. Köhnə array-ə artıq heç kim reference saxlamır, o, garbage olur.', stack: LS, heap: [L('#3', '4'), a4('{ 10, 20, 30, 40 }', true), a8('{ 10, 20, 30, 40, _, _, _, _ }')], output: [] },
  { line: 6, text: '50 yeni array-in 5-ci xanasına yazılır. Qalan 3 xana gələcək <code>Add</code>-lər üçün ehtiyatdır.', stack: LS, heap: [L('#3', '5'), a4('{ 10, 20, 30, 40 }', true), a8('{ 10, 20, 30, 40, 50, _, _, _ }')], output: [] },
  { line: 7, text: '<b>5 / 8</b> çap olunur. Neçə element olacağını bilirsinizsə, <code>new List&lt;int&gt;(100)</code> yazın: array bir dəfə ayrılır və kopyalama olmur.', stack: LS, heap: [L('#3', '5'), a8('{ 10, 20, 30, 40, 50, _, _, _ }')], output: ['5 / 8'] }
]

const quiz = [
  { q: '<code>numbers.Where(n =&gt; n &gt; 5)</code> ədədləri əslində nə vaxt yoxlayır?', options: ['Dərhal', 'Nəticə gəzildikdə (foreach, ToList, Count…)', 'Heç vaxt', 'Arxa fon thread-ində'], answer: 1, why: 'Deferred execution: nəsə ondan element çəkənə qədər query sadəcə reseptdir.' },
  { q: 'Eyni query-ni iki dəfə gəzirsiniz. Filtrləmə neçə dəfə işləyir?', options: ['Bir dəfə, çünki cache olunur', 'İki dəfə', 'Sıfır', 'Exception atır'], answer: 1, why: 'Hər gəzinti resepti yenidən işə salır. Nəticələr bir neçə dəfə lazımdırsa, bir dəfə <code>.ToList()</code> çağırın.' },
  { q: 'Bunlardan hansı query-ni <b>dərhal</b> işə salır?', options: ['<code>.Where()</code>', '<code>.Select()</code>', '<code>.OrderBy()</code>', '<code>.ToList()</code>'], answer: 3, why: '<code>ToList</code>, <code>ToArray</code>, <code>Count</code>, <code>First</code>, <code>Sum</code>… "terminal" operatorlardır: lazım olan hər elementi dərhal çəkirlər.' }
]
</script>

<Stepper :code="code" :steps="steps" />

## `List<T>` yaddaşda necə böyüyür

<Stepper :title="listTitle" :code="listCode" :steps="listSteps" />

## Dərinə

### Bu necə mümkündür? `IEnumerable` + `yield return`

`Where` (sadələşdirilmiş halda) sadəcə budur:

```csharp
public static IEnumerable<T> Where<T>(this IEnumerable<T> source, Func<T, bool> predicate)
{
    foreach (var item in source)
        if (predicate(item))
            yield return item;   // BİR element ver, sonra elə burada dayan
}
```

`yield return` method-u **state machine-ə** çevirir. `Where(...)` çağırışı onun gövdəsindən **heç nəyi** işə salmır. Sadəcə object qaytarır. İstehlakçı hər dəfə `MoveNext()` çağıranda method dayandığı yerdən davam edir, növbəti `yield return`-ə qədər işləyir və yenidən dayanır.

### `foreach` əslində budur

```csharp
using var e = query.GetEnumerator();
while (e.MoveNext())          // ← "növbəti elementi çək"
{
    var x = e.Current;
    Console.WriteLine(x);
}
```

### Dərhal və təxirə salınmış operatorlar

| Təxirə salınmış (tənbəl) | Dərhal (həris) |
|---|---|
| `Where`, `Select`, `SelectMany`, `Take`, `Skip`, `Concat`, `Distinct` | `ToList`, `ToArray`, `ToDictionary`, `Count`, `Sum`, `Max`, `First`, `Any`, `Single` |

`OrderBy` və `GroupBy` **da** təxirə salınır, amma başlayanda **bütün** mənbəni oxumalıdırlar, çünki hamısını görməyincə ən kiçik elementi bilmək olmur.

### Bu niyə yaxşıdır?

- **Səmərəlilik:** `bigList.Where(...).First()` ilk uyğun elementdə dayanır və qalanına heç baxmır.
- **Sonsuz ardıcıllıqlar** mümkün olur.
- **Birləşdirilə bilmə:** query-ni addım-addım (`if (x) q = q.Where(...)`) heç bir xərc olmadan qura bilərsiniz.
- **Verilənlər bazaları:** EF Core ilə (`IQueryable`) bütün resept **bir SQL query-sinə** çevrilir.

## Tipik səhvlər

- **Çoxsaylı gəzinti:** `query.Count()`, sonra `foreach (var x in query)` çağırmaq hər şeyi iki dəfə işə salır. Verilənlər bazası query-sində bu, bazaya iki müraciət deməkdir.
- **Query yaradıldıqdan sonra mənbə dəyişir.** Query *yeni* məlumatı görür, çünki mənbəni yalnız işləyəndə oxuyur.
- **Exception-lar gözləniləndən gec çıxır.** `Select` daxilindəki səhv onu yazdığınız sətirdə yox, yalnız gəzinti zamanı exception atır.

<Quiz :questions="quiz" />

**Növbəti:** [Generic-lər →](/data/generics)
