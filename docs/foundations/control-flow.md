# Control flow

<div class="tldr">
<b>Bir cümlədə</b> Control flow <b>hansı sətirlərin, neçə dəfə və hansı ardıcıllıqla işləyəcəyini</b> müəyyən edir: <code>if</code> və <code>switch</code> yol seçir, loop-lar isə yolu təkrarlayır.
</div>

Control flow olmasaydı, proqram hər sətri yuxarıdan aşağı bir dəfə icra edib dayanardı. Hər faydalı proqram qərar verməli ("parol düzdürmü?") və işi təkrarlamalıdır ("bu məktubu hər müştəriyə göndər"). C# bunun üçün iki növ alət verir: **branch-lar** və **loop-lar**.

## Real bənzətmə

<div class="analogy">

**GPS** ilə maşın sürdüyünüzü təsəvvür edin. Hər kəsişmədə o, bəli/xeyr sualı verir ("qabaqdakı yol bağlıdırmı?") və **bir** istiqamət seçir. Bu, **branch-dır** (`if`, `switch`). **Dairəvi yolda** isə çıxışınıza çatana qədər dövrə vurursunuz. Bu, **loop-dur** (`for`, `while`): şərt dayanmağı deyənə qədər eyni şeyi təkrarlayırsınız.

</div>

## İzlə: `if` bir yol seçir

<script setup>
const ifCode = `int temp = 24;

if (temp > 30)
    Console.WriteLine("Hot");
else if (temp > 20)
    Console.WriteLine("Warm");
else
    Console.WriteLine("Cold");

Console.WriteLine("Done");`

const t = (v) => [{ frame: 'Main', vars: [{ name: 'temp', type: 'int', value: v }] }]
const ifSteps = [
  { line: 1, text: '<code>temp</code> variable-ına <b>24</b> yazırıq. Heap-ə baxın: boşdur. <code>int</code> kimi kiçik dəyərlər birbaşa stack-də saxlanılır.', stack: t('24'), output: [] },
  { line: 3, badge: 'temp > 30 → false', text: 'Proqram birinci sualı verir. 24 30-dan böyükdürmü? <b>Xeyr</b>, ona görə bu <code>if</code>-in altındakı sətir <b>buraxılır</b>.', stack: t('24'), output: [] },
  { line: 5, badge: 'temp > 20 → true', text: 'Birinci sual uğursuz olduğu üçün C# <code>else if</code>-i yoxlayır. 24 20-dən böyükdürmü? <b>Bəli.</b>', stack: t('24'), output: [] },
  { line: 6, text: 'Onun sətri işləyir və <b>Warm</b> çap edir.', stack: t('24'), output: ['Warm'] },
  { line: 10, text: 'Bir branch işlədikdən sonra <b>qalan bütün branch-lar buraxılır</b>, sonuncu <code>else</code> da daxil olmaqla. Proqram bütöv <code>if</code> zəncirindən sonrakı ilk sətrə keçir.', stack: t('24'), output: ['Warm', 'Done'] }
]

const loopStages = [
  { title: 'Başlanğıc', text: '<code>int i = 1</code> loop başlamazdan əvvəl <b>bir dəfə</b> işləyir. O, sayğacı yaradır.', sample: 'for (int i = 1; ...; ...)' },
  { title: 'Yoxlama', text: 'Hər dövrədən əvvəl <code>i &lt;= 3</code> şərti yoxlanılır. <b>true</b> olarsa, gövdə işləyir. <b>false</b> olarsa, loop bitir və proqram ondan sonra davam edir.', sample: 'for (...; i <= 3; ...)' },
  { title: 'Gövdə', text: '<code>{ }</code> içindəki kod işləyir. Təkrarlamaq istədiyiniz iş budur.', sample: '{\n    sum += i;\n}' },
  { title: 'Addım', text: '<code>i++</code> hər dövrənin <b>sonunda</b> sayğaca 1 əlavə edir. Sonra loop <b>2-ci addıma</b> qayıdır və yenidən yoxlayır.', sample: 'for (...; ...; i++)' }
]

const loopCode = `int sum = 0;

for (int i = 1; i <= 3; i++)
{
    sum += i;
}

Console.WriteLine(sum);`

const s = (sum, i) => [{ frame: 'Main', vars: i === undefined ? [{ name: 'sum', type: 'int', value: sum }] : [{ name: 'sum', type: 'int', value: sum }, { name: 'i', type: 'int', value: i }] }]
const loopSteps = [
  { line: 1, text: '<code>sum = 0</code> ilə başlayırıq.', stack: s('0'), output: [] },
  { line: 3, badge: 'start', text: 'Loop öz sayğacını yaradır: <code>i = 1</code>.', stack: s('0', '1'), output: [] },
  { line: 3, badge: '1 <= 3 → true', text: 'Yoxlama: 1 ≤ 3-dürmü? Bəli, ona görə gövdə işləyir.', stack: s('0', '1'), output: [] },
  { line: 5, badge: '1-ci dövrə', text: '<code>sum += i</code> <code>sum = sum + i</code> deməkdir, yəni 0 + 1 = <b>1</b>.', stack: s('1', '1'), output: [] },
  { line: 3, badge: 'i++ → 2 · 2 <= 3 → true', text: 'Addım: <code>i</code> 2 olur. Yenidən yoxlama: 2 ≤ 3, ona görə bir dövrə də vururuq.', stack: s('1', '2'), output: [] },
  { line: 5, badge: '2-ci dövrə', text: '1 + 2 = <b>3</b>.', stack: s('3', '2'), output: [] },
  { line: 3, badge: 'i++ → 3 · 3 <= 3 → true', text: '<code>i</code> 3 olur. 3 ≤ 3-dürmü? Bəli, bir dövrə də var.', stack: s('3', '3'), output: [] },
  { line: 5, badge: '3-cü dövrə', text: '3 + 3 = <b>6</b>.', stack: s('6', '3'), output: [] },
  { line: 3, badge: 'i++ → 4 · 4 <= 3 → false', text: '<code>i</code> 4 olur. 4 ≤ 3-dürmü? <b>Xeyr</b>, loop bitir. <code>i</code> yalnız loop daxilində mövcud idi, ona görə yox olur.', stack: s('6'), output: [] },
  { line: 8, text: 'Proqram loop-dan sonra davam edir və <b>6</b> çap edir. Gövdə düz <b>3</b> dəfə işlədi. Bütün loop boyu heap boş qaldı: <code>sum</code> və <code>i</code> stack-də yaşadı, heç bir allocation olmadı.', stack: s('6'), output: ['6'] }
]

const quiz = [
  { q: '<code>int x = 15;</code> olduqda bu nə çap edir?<br><code>if (x > 10) Console.Write("A"); else if (x > 5) Console.Write("B"); else Console.Write("C");</code>', options: ['A', 'B', 'AB', 'C'], answer: 0, why: '15 > 10 doğrudur, ona görə "A" çap olunur və qalan bütün branch-lar buraxılır, 15 > 5 da doğru olsa belə.' },
  { q: '<code>for (int i = 0; i &lt; 5; i++)</code> loop-unun gövdəsi neçə dəfə işləyir?', options: ['4', '5', '6', 'Sonsuz'], answer: 1, why: 'i 0, 1, 2, 3, 4 dəyərlərini alır. i 5 olanda <code>5 &lt; 5</code> yalandır və loop dayanır.' },
  { q: 'Hansı loop gövdəsini <b>ən azı bir dəfə</b> mütləq icra edir?', options: ['<code>for</code>', '<code>while</code>', '<code>do … while</code>', '<code>foreach</code>'], answer: 2, why: '<code>do … while</code> şərti hər dövrənin <b>sonunda</b> yoxlayır, ona görə birinci dövrə həmişə baş verir.' },
  { q: 'Loop daxilində <code>break</code> nə edir?', options: ['Növbəti dövrəyə keçir', 'Loop-dan dərhal çıxır', 'Loop-u yenidən başladır', 'Proqramı bitirir'], answer: 1, why: '<code>break</code> loop-dan çıxır. Növbəti dövrəyə keçən <code>continue</code>-dur.' }
]
</script>

<Stepper title="if / else if / else" :code="ifCode" :steps="ifSteps" />

`if … else if … else` zəncirində həmişə yalnız **bir** branch işləyir: şərti doğru olan **birinci** branch. Ardıcıllıq vacibdir. Əgər əvvəlcə `temp > 20`-ni yoxlasaydınız, 35 dərəcə də "Warm" çap edərdi.

## `for` loop-unun dörd hissəsi

<FlowAnim title="for loop-unun quruluşu" :stages="loopStages" />

## İzlə: loop, dövrə-dövrə

<Stepper title="for loop-u ilə 1 + 2 + 3" :code="loopCode" :steps="loopSteps" />

## Dərinə

### Şərtlər həmişə `bool`-dur

`if ( … )` və ya `while ( … )` içində yazılan hər şey `bool` olmalıdır, yəni `true` və ya `false`. Şərtləri bunlarla qurursunuz:

| Operator | Mənası | Nümunə |
|---|---|---|
| `==` `!=` | bərabərdir / bərabər deyil | `name == "Ada"` |
| `<` `>` `<=` `>=` | müqayisələr | `age >= 18` |
| `&&` | VƏ: hər ikisi doğru olmalıdır | `age >= 18 && hasTicket` |
| `\|\|` | VƏ YA: ən azı biri doğrudur | `isAdmin \|\| isOwner` |
| `!` | DEYİL: true/false-u tərsinə çevirir | `!isEmpty` |

`&&` və `||` **qısa dövrəli** operatorlardır. Cavab bəlli olan kimi dayanırlar:

```csharp
if (user != null && user.IsActive)  // user null-dursa, user.IsActive heç oxunmur
```

Ona görə null yoxlaması **birinci** yazılır.

### `switch`: bir dəyər üçün çoxlu seçim

Bir dəyəri çoxlu variantla müqayisə edəndə `switch` uzun `else if` zəncirindən daha asan oxunur:

```csharp
switch (day)
{
    case "Sat":
    case "Sun":
        Console.WriteLine("Weekend");
        break;                 // switch-dən çıx
    default:
        Console.WriteLine("Weekday");
        break;
}
```

Müasir C#-da həmçinin *dəyər qaytaran* **switch expression** var:

```csharp
string kind = day switch
{
    "Sat" or "Sun" => "Weekend",
    _              => "Weekday"   // _ "qalan hər şey" deməkdir
};
```

### Dörd loop

```csharp
for (int i = 0; i < 3; i++) { }        // neçə dəfə olduğunu bilirsiniz
while (!done) { }                       // şərt doğru olduqca təkrarla; 0 dəfə də işləyə bilər
do { } while (!done);                   // ən azı bir dəfə işləyir, sonda yoxlayır
foreach (var name in names) { }         // collection-ın hər elementini gəz
```

Sadəcə "hər element" lazım olanda `foreach` istifadə edin. O, sərhəddən kənara çıxa bilmir, ona görə "bir artıq/bir əskik" səhvləri olmur.

### `break` və `continue`

```csharp
foreach (var n in numbers)
{
    if (n < 0) continue;   // bunu burax, növbəti dövrəyə keç
    if (n > 100) break;    // bütün loop-u dayandır
    Console.WriteLine(n);
}
```

### Ternar operator

Sadə "ya bu, ya o" **dəyəri** üçün `şərt ? doğruysa : yalansa` yazın:

```csharp
string label = count == 1 ? "item" : "items";
```

## Tipik səhvlər

- **Bir artıq/bir əskik səhvləri.** `for (int i = 0; i <= list.Count; i++)` bir dəfə artıq işləyir və sonuncu dövrədə çökür. Sıfırdan başlayan indekslərlə `<` istifadə edin və ya `foreach` yazın.
- **Sonsuz loop-lar.** `while (x < 10) { Console.WriteLine(x); }` `x`-i heç vaxt dəyişmir, ona görə heç vaxt dayanmır. Hər loop-un çıxışa doğru irəlilədiyinə əmin olun.
- **Fiqurlu mötərizələri buraxmaq.** `{ }` olmadan `if`-ə yalnız **birinci** sətir aiddir. C#-da girinti heç nəyi dəyişmir:
  ```csharp
  if (isAdmin)
      Grant();
      Log();      // girintiyə baxmayaraq HƏMİŞƏ işləyir
  ```
- **Siyahını öz `foreach`-i daxilində dəyişmək.** `List<T>` üzərində loop gedərkən element əlavə etmək və ya silmək `InvalidOperationException` atır. Surət üzərində loop qurun və ya dəyişiklikləri toplayıb sonra tətbiq edin.
- **`else if` yoxlamalarının səhv ardıcıllığı.** Ən konkret şərti birinci yazın.

<Quiz :questions="quiz" />

**Növbəti:** [Method-lar və call stack →](/foundations/methods-and-call-stack)
