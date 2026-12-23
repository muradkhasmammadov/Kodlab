# Dəyişənlər, tiplər və null

<div class="tldr">
<b>Bir cümlədə</b> <b>Dəyişən</b> yaddaşda adı olan bir qutudur, onun <b>tipi</b> isə qutuya nə qoymaq olduğunu, qutunun nə qədər böyük olduğunu və onunla nə etmək mümkün olduğunu müəyyən edir.
</div>

## Həyatdan bənzətmə

<div class="analogy">

Etiketli qabları olan bir mətbəx təsəvvür edin: **yumurta qabına** yalnız yumurta qoyulur, **butulkaya** isə yalnız maye tökülür. Yumurta qabına süd tökmək olmaz. C# da eyni cür işləyir: `int` tipli dəyişən yalnız tam ədədləri saxlayır və ora mətn qoymağa çalışsanız, kompilyator sizi dayandırır. Buna **statik tipləşdirmə** deyilir.

</div>

## İzlə

<script setup>
const code = `int age = 25;
double price = 9.99;
bool isOpen = true;
char grade = 'A';
string name = "Ada";
var count = 10;      // kompilyator müəyyən edir: int
age = age + 1;
// age = "old";      // kompilyasiya xətası!`

const main = (vars) => [{ frame: 'Main', vars }]
const v1 = { name: 'age', type: 'int', value: '25' }
const v2 = { name: 'price', type: 'double', value: '9.99' }
const v3 = { name: 'isOpen', type: 'bool', value: 'true' }
const v4 = { name: 'grade', type: 'char', value: "'A'" }
const v5 = { name: 'name', type: 'string', ref: '#1' }
const v6 = { name: 'count', type: 'int', value: '10' }
const s1 = { id: '#1', type: 'string', value: '"Ada"' }

const steps = [
  { line: 1, text: '<code>int</code> = tam ədəd (32 bit = 4 bayt). <code>age</code> qutusu yaradılır və <b>25</b> birbaşa onun içinə yazılır.', stack: main([v1]), heap: [] },
  { line: 2, text: '<code>double</code> = kəsr hissəsi olan ədəd (8 bayt). Pul üçün <code>decimal</code> istifadə edin, çünki <code>double</code>-da kiçik yuvarlaqlaşdırma xətaları ola bilər.', stack: main([v1, v2]), heap: [] },
  { line: 3, text: '<code>bool</code> yalnız <code>true</code> və ya <code>false</code> saxlayır. Bəli/xeyr sualları üçün idealdır.', stack: main([v1, v2, v3]), heap: [] },
  { line: 4, text: '<code>char</code> tək dırnaq içində yazılan <b>bir</b> simvol saxlayır.', stack: main([v1, v2, v3, v4]), heap: [] },
  { line: 5, text: '<code>string</code> fərqlidir! Mətn <b>heap</b>-də yaşayır, dəyişən isə ona yalnız <b>ox (istinad)</b> saxlayır. Bunun səbəbini <a href="../memory/value-vs-reference">Stek, heap və istinadlar</a> dərsində izah edirik.', stack: main([v1, v2, v3, v4, v5]), heap: [s1] },
  { line: 6, text: '<code>var</code> kompilyatora tipi dəyərdən <b>özü müəyyən etməyə</b> imkan verir. <code>count</code> yenə də <code>int</code>-dir və həmişəlik elə qalır. <code>var</code> "istənilən tip" <b>demək deyil</b>.', stack: main([v1, v2, v3, v4, v5, v6]), heap: [s1] },
  { line: 7, text: 'Dəyişənlər <b>dəyərini</b> dəyişə bilər. <code>age</code> 26 olur.', stack: main([{ ...v1, value: '26' }, v2, v3, v4, v5, v6]), heap: [s1] },
  { line: 8, text: 'Amma <b>tipini heç vaxt dəyişə bilməz</b>. <code>int</code> qutusuna sətir qoymaq <b>kompilyasiya zamanı</b>, proqram işə düşməzdən əvvəl xəta verir. Bu, çoxlu səhvi erkən tutur.', stack: main([{ ...v1, value: '26' }, v2, v3, v4, v5, v6]), heap: [s1] }
]

const quiz = [
  { q: '<code>var x = 3.5;</code> sətrində <code>x</code>-in tipi nədir?', options: ['<code>var</code>', '<code>int</code>', '<code>double</code>', 'Sonra dəyişə bilər'], answer: 2, why: '<code>3.5</code> <code>double</code> literalıdır, ona görə kompilyator <code>x</code>-i həmişəlik <code>double</code> edir.' },
  { q: 'Pul üçün hansı tipdən istifadə etməlisiniz?', options: ['<code>float</code>', '<code>double</code>', '<code>decimal</code>', '<code>int</code>'], answer: 2, why: '<code>decimal</code> onluq rəqəmləri dəqiq saxlayır, ona görə 0.1 + 0.2 həqiqətən 0.3-ə bərabərdir.' },
  { q: '<code>int n = "hello";</code> nə vaxt aşkarlanır?', options: ['Kompilyasiya zamanı', 'Sətir icra olunanda', 'Heç vaxt', 'Yalnız Release qurulmasında'], answer: 0, why: 'C# statik tipləşdirilib: kompilyator tipləri proqram işə düşməzdən əvvəl yoxlayır.' },
  { q: '<code>string? name = null;</code> olduqda <code>name?.Length ?? 0</code> nədir?', options: ['<code>null</code>', '<code>0</code>', '<code>NullReferenceException</code> atır', 'Kompilyasiya olunmur'], answer: 1, why: '<code>?.</code> null-da dayanır və <code>null</code> verir, sonra <code>??</code> onu 0 ilə əvəz edir. Heç nə istisna atmır.' }
]
</script>

<Stepper :code="code" :steps="steps" />

## Dərinə

### Ən çox istifadə edəcəyiniz daxili tiplər

| C# açar sözü | .NET tipi | Ölçü | Nümunə | Qeyd |
|---|---|---|---|---|
| `int` | `System.Int32` | 4 bayt | `42` | ≈ ±2,1 milyard |
| `long` | `System.Int64` | 8 bayt | `42L` | çox böyük tam ədədlər |
| `double` | `System.Double` | 8 bayt | `3.14` | sürətli, amma kiçik yuvarlaqlaşdırma xətaları var |
| `decimal` | `System.Decimal` | 16 bayt | `9.99m` | dəqiqdir, pul üçün istifadə edin |
| `bool` | `System.Boolean` | 1 bayt | `true` | |
| `char` | `System.Char` | 2 bayt | `'A'` | bir UTF-16 simvolu |
| `string` | `System.String` | dəyişir | `"hi"` | istinad tipi, dəyişməzdir |

`int` sadəcə `System.Int32`-nin **ləqəbidir** (alias). Bunlar tamamilə eyni şeydir.

### Niyə `double` ilə `0.1 + 0.2 != 0.3`

```csharp
Console.WriteLine(0.1 + 0.2 == 0.3);     // False
Console.WriteLine(0.1m + 0.2m == 0.3m);  // True
```

`double` ədədləri **ikilik** sistemdə saxlayır. 1/3-ü onluq sistemdə dəqiq yazmaq olmadığı kimi (0,3333…), 0,1-i də ikilik sistemdə dəqiq saxlamaq olmur. `decimal` **onluq rəqəmlər** saxlayır, ona görə pul üçün dəqiqdir.

### Daşma: qutu kiçik olanda

```csharp
int big = int.MaxValue;   // 2,147,483,647
big = big + 1;            // -2,147,483,648 (dövrə vurub başa qayıdır!)

checked { big = int.MaxValue + 1; } // bunun əvəzinə OverflowException atır
```

### Standart dəyərlər

Təyin etmədiyiniz sahələr **standart dəyər** alır: `0`, `false`, `'\0'` və ya istinadlar üçün `null`. **Lokal** dəyişənlər isə istifadədən əvvəl mütləq təyin olunmalıdır. Kompilyator buna nəzarət edir.

## Null: "heç bir dəyər yoxdur"

`null` **"bu dəyişən heç nəyə işarə etmir"** deməkdir. Bu, .NET-də ən çox rast gəlinən çökmə səbəbidir: `null` üzərində üzv çağırmaq `NullReferenceException` atır. C# nəyinsə olmaya biləcəyini **əvvəlcədən** bildirmək və bunu təhlükəsiz idarə etmək üçün alətlər verir.

### Null ola bilən dəyər tipləri: `int?`

Adi `int` həmişə ədəd saxlayır. `?` əlavə etsəniz, o, `null` da ola bilər. Bu, "hələ cavab verilməyib" vəziyyəti üçün əlverişlidir:

```csharp
int? age = null;              // Nullable<int>
if (age.HasValue)
    Console.WriteLine(age.Value);
int years = age ?? 0;         // age null-dursa, 0 istifadə et
```

### Null ola bilən istinad tipləri: `string?`

Müasir layihələrdə (`<Nullable>enable</Nullable>`, .NET 6-dan bəri standart olaraq açıqdır) kompilyator null-ları sizin üçün izləyir:

```csharp
string  name     = "Ada";     // heç vaxt null olmayacağına söz verilib
string? nickname = null;      // null ola bilər

Console.WriteLine(nickname.Length);   // xəbərdarlıq: null ola bilər
```

Bu, **yalnız kompilyasiya zamanı yoxlamadır**. İcra zamanı `string` və `string?` eyni tipdir, ona görə xəbərdarlıqları `!` ilə susdurmaq əvəzinə ciddi qəbul edin.

### Null operatorları

| Operator | Adı | Mənası | Nümunə |
|---|---|---|---|
| `?.` | null-şərtli | sol tərəf null-dursa, dayan və `null` ver | `user?.Address?.City` |
| `??` | null-birləşdirmə | sol tərəf null-dursa, sağ tərəfi istifadə et | `name ?? "guest"` |
| `??=` | null-birləşdirmə ilə təyin | yalnız hazırda null-dursa təyin et | `cache ??= Load();` |
| `is null` | null yoxlaması | null-u yoxlamağın ən etibarlı yolu | `if (user is null) return;` |
| `!` | null-bağışlayan | "inan, null deyil" (xəbərdarlığı susdurur) | `nickname!.Length` |

Onlar bir yerdə gözəl işləyir:

```csharp
int length = nickname?.Length ?? 0;   // nickname null-dursa, 0
```

## Tipik səhvlər

- `var`-ı "dinamik" sanmaq. Elə deyil: tip kompilyasiya zamanı müəyyən olunur və dəyişmir.
- Pul üçün `double` və ya `float` istifadə etmək. `decimal` istifadə edin.
- Suffiksi unutmaq: `decimal d = 9.99;` xəta verir. `9.99m` lazımdır.
- Tam ədədləri bölmək: `5 / 2` `2.5` yox, `2`-dir. `5 / 2.0` yazın.
- `null` halını idarə etmək əvəzinə nullable xəbərdarlıqlarını `!` ilə susdurmaq. Xəbərdarlıq haqlı idi və çökmə icra zamanı gələcək.

<Quiz :questions="quiz" />

**Növbəti:** [İdarəetmə axını →](/foundations/control-flow)
