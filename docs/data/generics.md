# Generiklər

<div class="tldr">
<b>Bir cümlədə</b> Generiklər sinfi və ya metodu yer tutan <code>T</code> tipi ilə <b>bir dəfə</b> yazmağa imkan verir, kompilyator isə istifadə etdiyiniz hər tip üçün <b>tip baxımından təhlükəsiz</b> versiya yaradır: <code>List&lt;int&gt;</code>, <code>List&lt;string&gt;</code>, <code>List&lt;Order&gt;</code>.
</div>

Generiklərdən əvvəl təkrar istifadə olunan siyahı hər şeyi `object` kimi saxlayırdı. Ədədlər siyahısına təsadüfən sətir qoymaq olardı və hər oxuma çökə biləcək çevirmə tələb edirdi. Generiklər həm təkrar istifadə, **həm də** təhlükəsizlik verir, dəyər tipləri üçün isə boxing-dən də qaçırlar.

## Həyatdan bənzətmə

<div class="analogy">

Generik tip **etiketli saxlama qutusunun dizaynıdır**: "___ qutusu". Real qutu düzəldəndə boşluğu doldurursunuz: "Vint qutusu", "Foto qutusu". Hər qutu yalnız etiketində yazılanı qəbul edir, ona görə heç kim vint qutusuna sendviç ata bilməz və çıxardığınız şeyi yoxlamağa ehtiyac qalmır.

</div>

## İzlə: bir metod, çoxlu tip

<script setup>
const code = `static T Largest<T>(T a, T b) where T : IComparable<T>
    => a.CompareTo(b) >= 0 ? a : b;

int n = Largest(3, 8);
string s = Largest("pear", "apple");
Console.WriteLine($"{n} {s}");
// Largest(3, "apple");   // kompilyasiya xətası`

const steps = [
  { line: 1, text: '<code>T</code> <b>tip parametridir</b>, yer tutandır. <code>where</code> bəndi söz verir ki, <code>T</code> nə olursa olsun, müqayisə oluna bilər, ona görə <code>CompareTo</code>-ya icazə var.', stack: [{ frame: 'Main', vars: [] }], output: [] },
  { line: 4, badge: 'T = int', text: 'Kompilyator arqumentlərdən <code>T = int</code> olduğunu <b>özü müəyyən edir</b>. Dəyər tipləri üçün JIT yalnız <code>int</code> üçün xüsusi maşın kodu yaradır, ona görə boxing yoxdur.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Largest<int>', vars: [{ name: 'a', type: 'int', value: '3' }, { name: 'b', type: 'int', value: '8' }] }], output: [] },
  { line: 2, text: '3-ün 8 ilə müqayisəsi mənfidir, ona görə <code>b</code> qaytarılır: <b>8</b>, <code>int</code> tipində. Çevirmə lazım deyil.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }] }], output: [] },
  { line: 5, badge: 'T = string', text: 'Eyni metod, indi <code>T = string</code>. Əlifba sırasında "pear" "apple"-dan sonra gəlir, ona görə qalib gəlir.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }] }, { frame: 'Largest<string>', vars: [{ name: 'a', type: 'string', value: '"pear"' }, { name: 'b', type: 'string', value: '"apple"' }] }], output: [] },
  { line: 6, text: 'Bir metod iki bir-biri ilə əlaqəsiz tipə xidmət etdi və hər biri tam tip yoxlamasından keçdi.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }, { name: 's', type: 'string', value: '"pear"' }] }], output: ['8 pear'] },
  { line: 7, badge: 'kompilyasiya zamanı tutuldu', text: 'Tipləri qarışdırmaq vahid <code>T</code> verə bilməz, ona görə kompilyator rədd edir. Səhv heç vaxt icra zamanına çatmır.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }, { name: 's', type: 'string', value: '"pear"' }] }], output: ['8 pear'] }
]

const quiz = [
  { q: '<code>where T : class</code> nə deməkdir?', options: ['T adlı sinif olmalıdır', 'T istinad tipi olmalıdır', 'T-nin konstruktoru olmalıdır', 'T sealed olmalıdır'], answer: 1, why: '<code>class</code> məhdudiyyəti T-ni istinad tipləri ilə məhdudlaşdırır. <code>struct</code> isə null ola bilməyən dəyər tipləri ilə.' },
  { q: 'Ədədlər üçün <code>List&lt;int&gt;</code> köhnə <code>ArrayList</code>-dən niyə sürətlidir?', options: ['Daha az kod istifadə edir', 'int-ləri hər birini obyektə box etmədən birbaşa saxlayır', 'Sıralanıb', 'GPU istifadə edir'], answer: 1, why: 'ArrayList <code>object</code> saxlayırdı, ona görə hər int heap-ə box olunurdu. List&lt;int&gt; adi int massivi saxlayır.' },
  { q: 'Hansı məhdudiyyət <code>new T()</code> yazmağa imkan verir?', options: ['<code>where T : class</code>', '<code>where T : new()</code>', '<code>where T : struct</code>', 'Heç biri lazım deyil'], answer: 1, why: '<code>new()</code> public parametrsiz konstruktor tələb edir, ona görə kompilyator <code>new T()</code>-nin keçərli olduğunu bilir.' },
  { q: '<code>IEnumerable&lt;Animal&gt;</code> gözlənilən yerə <code>List&lt;Dog&gt;</code> ötürmək olarmı?', options: ['Bəli, çünki IEnumerable&lt;out T&gt; kovariantdır', 'Xeyr, heç vaxt', 'Yalnız çevirmə ilə', 'Yalnız Dog struct-dırsa'], answer: 0, why: 'IEnumerable yalnız element verir, ona görə itlər ardıcıllığı təhlükəsiz şəkildə heyvanlar ardıcıllığıdır. <code>List&lt;Animal&gt;</code> isə qəbul etməzdi, çünki ona Cat əlavə etmək olardı.' }
]
</script>

<Stepper title="Bir metod, çoxlu tip" :code="code" :steps="steps" :showHeap="false" />

## Dərinə

### Generik siniflər

```csharp
public class Box<T>
{
    private readonly List<T> _items = new();
    public void Put(T item) => _items.Add(item);
    public T Take(int i) => _items[i];
}

var screws = new Box<int>();
screws.Put(5);
// screws.Put("five");   // kompilyasiya xətası
int first = screws.Take(0);   // çevirmə yoxdur
```

Bir neçə tip parametri ola bilər: `Dictionary<TKey, TValue>`, `Func<T, TResult>`.

### Daim istifadə edəcəyiniz generik kolleksiyalar

| Tip | Nə üçün |
|---|---|
| `List<T>` | sıralı, böyüyən siyahı |
| `Dictionary<TKey, TValue>` | açara görə sürətli axtarış |
| `HashSet<T>` | təkrarsız elementlər, sürətli "contains" |
| `Queue<T>` / `Stack<T>` | ilk girən ilk çıxır / son girən ilk çıxır |
| `IEnumerable<T>` | "üzərində dövrə vura biləcəyim bir şey" |
| `IReadOnlyList<T>` | çağıranların oxuya bildiyi, amma dəyişə bilmədiyi siyahı |

### Məhdudiyyətlər

Məhdudiyyətsiz `T` ilə yalnız **hər** tip üçün işləyən şeyləri edə bilərsiniz (ötürmək, `ToString` çağırmaq). Məhdudiyyətlər daha çox imkan açır:

```csharp
where T : class            // istinad tipi
where T : struct           // null ola bilməyən dəyər tipi
where T : notnull          // null ola bilməyən istənilən tip
where T : new()            // public parametrsiz konstruktoru var
where T : Animal           // Animal-dır və ya ondan törəyib
where T : IComparable<T>   // interfeysi reallaşdırır
where T : INumber<T>       // generik riyaziyyat (.NET 7+)
```

Generik riyaziyyat bir metodun bütün ədəd tipləri üçün işləməsinə imkan verir:

```csharp
static T Sum<T>(IEnumerable<T> xs) where T : INumber<T>
{
    T total = T.Zero;
    foreach (var x in xs) total += x;
    return total;
}
```

### .NET generikləri necə işlədir

Generik tiplər kompilyasiya olunmuş IL-də də generik qalır. İcra zamanı JIT bütün istinad tipləri üçün maşın kodunun **bir ortaq surətini** (onların hamısı sadəcə göstəricidir), hər dəyər tipi üçün isə **ayrıca, xüsusi surət** yaradır (`List<int>`, `List<double>`). Elə buna görə struct-larla generiklər əl ilə yazılmış kod qədər sürətlidir.

### Variantlıq: `in` və `out`

```csharp
IEnumerable<Dog> dogs = new List<Dog>();
IEnumerable<Animal> animals = dogs;          // OK: kovariant (out T)

Action<Animal> feedAny = a => {};
Action<Dog> feedDog = feedAny;               // OK: kontravariant (in T)
```

`out T` tipin yalnız T **istehsal etdiyini** bildirir, ona görə daha konkret T təhlükəsizdir. `in T` yalnız T **istehlak etdiyini** bildirir, ona görə daha ümumi T təhlükəsizdir. Variantlıq yalnız interfeyslərdə və delegatlarda işləyir, `List<T>` kimi siniflərdə heç vaxt.

### `default(T)`

Naməlum tipin "heç nə"si lazım olanda `default` istifadə edin: istinad tipləri üçün `null`, dəyər tipləri üçün `0`/`false`.

## Tipik səhvlər

- **Generiklər əvəzinə `object` və ya `ArrayList` istifadə etmək.** Tip təhlükəsizliyini itirirsiniz və hər dəyəri box edirsiniz.
- **Həddən artıq generik kod.** Yalnız bir tip dəsti ilə istifadə olunan `Processor<TInput, TOutput, TContext, TOptions>` heç bir qazanc olmadan oxunmağı çətinləşdirir.
- **`List<Dog>`-un `List<Animal>` olacağını gözləmək.** Siyahılar variant deyil. `IEnumerable<Animal>` və ya `IReadOnlyList<Animal>` istifadə edin.
- **Məhdudiyyəti unudub**, sonra `T` üzərində metod çağırmağa və ya onu `<` ilə müqayisə etməyə çalışmaq. Düzgün interfeys məhdudiyyətini əlavə edin.
- **Generik siniflərdə statik sahələr.** Hər qapalı tip (`Cache<int>`, `Cache<string>`) statik sahənin **öz** surətini alır.

<Quiz :questions="quiz" />

**Növbəti:** [Delegatlar, hadisələr və lambdalar →](/data/delegates-events-lambdas)
