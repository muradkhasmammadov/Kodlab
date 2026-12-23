# String-lər və mətn

<div class="tldr">
<b>Bir cümlədə</b> <code>string</code> simvolların <b>immutable</b> ardıcıllığıdır: hər "dəyişiklik" <b>tamamilə yeni string</b> yaradır, ona görə loop-da çoxlu dəyişiklik üçün <code>StringBuilder</code> istifadə olunur.
</div>

Demək olar ki, hər proqram mətnlə işləyir: adlar, mesajlar, fayl yolları, JSON. C# string-lərini istifadə etmək asandır, amma bir detal, **immutability**, həm onların təhlükəsizliyini, həm də ən çox rast gəlinən performans tələsini izah edir.

## Həyatdan bənzətmə

<div class="analogy">

String **çap olunmuş etiket** kimidir. Onu oxuya, kopyalaya və ya ondan parça kəsə bilərsiniz, amma üzərindəki hərfi silə bilməzsiniz. Səhvi "düzəltmək" üçün **yeni etiket çap edir** və köhnəsini atırsınız.

`StringBuilder` isə **ağ lövhədir**: eyni lövhədə yazır, silir, əlavə edirsiniz və yalnız iş bitəndə son etiketi bir dəfə çap edirsiniz.

</div>

## İzlə: string-i "dəyişmək"

<script setup>
const code = `string s = "Hi";
string t = s;
s += "!";
Console.WriteLine(t);
Console.WriteLine(s);`

const steps = [
  { line: 1, text: '<b>"Hi"</b> mətni <b>heap</b>-də bir object-dir. <code>s</code> ona reference saxlayır. (<code>string</code> reference type-dir.)', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }], output: [] },
  { line: 2, text: '<code>t = s</code> <b>reference-i</b> kopyalayır. Hər iki variable eyni string-ə işarə edir.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#1' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }], output: [] },
  { line: 3, badge: 'yeni object', text: '<code>s += "!"</code> "Hi"-a <b>toxunmur</b>. String-lər heç vaxt dəyişmir, ona görə C# <b>yeni</b> "Hi!" string-i qurur və <code>s</code>-i ona yönəldir.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: [] },
  { line: 4, text: '<code>t</code> hələ də orijinala işarə edir, ona görə <b>Hi</b> çap edir. String-lər reference type olsalar da dəyər kimi davranırlar, çünki heç kim onları xəbəriniz olmadan dəyişə bilməz.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: ['Hi'] },
  { line: 5, text: '<code>s</code> <b>Hi!</b> çap edir.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: ['Hi', 'Hi!'] }
]

const sbStages = [
  { title: '+= ilə loop', text: 'Hər <code>+=</code> <b>indiyə qədərki hər şeyi</b> yeni, bir az daha uzun string-ə kopyalayır. 10 000 dövrədə bu, təxminən 50 milyon simvol kopyalamaq və 10 000 garbage object deməkdir.', sample: 'string s = "";\nfor (int i = 0; i < 10_000; i++)\n    s += i;   // hər dövrədə yeni string' },
  { title: 'StringBuilder', text: '<code>StringBuilder</code> böyüyə bilən <b>buffer</b> saxlayır. <code>Append</code> boş yerə yazır və buffer yalnız dolanda böyüyür (iki dəfə).', sample: 'var sb = new StringBuilder();\nfor (int i = 0; i < 10_000; i++)\n    sb.Append(i);' },
  { title: 'Bir dəfə ToString', text: 'Sonda son, immutable string-i almaq üçün <code>ToString()</code>-i <b>bir dəfə</b> çağırırsınız.', sample: 'string result = sb.ToString();' },
  { title: 'Və ya: Join', text: 'Artıq collection-ınız varsa, <code>string.Join</code> eyni işi bir çağırışla görür.', sample: 'string csv = string.Join(", ", names);' }
]

const quiz = [
  { q: '<code>string a = "x"; string b = a; a += "y";</code> sonra <code>b</code> nədir?', options: ['"x"', '"xy"', 'null', 'Compile olunmur'], answer: 0, why: '<code>a += "y"</code> yeni string yaradır və <code>a</code>-nı ona yönəldir. <code>b</code> hələ də toxunulmamış "x"-ə işarə edir.' },
  { q: 'Ayrıca sətirdə <code>name.ToUpper();</code> <code>name</code>-ə nə edir?', options: ['Onu böyük hərflərlə yazır', 'Heç nə: atılan yeni sətir qaytarır', 'Exception atır', 'Null deyilsə böyük hərflə yazır'], answer: 1, why: 'Sətir method-ları heç vaxt orijinalı dəyişmir. Nəticəni saxlamalısınız: <code>name = name.ToUpper();</code>' },
  { q: 'Loop-da uzun string qurmaq üçün ən yaxşısı hansıdır?', options: ['<code>+=</code>', 'Hər dövrədə <code>string.Concat</code>', '<code>StringBuilder</code>', '<code>string.Format</code>'], answer: 2, why: 'StringBuilder hər dövrədə bütün string-i kopyalamaq əvəzinə buffer-ə əlavə edir.' },
  { q: 'İki string-i böyük-kiçik hərfə baxmadan müqayisə etməyin ən etibarlı yolu hansıdır?', options: ['<code>a.ToLower() == b.ToLower()</code>', '<code>string.Equals(a, b, StringComparison.OrdinalIgnoreCase)</code>', '<code>a.CompareTo(b)</code>', '<code>a.Length == b.Length</code>'], answer: 1, why: 'Heç nə allocate etmir, null-u idarə edir və mədəniyyət sürprizlərindən (məsələn, türk dilindəki nöqtəsiz ı) qaçır.' }
]
</script>

<Stepper title="String-lər heç vaxt dəyişmir" :code="code" :steps="steps" />

## Loop-da `+=` niyə yavaşdır

<FlowAnim title="Uzun string qurmaq" :stages="sbStages" />

## Dərinə

### String yazmaq

```csharp
string name = "Ada";
string a = "Hello, " + name + "!";          // birləşdirmə
string b = $"Hello, {name}!";                // interpolation (tövsiyə olunur)
string c = $"Total: {price:C2}, {pct:P0}";   // format: valyuta, faiz
string path = @"C:\temp\new";                // verbatim: tərs xətt hərfi mənadadır
string json = """
    { "name": "Ada" }
    """;                                     // xam string literalı (C# 11)
```

`\n` yeni sətir, `\t` isə tabdır. Adi sətirdə tərs xətt **escape** ardıcıllığını başladır, ona görə `"C:\new"` içində sətir keçidi var. Yollar üçün `@"..."` və ya `\\` istifadə edin.

### Hər gün istifadə edəcəyiniz method-lar

| Method | Nümunə | Nəticə |
|---|---|---|
| `Length` | `"hello".Length` | `5` |
| `ToUpper` / `ToLower` | `"Hi".ToUpper()` | `"HI"` |
| `Trim` | `"  hi  ".Trim()` | `"hi"` |
| `Contains` / `StartsWith` | `"report.pdf".EndsWith(".pdf")` | `true` |
| `IndexOf` | `"banana".IndexOf('n')` | `2` |
| `Substring` | `"banana".Substring(1, 3)` | `"ana"` |
| `Replace` | `"a-b-c".Replace("-", "+")` | `"a+b+c"` |
| `Split` / `Join` | `"a,b".Split(',')` | `["a", "b"]` |
| `IsNullOrWhiteSpace` | `string.IsNullOrWhiteSpace(" ")` | `true` |

Bunların hər biri **yeni string qaytarır**. Heç biri orijinalı dəyişmir.

### Simvollar və indekslər

String `0`-dan indekslənən `char`-lar ardıcıllığıdır:

```csharp
string w = "code";
char first = w[0];        // 'c'
char last  = w[^1];       // 'e'  (^1 = sondan birinci)
string mid = w[1..3];     // "od" (aralıq: 1-dən başlayıb 3-ə qədər, 3 daxil deyil)
foreach (char ch in w) { }
```

### String-ləri müqayisə etmək

`==` reference-i yox, **mətni** müqayisə edir, ona görə `"abc" == "ab" + "c"` `true`-dur. Böyük-kiçik hərfə baxmadan müqayisə üçün hər iki tərəfi kiçik hərflərə çevirmək əvəzinə `StringComparison.OrdinalIgnoreCase` istifadə edin. İstifadəçiyə göstərilən və əlifba sırası ilə düzülən mətn üçün mədəniyyətə həssas müqayisədən (`CurrentCulture`) istifadə edin.

### Interning

Kodunuzdakı eyni string **literalları** bir object-i paylaşır (*intern pool*). Bu, məhz string-lər immutable olduğu üçün təhlükəsizdir. İcra zamanı qurulan string-lər avtomatik intern olunmur.

## Tipik səhvlər

- **Qaytarılan dəyərə məhəl qoymamaq.** `s.Trim();` faydalı heç nə etmir. `s = s.Trim();` yazın.
- **Böyük loop-larda `+=`.** `StringBuilder` və ya `string.Join` istifadə edin.
- **Müqayisə üçün kiçik hərflərə çevirmək.** `a.ToLower() == b.ToLower()` iki string allocate edir və bəzi dillərdə səhv işləyir. `string.Equals(a, b, StringComparison.OrdinalIgnoreCase)` yazın.
- **null-u unutmaq.** Null string-də `s.Length` exception atır. `string.IsNullOrEmpty(s)` ilə yoxlayın və ya `s?.Length ?? 0` yazın.
- **SQL və ya fayl yollarını `+` ilə qurmaq.** SQL üçün parameter-lərdən, yollar üçün `Path.Combine`-dan istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Əsaslar →](/quiz/foundations)
