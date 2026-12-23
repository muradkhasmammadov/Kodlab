# Axınlar, kilidlər və axın təhlükəsizliyi

<div class="tldr">
<b>Bir cümlədə</b> Bir neçə axın (thread) eyni anda <b>eyni məlumata</b> toxunanda onların addımları bir-birinə qarışıb məlumatı poza bilər (<b>yarış vəziyyəti</b>); kilidlər, atomik əməliyyatlar və dəyişməz məlumat bunun qarşısını alır.
</div>

Müasir prosessorların çoxlu nüvəsi var və .NET kodu məmnuniyyətlə eyni anda bir neçə axında işlədir: paralel döngülər, çoxlu sorğunu idarə edən ASP.NET Core, arxa fon tapşırıqları. Bu, sürət üçün əladır, amma proqramlaşdırmanın ən çətin səhvlərini yaradır. Onlar yalnız bəzən, çox vaxt yalnız istehsalda üzə çıxır və breakpoint qoyanda yox olur.

## Həyatdan bənzətmə

<div class="analogy">

İki nəfər **bir bank hesabını** paylaşır və eyni anda müxtəlif bankomatlardan istifadə edir. Hər iki maşın balansı oxuyur (100 AZN), hər biri 50 AZN-lik depoziti **öz "beynində"** əlavə edir və hər ikisi 150 AZN geri yazır. Bir depozit yox oldu. Hər addım ayrılıqda düzgün idi. Problem addımların **bir-birinə qarışmasıdır**.

**Kilid** kafedəki tualetin açarıdır: içəri yalnız açarı olan girə bilər, qalanları isə açar qaytarılana qədər növbədə gözləyir.

</div>

## İzlə: itən yeniləmə

<script setup>
const code = `int count = 0;

// Axın A və Axın B hər ikisi işlədir:
count++;

// count++ əslində üç addımdır:
//   1. count-u registrə oxu
//   2. 1 əlavə et
//   3. geri yaz`

const H = (v) => [{ id: 'shared', type: 'count (ortaq)', value: v }]
const steps = [
  { line: 1, text: 'Bir ortaq dəyişən, <code>count = 0</code>. İki axının hər biri 1 əlavə edəcək, ona görə <b>2</b> gözləyirik.', stack: [{ frame: 'Axın A', vars: [] }, { frame: 'Axın B', vars: [] }], heap: H('0'), output: [] },
  { line: 7, badge: 'A: oxu', text: '<b>Axın A</b> <code>count</code>-u (0) öz prosessor registrinə oxuyur.', stack: [{ frame: 'Axın A', vars: [{ name: 'register', value: '0' }] }, { frame: 'Axın B', vars: [] }], heap: H('0'), output: [] },
  { line: 7, badge: 'B: oxu', text: 'A nəsə yazmazdan əvvəl ƏS <b>Axın B</b>-yə keçir (və ya B eyni anda başqa nüvədə işləyir). B hələ də 0 olan <code>count</code>-u oxuyur.', stack: [{ frame: 'Axın A', vars: [{ name: 'register', value: '0' }] }, { frame: 'Axın B', vars: [{ name: 'register', value: '0' }] }], heap: H('0'), output: [] },
  { line: 8, badge: 'hər ikisi: 1 əlavə et', text: 'Hər axın <b>öz surətinə</b> 1 əlavə edir. İndi hər ikisində 1 var.', stack: [{ frame: 'Axın A', vars: [{ name: 'register', value: '1' }] }, { frame: 'Axın B', vars: [{ name: 'register', value: '1' }] }], heap: H('0'), output: [] },
  { line: 9, badge: 'A: yaz', text: 'A geri 1 yazır.', stack: [{ frame: 'Axın A', vars: [] }, { frame: 'Axın B', vars: [{ name: 'register', value: '1' }] }], heap: H('1'), output: [] },
  { line: 9, badge: 'B: yaz', text: 'B də geri 1 yazır və A-nın işinin <b>üstündən yazır</b>. İki artırma işlədi, amma <code>count</code> <b>1</b>-dir. Bu, <b>yarış vəziyyətidir</b> və yalnız vaxtlama uğursuz olanda baş verir.', stack: [{ frame: 'Axın A', vars: [] }, { frame: 'Axın B', vars: [] }], heap: H('1'), output: ['count = 1  (gözlənilən 2)'] }
]

const lockStages = [
  { title: 'A kilidi götürür', text: 'Axın A <code>lock (_gate)</code>-ə girir. Onu başqa heç kim saxlamır, ona görə A birbaşa içəri keçir.', sample: 'lock (_gate)\n{\n    count++;   // A buradadır\n}' },
  { title: 'B gözləməlidir', text: 'Axın B eyni <code>lock</code>-a çatır və onun tutulduğunu görür. B <b>bloklanır</b> və gözləyir.', sample: 'lock (_gate)   // B burada gözləyir\n{\n    count++;\n}' },
  { title: 'A bitirir', text: 'A hər üç addımı (oxu, əlavə et, yaz) fasiləsiz tamamlayır: count = 1. Blokdan çıxmaq kilidi azad edir, istisna atılsa belə.', sample: 'count: 0 → 1' },
  { title: 'B içəri girir', text: 'İndi B girir, 1 oxuyur və 2 yazır. Addımlar artıq bir-birinə qarışa bilməz.', sample: 'count: 1 → 2' }
]

const quiz = [
  { q: 'İki axın <code>count++</code> işlədəndə yeniləmələr niyə itə bilər?', options: ['Kompilyator səhvidir', 'Bu, oxuma, əlavə və yazmadır və bu addımlar bir-birinə qarışa bilər', 'int-lər axın üçün təhlükəsiz tip deyil', 'GC dəyişəni köçürür'], answer: 1, why: 'Sizin oxumanızla yazmanız arasında başqa axın köhnə dəyəri oxuya bilər.' },
  { q: 'Ortaq sayğac üçün ən sadə düzgün həll hansıdır?', options: ['Onu <code>volatile</code> etmək', '<code>Interlocked.Increment(ref count)</code>', '<code>Thread.Sleep</code> əlavə etmək', '<code>long</code> istifadə etmək'], answer: 1, why: 'Interlocked oxu-əlavə-yaz əməliyyatını bir atomik prosessor təlimatı kimi icra edir. <code>volatile</code> atomikliyə yox, yalnız görünməyə təsir edir.' },
  { q: 'Axın 1 əvvəlcə A, sonra B-ni kilidləyir, Axın 2 isə əvvəlcə B, sonra A-nı. Nə baş verə bilər?', options: ['Pis heç nə', 'Deadlock: hər biri o birini əbədi gözləyir', 'İstisna', 'Kilidlər birləşir'], answer: 1, why: 'Hər biri bir kilidi saxlayır və digərini gözləyir. Kilidləri həmişə eyni ardıcıllıqla götürün.' },
  { q: 'Niyə <code>lock</code> bloku içində <code>await</code> etmək olmur?', options: ['Bu, sadəcə üslub qaydasıdır', 'await-dən sonrakı kod başqa axında davam edə bilər, kilidi isə onu götürən axın azad etməlidir', 'Kilidlər çox yavaşdır', 'await yalnız Main-də işləyir'], answer: 1, why: 'Async kod ətrafında qarşılıqlı istisna lazım olanda <code>SemaphoreSlim.WaitAsync()</code> istifadə edin.' }
]
</script>

<Stepper title="İki axın, bir sayğac" :code="code" :steps="steps" />

## Həll: kilid

<FlowAnim title="lock eyni anda bir axını içəri buraxır" :stages="lockStages" />

## Dərinə

### Axınlar, axın hovuzu və Task-lar

```csharp
var t = new Thread(() => Console.WriteLine("hi"));   // xam ƏS axını (nadir hallarda lazımdır)
t.Start();

Task.Run(() => Crunch());                            // axın hovuzundan axın götür (adi hal)

Parallel.For(0, 1000, i => Process(i));              // işi nüvələr arasında payla
```

Axın yaratmaq bahadır (hər biri təxminən 1 MB stek alır), ona görə .NET təkrar istifadə olunan işçilərdən ibarət **axın hovuzu** saxlayır. `Task.Run`, `Parallel` və async davamları hamısı ondan istifadə edir. **Gözləmə** (I/O) üçün gözləyərkən heç bir axın istifadə etməyən `async/await`-dən istifadə edin. Bax: [async/await və Task-lar](/async/async-await).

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

- Yalnız sizin görə bildiyiniz **private** obyekt üzərində kilidləyin, heç vaxt `this`, `Type` və ya sətir üzərində yox.
- Kilidlənmiş hissəni **qısa** saxlayın və kilidi saxlayarkən naməlum kodu (hadisələr, callback-lər) çağırmayın.
- Ortaq məlumatın **hər** oxunuşu və yazılışı eyni kilidi götürməlidir.

### Atomik əməliyyatlar: `Interlocked`

Tək ədədlər üçün `Interlocked` kiliddən sürətlidir:

```csharp
Interlocked.Increment(ref _count);
Interlocked.Add(ref _total, amount);
Interlocked.CompareExchange(ref _state, newValue, expected);
```

### Axın üçün təhlükəsiz kolleksiyalar

`List<T>` və `Dictionary<TKey, TValue>` eyni vaxtda yazmalar üçün **təhlükəsiz deyil**. Bunlardan istifadə edin:

| Tip | Nə üçün |
|---|---|
| `ConcurrentDictionary<TKey, TValue>` | ortaq keşlər və axtarışlar (`GetOrAdd`, `AddOrUpdate`) |
| `ConcurrentQueue<T>` / `ConcurrentBag<T>` | çoxlu istehsalçı və istehlakçı |
| `Channel<T>` | async istehsalçı/istehlakçı konveyerləri |
| `ImmutableList<T>` / `FrozenDictionary<TKey, TValue>` | bir dəfə qurulub sonra yalnız oxunan məlumat |

### Async-ə uyğun kilidləmə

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

### Ən yaxşı kilid kilidsizlikdir

Ən təhlükəsiz ortaq məlumat **heç vaxt dəyişməyən** məlumatdır. Dəyişməz obyektləri (record-lar, `readonly` sahələr, dəyişməz kolleksiyalar) istənilən sayda axın heç bir kilid olmadan oxuya bilər. Dəyişkən vəziyyəti paylaşmaq əvəzinə hər axına öz məlumatını verib nəticələri sonda birləşdirməyə üstünlük verin.

### Deadlock-lar

Deadlock axınlar dairəvi şəkildə bir-birini gözləyəndə baş verir. Onun qarşısını belə alın:

- bir neçə kilidi həmişə **eyni ardıcıllıqla** götürün,
- sinxronizasiya konteksti olan mühitlərdə async kodu heç vaxt bloklamayın (`.Result`, `.Wait()`),
- lazım olan yerdə zaman limitlərindən istifadə edin (`Monitor.TryEnter`, `WaitAsync(timeout)`).

## Tipik səhvlər

- **Yalnız yazmaları kilidləmək.** Oxuyanlar yarı yenilənmiş vəziyyəti görə bilər. Oxuyanlara da kilid lazımdır, ya da məlumat dəyişməz olmalıdır.
- **`Parallel.ForEach`-dən `List<T>` istifadə etmək.** Təsadüfi istisnalar və itən elementlər. Eyni vaxtlı kolleksiya istifadə edin və ya nəticələri hər axın üçün ayrıca toplayın.
- **`lock (this)`** kənar koda sizin kilidinizi götürüb sizi deadlock-a salmağa imkan verir.
- **Task-lar üzərində `.Result` və ya `.Wait()`.** Axını bloklayır və deadlock yarada bilər. Əvəzinə `await` edin.
- **`volatile`-ın `++`-ı təhlükəsiz etdiyini düşünmək.** Etmir. `Interlocked` və ya kilid istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Yaddaş və paralellik →](/quiz/memory-concurrency)
