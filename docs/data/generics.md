# Generic-lər

<div class="tldr">
<b>Bir cümlədə</b> Generic-lər class-ı və ya method-u yer tutan <code>T</code> tipi ilə <b>bir dəfə</b> yazmağa imkan verir, compiler isə istifadə etdiyiniz hər tip üçün <b>tip baxımından təhlükəsiz</b> versiya yaradır: <code>List&lt;int&gt;</code>, <code>List&lt;string&gt;</code>, <code>List&lt;Order&gt;</code>.
</div>

Generic-lərdən əvvəl təkrar istifadə olunan siyahı hər şeyi `object` kimi saxlayırdı. Ədədlər siyahısına təsadüfən string qoymaq olardı və hər oxuma çökə biləcək çevirmə tələb edirdi. Generic-lər həm təkrar istifadə, **həm də** təhlükəsizlik verir, value type-ləri üçün isə boxing-dən də qaçırlar.

## Real bənzətmə

<div class="analogy">

Generic tip **etiketli saxlama qutusunun dizaynıdır**: "___ qutusu". Real qutu düzəldəndə boşluğu doldurursunuz: "Vint qutusu", "Foto qutusu". Hər qutu yalnız etiketində yazılanı qəbul edir, ona görə heç kim vint qutusuna sendviç ata bilməz və çıxardığınız şeyi yoxlamağa ehtiyac qalmır.

</div>

## İzlə: bir method, çoxlu tip

<script setup>
const code = `static T Largest<T>(T a, T b) where T : IComparable<T>
    => a.CompareTo(b) >= 0 ? a : b;

int n = Largest(3, 8);
string s = Largest("pear", "apple");
Console.WriteLine($"{n} {s}");
// Largest(3, "apple");   // compilation xətası`

const strs = [{ id: '#1', type: 'string', value: '"pear"' }, { id: '#2', type: 'string', value: '"apple"' }]
const steps = [
  { line: 1, text: '<code>T</code> <b>tip parameter-idir</b>, yer tutandır. <code>where</code> bəndi söz verir ki, <code>T</code> nə olursa olsun, müqayisə oluna bilər, ona görə <code>CompareTo</code>-ya icazə var.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 4, badge: 'T = int', text: 'Compiler argument-lərdən <code>T = int</code> olduğunu <b>özü müəyyən edir</b>. Value type-ləri üçün JIT yalnız <code>int</code> üçün xüsusi machine code yaradır, ona görə boxing yoxdur. Heap boş qalır: <code>int</code> dəyərləri birbaşa stack-dədir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Largest<int>', vars: [{ name: 'a', type: 'int', value: '3' }, { name: 'b', type: 'int', value: '8' }] }], heap: [], output: [] },
  { line: 2, text: '3-ün 8 ilə müqayisəsi mənfidir, ona görə <code>b</code> qaytarılır: <b>8</b>, <code>int</code> tipində. Çevirmə lazım deyil.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }] }], heap: [], output: [] },
  { line: 5, badge: 'T = string', text: 'Eyni method, indi <code>T = string</code>. Əlifba sırasında "pear" "apple"-dan sonra gəlir, ona görə qalib gəlir. <code>string</code> reference type-dır: mətnlər heap-də object-dir, stack-də yalnız onlara reference-lər var.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }] }, { frame: 'Largest<string>', vars: [{ name: 'a', type: 'string', ref: '#1' }, { name: 'b', type: 'string', ref: '#2' }] }], heap: strs, output: [] },
  { line: 6, text: 'Bir method iki bir-biri ilə əlaqəsiz tipə xidmət etdi və hər biri tam tip yoxlamasından keçdi.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }, { name: 's', type: 'string', ref: '#1' }] }], heap: strs, output: ['8 pear'] },
  { line: 7, badge: 'compile zamanı tutuldu', text: 'Tipləri qarışdırmaq vahid <code>T</code> verə bilməz, ona görə compiler rədd edir. Səhv heç vaxt icra zamanına çatmır.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }, { name: 's', type: 'string', ref: '#1' }] }], heap: strs, output: ['8 pear'] }
]

const quiz = [
  { q: '<code>where T : class</code> nə deməkdir?', options: ['T adlı class olmalıdır', 'T reference type olmalıdır', 'T-nin constructor-u olmalıdır', 'T sealed olmalıdır'], answer: 1, why: '<code>class</code> constraint-i T-ni reference type-ləri ilə məhdudlaşdırır. <code>struct</code> isə null ola bilməyən value type-ləri ilə.' },
  { q: 'Ədədlər üçün <code>List&lt;int&gt;</code> köhnə <code>ArrayList</code>-dən niyə sürətlidir?', options: ['Daha az kod istifadə edir', 'int-ləri hər birini object-ə box etmədən birbaşa saxlayır', 'Sıralanıb', 'GPU istifadə edir'], answer: 1, why: 'ArrayList <code>object</code> saxlayırdı, ona görə hər int heap-ə box olunurdu. List&lt;int&gt; adi int array-i saxlayır.' },
  { q: 'Hansı constraint <code>new T()</code> yazmağa imkan verir?', options: ['<code>where T : class</code>', '<code>where T : new()</code>', '<code>where T : struct</code>', 'Heç biri lazım deyil'], answer: 1, why: '<code>new()</code> public parameter-siz constructor tələb edir, ona görə compiler <code>new T()</code>-nin keçərli olduğunu bilir.' },
  { q: '<code>IEnumerable&lt;Animal&gt;</code> gözlənilən yerə <code>List&lt;Dog&gt;</code> ötürmək olarmı?', options: ['Bəli, çünki IEnumerable&lt;out T&gt; kovariantdır', 'Xeyr, heç vaxt', 'Yalnız çevirmə ilə', 'Yalnız Dog struct-dırsa'], answer: 0, why: 'IEnumerable yalnız element verir, ona görə itlər ardıcıllığı təhlükəsiz şəkildə heyvanlar ardıcıllığıdır. <code>List&lt;Animal&gt;</code> isə qəbul etməzdi, çünki ona Cat əlavə etmək olardı.' }
]
</script>

<Stepper title="Bir method, çoxlu tip" :code="code" :steps="steps" />

## Dərinə

### Generic class-lar

```csharp
public class Box<T>
{
    private readonly List<T> _items = new();
    public void Put(T item) => _items.Add(item);
    public T Take(int i) => _items[i];
}

var screws = new Box<int>();
screws.Put(5);
// screws.Put("five");   // compilation xətası
int first = screws.Take(0);   // çevirmə yoxdur
```

Bir neçə tip parameter-i ola bilər: `Dictionary<TKey, TValue>`, `Func<T, TResult>`.

### Daim istifadə edəcəyiniz generic collection-lar

| Tip | Nə üçün |
|---|---|
| `List<T>` | sıralı, böyüyən siyahı |
| `Dictionary<TKey, TValue>` | açara görə sürətli axtarış |
| `HashSet<T>` | təkrarsız elementlər, sürətli "contains" |
| `Queue<T>` / `Stack<T>` | ilk girən ilk çıxır / son girən ilk çıxır |
| `IEnumerable<T>` | "üzərində dövrə vura biləcəyim bir şey" |
| `IReadOnlyList<T>` | çağıranların oxuya bildiyi, amma dəyişə bilmədiyi siyahı |

### Constraint-lər

Constraint-siz `T` ilə yalnız **hər** tip üçün işləyən şeyləri edə bilərsiniz (ötürmək, `ToString` çağırmaq). Constraint-lər daha çox imkan açır:

```csharp
where T : class            // reference type
where T : struct           // null ola bilməyən value type
where T : notnull          // null ola bilməyən istənilən tip
where T : new()            // public parameter-siz constructor-u var
where T : Animal           // Animal-dır və ya ondan törəyib
where T : IComparable<T>   // interface-i reallaşdırır
where T : INumber<T>       // generic riyaziyyat (.NET 7+)
```

Generic riyaziyyat bir method-un bütün ədəd tipləri üçün işləməsinə imkan verir:

```csharp
static T Sum<T>(IEnumerable<T> xs) where T : INumber<T>
{
    T total = T.Zero;
    foreach (var x in xs) total += x;
    return total;
}
```

### .NET generic-ləri necə işlədir

Generic tiplər compile olunmuş IL-də də generic qalır. İcra zamanı JIT bütün reference type-ləri üçün machine code-un **bir ortaq surətini** (onların hamısı sadəcə pointer-dir), hər value type üçün isə **ayrıca, xüsusi surət** yaradır (`List<int>`, `List<double>`). Elə buna görə struct-larla generic-lər əl ilə yazılmış kod qədər sürətlidir.

### Variantlıq: `in` və `out`

```csharp
IEnumerable<Dog> dogs = new List<Dog>();
IEnumerable<Animal> animals = dogs;          // OK: kovariant (out T)

Action<Animal> feedAny = a => {};
Action<Dog> feedDog = feedAny;               // OK: kontravariant (in T)
```

`out T` tipin yalnız T **istehsal etdiyini** bildirir, ona görə daha konkret T təhlükəsizdir. `in T` yalnız T **istehlak etdiyini** bildirir, ona görə daha ümumi T təhlükəsizdir. Variantlıq yalnız interface-lərdə və delegate-lərdə işləyir, `List<T>` kimi class-larda heç vaxt.

### `default(T)`

Naməlum tipin "heç nə"si lazım olanda `default` istifadə edin: reference type-ləri üçün `null`, value type-ləri üçün `0`/`false`.

## Tipik səhvlər

- **Generic-lər əvəzinə `object` və ya `ArrayList` istifadə etmək.** Tip təhlükəsizliyini itirirsiniz və hər dəyəri box edirsiniz.
- **Həddən artıq generic kod.** Yalnız bir tip dəsti ilə istifadə olunan `Processor<TInput, TOutput, TContext, TOptions>` heç bir qazanc olmadan oxunmağı çətinləşdirir.
- **`List<Dog>`-un `List<Animal>` olacağını gözləmək.** Siyahılar variant deyil. `IEnumerable<Animal>` və ya `IReadOnlyList<Animal>` istifadə edin.
- **Constraint-i unudub**, sonra `T` üzərində method çağırmağa və ya onu `<` ilə müqayisə etməyə çalışmaq. Düzgün interface constraint-ini əlavə edin.
- **Generic class-larda static field-lər.** Hər qapalı tip (`Cache<int>`, `Cache<string>`) static field-in **öz** surətini alır.

<Quiz :questions="quiz" />

**Növbəti:** [Delegate-lər, event-lər və lambda-lar →](/data/delegates-events-lambdas)
