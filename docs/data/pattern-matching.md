# Pattern matching

<div class="tldr">
<b>Bir cümlədə</b> Pattern matching dəyərin <b>tipini, formasını və məzmununu</b> bir oxunaqlı ifadədə yoxlamağa və eyni anda lazım olan hissələri çıxarmağa imkan verir.
</div>

Köhnə üslubda kod tipi yoxlayır, çevirir, sonra iç-içə `if`-lərdə property-ləri bir-bir yoxlayır. Pattern-lər isə **məlumatın necə görünməli olduğunu** təsvir etməyə imkan verir, yoxlamanı, çevirməni və çıxarmanı C# sizin yerinizə edir. Switch expression-ləri ilə birlikdə uzun qərar kodunu cədvəl kimi oxunan bir şeyə çevirir.

## Real bənzətmə

<div class="analogy">

**Sikkə çeşidləyən maşını** düşünün. Hər sikkə müxtəlif ölçülü dəliklərin yanından enişlə yuvarlanır. Sikkə **sığdığı ilk dəlikdən** düşür və düzgün qaba gedir. Hər sikkəni əllə ölçmürsünüz: çeşidləməni formalar edir.

Switch expression həmin enişdir. Hər qol bir dəlikdir, ilk uyğun gələn pattern qalib gəlir, `_` isə sonda qalan hər şey üçün qabdır.

</div>

## İzlə: switch expression, qol-qol

<script setup>
const code = `object[] items = { 0, 42, -3, "hi", null };

foreach (var x in items)
    Console.WriteLine(Describe(x));

static string Describe(object? x) => x switch
{
    null           => "nothing",
    0              => "zero",
    int n when n > 0 => $"positive {n}",
    int n          => $"negative {n}",
    string { Length: < 5 } s => $"short text '{s}'",
    _              => "something else"
};`

// Memory: the ints inside object[] are boxed, each one a small object on the heap.
const R = { '0': '#2', '42': '#3', '-3': '#4', '"hi"': '#5' }
const xv = (x) => (R[x] ? { name: 'x', type: 'object', ref: R[x] } : { name: 'x', type: 'object', value: x })
const D = (x, extra = []) => [{ frame: 'Main', vars: [{ name: 'items', type: 'object[]', ref: '#1' }, xv(x)] }, { frame: 'Describe', vars: [xv(x), ...extra] }]
const H = [{ id: '#1', type: 'object[]', fields: [{ name: '[0]', ref: '#2' }, { name: '[1]', ref: '#3' }, { name: '[2]', ref: '#4' }, { name: '[3]', ref: '#5' }, { name: '[4]', value: 'null' }] }, { id: '#2', type: 'boxed int', value: '0' }, { id: '#3', type: 'boxed int', value: '42' }, { id: '#4', type: 'boxed int', value: '-3' }, { id: '#5', type: 'string', value: '"hi"' }]
const steps = [
  { line: 9, badge: 'x = 0', text: '<code>null</code>-dur? Xeyr. Sabit <code>0</code>-dır? <b>Bəli</b>, ona görə ilk uyğun qol qalib gəlir: "zero".', stack: D('0'), heap: H, output: ['zero'] },
  { line: 10, badge: 'x = 42', text: 'Null deyil, 0 deyil. <code>int n when n &gt; 0</code>: bu, int-<b>dir</b>, ona görə <code>n</code>-ə kopyalanır və <code>when</code> şərti 42 &gt; 0 ödənir. Heap-ə baxın: <code>object[]</code>-dəki hər int <b>boxing</b> olunub, yəni heap-də ayrıca kiçik object-dir. <code>int n</code> pattern-i dəyəri yenidən stack-ə kopyalayır (unboxing).', stack: D('42', [{ name: 'n', type: 'int', value: '42' }]), heap: H, output: ['zero', 'positive 42'] },
  { line: 11, badge: 'x = -3', text: 'Bu, int-dir, amma şərt ödənmir (-3 &gt; 0 deyil), ona görə həmin qol buraxılır. Növbəti qol, <code>int n</code>, istənilən int-ə uyğun gəlir.', stack: D('-3', [{ name: 'n', type: 'int', value: '-3' }]), heap: H, output: ['zero', 'positive 42', 'negative -3'] },
  { line: 12, badge: 'x = "hi"', text: '<b>Property pattern-i</b>: bu, <i>Length-i 5-dən az olan</i> string-dirmi? Bəli, və o, <code>string</code> kimi <code>s</code>-ə bağlanır. Çevirmə lazım deyil.', stack: D('"hi"', [{ name: 's', type: 'string', ref: '#5' }]), heap: H, output: ['zero', 'positive 42', 'negative -3', "short text 'hi'"] },
  { line: 8, badge: 'x = null', text: 'Null-u ən birinci qol tutur. Ardıcıllıq vacibdir: konkret pattern-lər əvvəl, hər şeyi tutan <code>_</code> isə sonda gəlir. Qola heç vaxt çatmaq mümkün deyilsə, compiler xəbərdarlıq edir. <code>null</code> heç bir object-ə işarə etmir, ona görə heap-də ona uyğun object yoxdur.', stack: D('null'), heap: H, output: ['zero', 'positive 42', 'negative -3', "short text 'hi'", 'nothing'] }
]

const quiz = [
  { q: '<code>if (shape is Circle c)</code> nə edir?', options: ['Yeni Circle yaradır', 'Tipi yoxlayır və uyğun gələrsə, sizə tipli <code>c</code> variable-ı verir', 'Çevirir və uğursuz olsa exception atır', 'Reference-ləri müqayisə edir'], answer: 1, why: 'Elan pattern-i yoxlama və çevirməni bir addımda edir. <code>c</code> yalnız yoxlamanın uğurlu olduğu yerdə mütləq təyin olunub.' },
  { q: 'Switch expression-də <code>_</code> nədir?', options: ['Xəta', 'Discard pattern-i: hər şeyə uyğun gəlir', 'Yalnız null-a uyğun gəlir', 'Əvvəlki dəyər'], answer: 1, why: '<code>_</code> hər şeyi tutan qoldur. Onsuz uyğun gəlməyən dəyər <code>SwitchExpressionException</code> atır.' },
  { q: 'Sifarişin statusunun Paid və cəminin 100-dən çox olduğunu hansı pattern yoxlayır?', options: ['<code>order is Paid and > 100</code>', '<code>order is { Status: Status.Paid, Total: > 100 }</code>', '<code>order == { Paid, 100 }</code>', '<code>order switch Paid</code>'], answer: 1, why: 'Property pattern-ləri iç-içə yazılır: hər property öz alt pattern-ini alır.' },
  { q: 'Niyə <code>x == null</code> əvəzinə <code>x is null</code> üstündür?', options: ['Daha qısadır', 'Yüklənmiş == operatoru onu dəyişə bilməz', 'int-lərdə işləyir', 'Heç bir fərq yoxdur'], answer: 1, why: '<code>is null</code> tip <code>==</code>-ni yükləsə belə həmişə real null yoxlaması deməkdir.' }
]
</script>

<Stepper title="İlk uyğun qol qalib gəlir" :code="code" :steps="steps" />

## Dərinə

### Pattern-lər qutusu

| Pattern | Misal | Nə vaxt uyğun gəlir... |
|---|---|---|
| sabit | `0`, `"yes"`, `null` | dəyər sabitə bərabərdir |
| tip / elan | `int n`, `Circle c` | dəyər həmin tipdəndir (və onu bağlayır) |
| münasibət | `> 100`, `<= 0` | müqayisə doğrudur |
| məntiqi | `>= 1 and <= 9`, `not null`, `"a" or "b"` | birləşdirilmiş pattern-lər doğrudur |
| property | `{ Length: > 0 }` | property-lər öz alt pattern-lərinə uyğun gəlir |
| mövqeli | `(0, 0)` | dekonstruksiya olunmuş hissələr uyğun gəlir |
| siyahı | `[1, 2, ..]`, `[var first, .., var last]` | elementlər uyğun gəlir (C# 11) |
| var | `var x` | həmişə, və dəyəri bağlayır |
| discard | `_` | həmişə |

### `if` daxilində `is` pattern-ləri

```csharp
if (input is string { Length: > 0 } text)
    Console.WriteLine(text.Trim());

if (age is >= 13 and <= 19) Console.WriteLine("teen");

if (user is not null) { }
```

### Biznes qaydaları üçün switch expression-ləri

```csharp
decimal Shipping(Order o) => o switch
{
    { Total: >= 100 }                    => 0m,
    { Country: "AZ", Express: true }     => 15m,
    { Country: "AZ" }                    => 5m,
    { Express: true }                    => 30m,
    _                                    => 12m
};
```

Bu, kod kimi yazılmış qiymət cədvəlidir. Oxumaq və nəzərdən keçirmək asandır, compiler isə hər qolu yoxlayır.

### Tuple-lar və mövqeli pattern-lər

```csharp
string Winner(Move a, Move b) => (a, b) switch
{
    (Move.Rock, Move.Scissors) or (Move.Paper, Move.Rock) or (Move.Scissors, Move.Paper) => "A",
    var (x, y) when x == y => "draw",
    _ => "B"
};
```

### Siyahı pattern-ləri

```csharp
string Describe(int[] xs) => xs switch
{
    []                  => "empty",
    [var only]          => $"one item: {only}",
    [var first, .., var last] => $"{first} ... {last}"
};
```

### Tamlıq

Switch expression mümkün hər girişi əhatə etmədikdə (məsələn, `null` qolu yoxdursa və ya unutduğunuz enum dəyəri varsa) compiler xəbərdarlıq edir. Bu xəbərdarlığa xəta kimi yanaşın: bu, compiler-in hələ baş verməmiş səhv barədə sizə xəbər verməsidir.

## Tipik səhvlər

- **Qolların səhv ardıcıllığı.** `int n => ...`-ni `int n when n > 0 => ...`-dən əvvəl yazmaq ikinci qolu əlçatmaz edir. Konkret qolları əvvələ qoyun.
- **Hər şeyi tutan qol yoxdur.** Uyğun gəlməyən dəyər icra zamanı `SwitchExpressionException` atır. `_` əlavə edin (və ya hər halı əhatə edin).
- **Polymorphism-in əvəzinə pattern-lər.** Hər yeni tiplə böyüyən 12 subclass üzərində switch davranışın virtual method olmalı olduğuna işarədir.
- **Həddən artıq iç-içə pattern-lər.** Tək pattern üç səviyyə fiqurlu mötərizə tələb edirsə, onu bölün və ya şərtə adlı method verin.
- **`and` və `&&`.** Pattern-lərin içində `and`/`or`/`not` ilə birləşdirirsiniz. `&&` və `||` adi məntiqi ifadələr üçündür.

<Quiz :questions="quiz" />

**Növbəti:** [Iterator-lar və yield →](/data/iterators-and-yield)
