# Thread-lər, lock-lar və thread safety

<div class="tldr">
<b>Bir cümlədə</b> Bir neçə thread eyni anda <b>eyni məlumata</b> toxunanda onların addımları bir-birinə qarışıb məlumatı poza bilər (<b>yarış vəziyyəti</b>); lock-lar, atomik əməliyyatlar və immutable məlumat bunun qarşısını alır.
</div>

Müasir prosessorların çoxlu nüvəsi var və .NET kodu məmnuniyyətlə eyni anda bir neçə thread-də işlədir: paralel loop-lar, çoxlu request-i idarə edən ASP.NET Core, arxa fon tapşırıqları. Bu, sürət üçün əladır, amma proqramlaşdırmanın ən çətin səhvlərini yaradır. Onlar yalnız bəzən, çox vaxt yalnız istehsalda üzə çıxır və breakpoint qoyanda yox olur.

## Həyatdan bənzətmə

<div class="analogy">

İki nəfər **bir bank hesabını** paylaşır və eyni anda müxtəlif bankomatlardan istifadə edir. Hər iki maşın balansı oxuyur (100 AZN), hər biri 50 AZN-lik depoziti **öz "beynində"** əlavə edir və hər ikisi 150 AZN geri yazır. Bir depozit yox oldu. Hər addım ayrılıqda düzgün idi. Problem addımların **bir-birinə qarışmasıdır**.

**Lock** kafedəki tualetin açarıdır: içəri yalnız açarı olan girə bilər, qalanları isə açar qaytarılana qədər növbədə gözləyir.

</div>

## İzlə: itən yeniləmə

<script setup>
const code = `int count = 0;

// Thread A və Thread B hər ikisi işlədir:
count++;

// count++ əslində üç addımdır:
//   1. count-u registrə oxu
//   2. 1 əlavə et
//   3. geri yaz`

const H = (v) => [{ id: 'shared', type: 'count (ortaq)', value: v }]
const steps = [
  { line: 1, text: 'Bir ortaq variable, <code>count = 0</code>. İki thread-in hər biri 1 əlavə edəcək, ona görə <b>2</b> gözləyirik.', stack: [{ frame: 'Thread A', vars: [] }, { frame: 'Thread B', vars: [] }], heap: H('0'), output: [] },
  { line: 7, badge: 'A: oxu', text: '<b>Thread A</b> <code>count</code>-u (0) öz prosessor registrinə oxuyur.', stack: [{ frame: 'Thread A', vars: [{ name: 'register', value: '0' }] }, { frame: 'Thread B', vars: [] }], heap: H('0'), output: [] },
  { line: 7, badge: 'B: oxu', text: 'A nəsə yazmazdan əvvəl ƏS <b>Thread B</b>-yə keçir (və ya B eyni anda başqa nüvədə işləyir). B hələ də 0 olan <code>count</code>-u oxuyur.', stack: [{ frame: 'Thread A', vars: [{ name: 'register', value: '0' }] }, { frame: 'Thread B', vars: [{ name: 'register', value: '0' }] }], heap: H('0'), output: [] },
  { line: 8, badge: 'hər ikisi: 1 əlavə et', text: 'Hər thread <b>öz surətinə</b> 1 əlavə edir. İndi hər ikisində 1 var.', stack: [{ frame: 'Thread A', vars: [{ name: 'register', value: '1' }] }, { frame: 'Thread B', vars: [{ name: 'register', value: '1' }] }], heap: H('0'), output: [] },
  { line: 9, badge: 'A: yaz', text: 'A geri 1 yazır.', stack: [{ frame: 'Thread A', vars: [] }, { frame: 'Thread B', vars: [{ name: 'register', value: '1' }] }], heap: H('1'), output: [] },
  { line: 9, badge: 'B: yaz', text: 'B də geri 1 yazır və A-nın işinin <b>üstündən yazır</b>. İki artırma işlədi, amma <code>count</code> <b>1</b>-dir. Bu, <b>yarış vəziyyətidir</b> və yalnız vaxtlama uğursuz olanda baş verir.', stack: [{ frame: 'Thread A', vars: [] }, { frame: 'Thread B', vars: [] }], heap: H('1'), output: ['count = 1  (gözlənilən 2)'] }
]

const lockStages = [
  { title: 'A lock-u götürür', text: 'Thread A <code>lock (_gate)</code>-ə girir. Onu başqa heç kim saxlamır, ona görə A birbaşa içəri keçir.', sample: 'lock (_gate)\n{\n    count++;   // A buradadır\n}' },
  { title: 'B gözləməlidir', text: 'Thread B eyni <code>lock</code>-a çatır və onun tutulduğunu görür. B <b>bloklanır</b> və gözləyir.', sample: 'lock (_gate)   // B burada gözləyir\n{\n    count++;\n}' },
  { title: 'A bitirir', text: 'A hər üç addımı (oxu, əlavə et, yaz) fasiləsiz tamamlayır: count = 1. Blokdan çıxmaq lock-u azad edir, exception atılsa belə.', sample: 'count: 0 → 1' },
  { title: 'B içəri girir', text: 'İndi B girir, 1 oxuyur və 2 yazır. Addımlar artıq bir-birinə qarışa bilməz.', sample: 'count: 1 → 2' }
]

const quiz = [
  { q: 'İki thread <code>count++</code> işlədəndə yeniləmələr niyə itə bilər?', options: ['Compiler səhvidir', 'Bu, oxuma, əlavə və yazmadır və bu addımlar bir-birinə qarışa bilər', 'int-lər thread üçün təhlükəsiz tip deyil', 'GC variable-ı köçürür'], answer: 1, why: 'Sizin oxumanızla yazmanız arasında başqa thread köhnə dəyəri oxuya bilər.' },
  { q: 'Ortaq sayğac üçün ən sadə düzgün həll hansıdır?', options: ['Onu <code>volatile</code> etmək', '<code>Interlocked.Increment(ref count)</code>', '<code>Thread.Sleep</code> əlavə etmək', '<code>long</code> istifadə etmək'], answer: 1, why: 'Interlocked oxu-əlavə-yaz əməliyyatını bir atomik prosessor təlimatı kimi icra edir. <code>volatile</code> atomikliyə yox, yalnız görünməyə təsir edir.' },
  { q: 'Thread 1 əvvəlcə A, sonra B-ni lock edir, Thread 2 isə əvvəlcə B, sonra A-nı. Nə baş verə bilər?', options: ['Pis heç nə', 'Deadlock: hər biri o birini əbədi gözləyir', 'Exception', 'Lock-lar birləşir'], answer: 1, why: 'Hər biri bir lock-u saxlayır və digərini gözləyir. Lock-ları həmişə eyni ardıcıllıqla götürün.' },
  { q: 'Niyə <code>lock</code> bloku içində <code>await</code> etmək olmur?', options: ['Bu, sadəcə üslub qaydasıdır', 'await-dən sonrakı kod başqa thread-də davam edə bilər, lock-u isə onu götürən thread azad etməlidir', 'Lock-lar çox yavaşdır', 'await yalnız Main-də işləyir'], answer: 1, why: 'Async kod ətrafında mutual exclusion lazım olanda <code>SemaphoreSlim.WaitAsync()</code> istifadə edin.' }
]
</script>

<Stepper title="İki thread, bir sayğac" :code="code" :steps="steps" />

## Həll: lock

<FlowAnim title="lock eyni anda bir thread-i içəri buraxır" :stages="lockStages" />

## Dərinə

### Thread-lər, thread pool və Task-lar

```csharp
var t = new Thread(() => Console.WriteLine("hi"));   // xam ƏS thread-i (nadir hallarda lazımdır)
t.Start();

Task.Run(() => Crunch());                            // thread pool-dan thread götür (adi hal)

Parallel.For(0, 1000, i => Process(i));              // işi nüvələr arasında payla
```

Thread yaratmaq bahadır (hər biri təxminən 1 MB stack alır), ona görə .NET təkrar istifadə olunan işçilərdən ibarət **thread pool** saxlayır. `Task.Run`, `Parallel` və async davamları hamısı ondan istifadə edir. **Gözləmə** (I/O) üçün gözləyərkən heç bir thread istifadə etməyən `async/await`-dən istifadə edin. Bax: [async/await və Task-lar](/async/async-await).

### `lock`

```csharp
private readonly object _gate = new();   // və ya: private readonly Lock _gate = new(); (.NET 9)
private int _count;

public void Add()
{
    lock (_gate)
    {
        _count++;
    }
}
```

- Yalnız sizin görə bildiyiniz **private** object üzərində lock edin, heç vaxt `this`, `Type` və ya string üzərində yox.
- Lock olunmuş hissəni **qısa** saxlayın və lock-u saxlayarkən naməlum kodu (event-lər, callback-lər) çağırmayın.
- Ortaq məlumatın **hər** oxunuşu və yazılışı eyni lock-u götürməlidir.

### Atomik əməliyyatlar: `Interlocked`

Tək ədədlər üçün `Interlocked` lock-dan sürətlidir:

```csharp
Interlocked.Increment(ref _count);
Interlocked.Add(ref _total, amount);
Interlocked.CompareExchange(ref _state, newValue, expected);
```

### Thread üçün təhlükəsiz collection-lar

`List<T>` və `Dictionary<TKey, TValue>` eyni vaxtda yazmalar üçün **təhlükəsiz deyil**. Bunlardan istifadə edin:

| Tip | Nə üçün |
|---|---|
| `ConcurrentDictionary<TKey, TValue>` | ortaq cache-lər və axtarışlar (`GetOrAdd`, `AddOrUpdate`) |
| `ConcurrentQueue<T>` / `ConcurrentBag<T>` | çoxlu istehsalçı və istehlakçı |
| `Channel<T>` | async istehsalçı/istehlakçı pipeline-ları |
| `ImmutableList<T>` / `FrozenDictionary<TKey, TValue>` | bir dəfə qurulub sonra yalnız oxunan məlumat |

### Async-ə uyğun locking

```csharp
private readonly SemaphoreSlim _sem = new(1, 1);

public async Task SaveAsync()
{
    await _sem.WaitAsync();
    try { await WriteFileAsync(); }
    finally { _sem.Release(); }
}
```

`SemaphoreSlim(3, 3)` eyni anda **üç** çağırana qədər içəri buraxardı. Bu, eyni vaxtda gedən HTTP çağırışlarını məhdudlaşdırmaq üçün əlverişlidir.

### Ən yaxşı lock: heç lock olmaması

Ən təhlükəsiz ortaq məlumat **heç vaxt dəyişməyən** məlumatdır. Immutable object-ləri (record-lar, `readonly` field-lər, immutable collection-lar) istənilən sayda thread heç bir lock olmadan oxuya bilər. Dəyişkən vəziyyəti paylaşmaq əvəzinə hər thread-ə öz məlumatını verib nəticələri sonda birləşdirməyə üstünlük verin.

### Deadlock-lar

Deadlock thread-lər dairəvi şəkildə bir-birini gözləyəndə baş verir. Onun qarşısını belə alın:

- bir neçə lock-u həmişə **eyni ardıcıllıqla** götürün,
- sinxronizasiya konteksti olan mühitlərdə async kodu heç vaxt bloklamayın (`.Result`, `.Wait()`),
- lazım olan yerdə zaman limitlərindən istifadə edin (`Monitor.TryEnter`, `WaitAsync(timeout)`).

## Tipik səhvlər

- **Yalnız yazmaları lock etmək.** Oxuyanlar yarı yenilənmiş vəziyyəti görə bilər. Oxuyanlara da lock lazımdır, ya da məlumat immutable olmalıdır.
- **`Parallel.ForEach`-dən `List<T>` istifadə etmək.** Təsadüfi exception-lar və itən elementlər. Eyni vaxtlı collection istifadə edin və ya nəticələri hər thread üçün ayrıca toplayın.
- **`lock (this)`** kənar koda sizin lock-unuzu götürüb sizi deadlock-a salmağa imkan verir.
- **Task-lar üzərində `.Result` və ya `.Wait()`.** Thread-i bloklayır və deadlock yarada bilər. Əvəzinə `await` edin.
- **`volatile`-ın `++`-ı təhlükəsiz etdiyini düşünmək.** Etmir. `Interlocked` və ya lock istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Memory və concurrency →](/quiz/memory-concurrency)
