# Boxing və allocation-lar

<div class="tldr">
<b>Bir cümlədə</b> <b>Boxing</b> value type-i (məsələn, <code>int</code>) <code>object</code> kimi istifadə etmək üçün onu heap-də yeni object-in içinə bükür; <b>unboxing</b> isə dəyəri geri çıxarıb kopyalayır.
</div>

## Həyatdan bənzətmə

<div class="analogy">

Poçtla tək bir **sikkə** göndərmək istəyirsiniz, amma poçt yalnız **bağlama** qəbul edir. Ona görə sikkəni qutuya qoyur, üzərinə etiket yazırsınız ("içində: int") və göndərirsiniz. Bu, **boxing**-dir. Alan şəxs qutunu açır, etiketə baxır və sikkəni çıxarır. Bu, **unboxing**-dir. Etiketdə "int" yazılıbsa, o isə "long" gözləyirsə, qəbul etmir və siz `InvalidCastException` alırsınız.

</div>

Bir sikkəni qutuya qoymaq problem deyil, amma **milyonlarla** sikkəni qutuya qoymaq vaxt və karton israfıdır. C#-da vaxt memory allocation-ıdır, karton isə GC-nin təmizləməli olduğu garbage-dir.

## İzlə

<script setup>
const code = `int n = 42;
object o = n;      // boxing
n = 7;
int m = (int)o;    // unboxing
long x = (long)o;  // InvalidCastException`

const f = (vars) => [{ frame: 'Main', vars }]
const box = { id: '#1', type: 'Int32 (boxed)', value: '42' }
const steps = [
  { line: 1, text: 'Adi <code>int</code>: 4 bayt, birbaşa stack-dəki variable-ın içində. Heap iştirak etmir.', stack: f([{ name: 'n', type: 'int', value: '42' }]), heap: [] },
  { line: 2, text: '<b>Boxing!</b> <code>object</code> reference type-dir, ona görə heap-dəki nəyəsə ox lazımdır. Runtime <b>yeni object allocate edir</b>, 42-ni onun içinə <b>kopyalayır</b> və oxu <code>o</code>-ya verir. Bu, <b>səssizcə</b> baş verir: heç bir <code>new</code> görmürsünüz.', stack: f([{ name: 'n', type: 'int', value: '42' }, { name: 'o', type: 'object', ref: '#1' }]), heap: [box] },
  { line: 3, text: '<code>n</code>-i dəyişmək qutunu <b>dəyişmir</b>. Qutuda <b>surət</b> var.', stack: f([{ name: 'n', type: 'int', value: '7' }, { name: 'o', type: 'object', ref: '#1' }]), heap: [box] },
  { line: 4, text: '<b>Unboxing:</b> runtime etiketi yoxlayır ("bu, həqiqətən qutuya qoyulmuş <code>int</code>-dirmi?"), sonra dəyəri <code>m</code>-ə geri <b>kopyalayır</b>.', stack: f([{ name: 'n', type: 'int', value: '7' }, { name: 'o', type: 'object', ref: '#1' }, { name: 'm', type: 'int', value: '42' }]), heap: [box] },
  { line: 5, text: 'Qutuya qoyulmuş <b>dəqiq</b> tipə unbox etməlisiniz. Qutuda <code>Int64</code> yox, <code>Int32</code> yazılıb, ona görə bu, <code>InvalidCastException</code> atır. (Həll: <code>(long)(int)o</code>.)', stack: f([{ name: 'n', type: 'int', value: '7' }, { name: 'o', type: 'object', ref: '#1' }, { name: 'm', type: 'int', value: '42' }]), heap: [box] }
]

const quiz = [
  { q: 'Hansı sətir boxing-ə səbəb olur?', options: ['<code>int a = 5;</code>', '<code>object o = 5;</code>', '<code>int b = a + 1;</code>', '<code>var c = 5;</code>'], answer: 1, why: 'Value type-i <code>object</code> variable-ında saxlamaq heap object-i tələb edir, ona görə o, qutuya qoyulur.' },
  { q: 'Niyə <code>List&lt;int&gt;</code> köhnə <code>ArrayList</code>-dən sürətlidir?', options: ['Daha az kod istifadə edir', 'int-ləri boxing olmadan birbaşa saxlayır', 'Sıralanıb', 'GPU-da işləyir'], answer: 1, why: '<code>ArrayList</code> <code>object</code> saxlayır, ona görə hər <code>int</code> qutuya qoyulur. Generic <code>List&lt;int&gt;</code> real int-lər saxlayır.' },
  { q: '<code>object o = 1; double d = (double)o;</code>. Nə baş verir?', options: ['d = 1.0', 'Compilation xətası', 'İcra zamanı InvalidCastException', 'd = 0'], answer: 2, why: 'Qutuda <code>Int32</code> var və yalnız məhz həmin tipə unbox etmək olar.' }
]
</script>

<Stepper :code="code" :steps="steps" />

## Dərinə

### Boxing niyə mövcuddur?

.NET-də **hər şey `object`-dən törəyir**, `int` də daxil olmaqla. Bu **vahid tip sistemi** *istənilən şeyi* qəbul edən method yazmağa imkan verir:

```csharp
void Print(object value) => Console.WriteLine(value.ToString());
Print(42);      // int object parameter-inə sığsın deyə qutuya qoyulur
Print("hi");    // boxing yoxdur, çünki string artıq reference type-dir
```

### Qutuya qoyulmuş object yaddaşda necə görünür

Heap-dəki hər object-in kiçik başlığı var, ona görə qutuya qoyulmuş `int` 4 bayt əvəzinə ~24 bayt tutur (64-bitdə):

```
┌──────────────────┐
│ obyekt başlığı   │  8 bayt  (kilidləmə, hash kodu üçün…)
│ metod cədvəli    │  8 bayt  ("etiket": içində hansı tip var)
│ 42               │  4 bayt  (+ doldurma)
└──────────────────┘
```

### Gizli boxing: harada soxulur

```csharp
ArrayList list = new(); list.Add(1);        // boxed: List<int> istifadə edin
string s = string.Format("{0}", 5);         // boxed (object parameter-i)
IComparable c = 5;                          // boxed: struct-ı interface-ə çevirmək
Enum.HasFlag(...)                           // əvvəllər box edirdi (yeni .NET-də düzəldilib)
```

Müasir C# bunların çoxundan qaçır: **generic-lər** (`List<int>`) və **string interpolation-ı** (`$"{n}"`, xüsusi handler-lərdən istifadə edir) box etmir.

### Onu IL-də görmək

[sharplab.io](https://sharplab.io)-da boxing açıq IL təlimatı kimi görünür:

```
ldc.i4.s 42
box [System.Runtime]System.Int32     // ← budur
```

## Tipik səhvlər

- Generic olmayan collection-lardan (`ArrayList`, `Hashtable`) istifadə etmək. `List<T>` və `Dictionary<TKey,TValue>` istifadə edin.
- Səhv tipə unbox etmək (`int` qutuya qoyulduğu halda `(long)o`).
- Orijinal variable-ı dəyişməyin qutudakı surəti dəyişəcəyini gözləmək.

<Quiz :questions="quiz" />

**Növbəti:** [`Span<T>` və memory →](/performance/span-and-memory)
