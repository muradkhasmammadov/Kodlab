# Sətirlər və mətn

<div class="tldr">
<b>Bir cümlədə</b> <code>string</code> simvolların <b>dəyişməz</b> ardıcıllığıdır: hər "dəyişiklik" <b>tamamilə yeni sətir</b> yaradır, ona görə döngüdə çoxlu dəyişiklik üçün <code>StringBuilder</code> istifadə olunur.
</div>

Demək olar ki, hər proqram mətnlə işləyir: adlar, mesajlar, fayl yolları, JSON. C# sətirlərini istifadə etmək asandır, amma bir detal, **dəyişməzlik**, həm onların təhlükəsizliyini, həm də ən çox rast gəlinən performans tələsini izah edir.

## Həyatdan bənzətmə

<div class="analogy">

Sətir **çap olunmuş etiket** kimidir. Onu oxuya, kopyalaya və ya ondan parça kəsə bilərsiniz, amma üzərindəki hərfi silə bilməzsiniz. Səhvi "düzəltmək" üçün **yeni etiket çap edir** və köhnəsini atırsınız.

`StringBuilder` isə **ağ lövhədir**: eyni lövhədə yazır, silir, əlavə edirsiniz və yalnız iş bitəndə son etiketi bir dəfə çap edirsiniz.

</div>

## İzlə: sətri "dəyişmək"

<script setup>
const code = `string s = "Hi";
string t = s;
s += "!";
Console.WriteLine(t);
Console.WriteLine(s);`

const steps = [
  { line: 1, text: '<b>"Hi"</b> mətni <b>heap</b>-də bir obyektdir. <code>s</code> ona istinad saxlayır. (<code>string</code> istinad tipidir.)', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }], output: [] },
  { line: 2, text: '<code>t = s</code> <b>istinadı</b> kopyalayır. Hər iki dəyişən eyni sətrə işarə edir.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#1' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }], output: [] },
  { line: 3, badge: 'yeni obyekt', text: '<code>s += "!"</code> "Hi"-a <b>toxunmur</b>. Sətirlər heç vaxt dəyişmir, ona görə C# <b>yeni</b> "Hi!" sətri qurur və <code>s</code>-i ona yönəldir.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: [] },
  { line: 4, text: '<code>t</code> hələ də orijinala işarə edir, ona görə <b>Hi</b> çap edir. Sətirlər istinad tipi olsalar da dəyər kimi davranırlar, çünki heç kim onları xəbəriniz olmadan dəyişə bilməz.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: ['Hi'] },
  { line: 5, text: '<code>s</code> <b>Hi!</b> çap edir.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: ['Hi', 'Hi!'] }
]

const sbStages = [
  { title: '+= ilə döngü', text: 'Hər <code>+=</code> <b>indiyə qədərki hər şeyi</b> yeni, bir az daha uzun sətrə kopyalayır. 10 000 dövrədə bu, təxminən 50 milyon simvol kopyalamaq və 10 000 zibil obyekt deməkdir.', sample: 'string s = "";\nfor (int i = 0; i < 10_000; i++)\n    s += i;   // hər dövrədə yeni sətir' },
  { title: 'StringBuilder', text: '<code>StringBuilder</code> böyüyə bilən <b>bufer</b> saxlayır. <code>Append</code> boş yerə yazır və bufer yalnız dolanda böyüyür (iki dəfə).', sample: 'var sb = new StringBuilder();\nfor (int i = 0; i < 10_000; i++)\n    sb.Append(i);' },
  { title: 'Bir dəfə ToString', text: 'Sonda son, dəyişməz sətri almaq üçün <code>ToString()</code>-i <b>bir dəfə</b> çağırırsınız.', sample: 'string result = sb.ToString();' },
  { title: 'Və ya: Join', text: 'Artıq kolleksiyanız varsa, <code>string.Join</code> eyni işi bir çağırışla görür.', sample: 'string csv = string.Join(", ", names);' }
]

const quiz = [
  { q: '<code>string a = "x"; string b = a; a += "y";</code> sonra <code>b</code> nədir?', options: ['"x"', '"xy"', 'null', 'Kompilyasiya olunmur'], answer: 0, why: '<code>a += "y"</code> yeni sətir yaradır və <code>a</code>-nı ona yönəldir. <code>b</code> hələ də toxunulmamış "x"-ə işarə edir.' },
  { q: 'Ayrıca sətirdə <code>name.ToUpper();</code> <code>name</code>-ə nə edir?', options: ['Onu böyük hərflərlə yazır', 'Heç nə: atılan yeni sətir qaytarır', 'İstisna atır', 'Null deyilsə böyük hərflə yazır'], answer: 1, why: 'Sətir metodları heç vaxt orijinalı dəyişmir. Nəticəni saxlamalısınız: <code>name = name.ToUpper();</code>' },
  { q: 'Döngüdə uzun sətir qurmaq üçün ən yaxşısı hansıdır?', options: ['<code>+=</code>', 'Hər dövrədə <code>string.Concat</code>', '<code>StringBuilder</code>', '<code>string.Format</code>'], answer: 2, why: 'StringBuilder hər dövrədə bütün sətri kopyalamaq əvəzinə buferə əlavə edir.' },
  { q: 'İki sətri böyük-kiçik hərfə baxmadan müqayisə etməyin ən etibarlı yolu hansıdır?', options: ['<code>a.ToLower() == b.ToLower()</code>', '<code>string.Equals(a, b, StringComparison.OrdinalIgnoreCase)</code>', '<code>a.CompareTo(b)</code>', '<code>a.Length == b.Length</code>'], answer: 1, why: 'Heç nə ayırmır, null-u idarə edir və mədəniyyət sürprizlərindən (məsələn, türk dilindəki nöqtəsiz ı) qaçır.' }
]
</script>

<Stepper title="Sətirlər heç vaxt dəyişmir" :code="code" :steps="steps" />

## Döngüdə `+=` niyə yavaşdır

<FlowAnim title="Uzun sətir qurmaq" :stages="sbStages" />

## Dərinə

### Sətir yazmaq

```csharp
string name = "Ada";
string a = "Hello, " + name + "!";          // birləşdirmə
string b = $"Hello, {name}!";                // interpolyasiya (tövsiyə olunur)
string c = $"Total: {price:C2}, {pct:P0}";   // format: valyuta, faiz
string path = @"C:\temp\new";                // verbatim: tərs xətt hərfi mənadadır
string json = """
    { "name": "Ada" }
    """;                                     // xam sətir literalı (C# 11)
```

`\n` yeni sətir, `\t` isə tabdır. Adi sətirdə tərs xətt **escape** ardıcıllığını başladır, ona görə `"C:\new"` içində sətir keçidi var. Yollar üçün `@"..."` və ya `\\` istifadə edin.

### Hər gün istifadə edəcəyiniz metodlar

| Metod | Nümunə | Nəticə |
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

Bunların hər biri **yeni sətir qaytarır**. Heç biri orijinalı dəyişmir.

### Simvollar və indekslər

Sətir `0`-dan indekslənən `char`-lar ardıcıllığıdır:

```csharp
string w = "code";
char first = w[0];        // 'c'
char last  = w[^1];       // 'e'  (^1 = sondan birinci)
string mid = w[1..3];     // "od" (aralıq: 1-dən başlayıb 3-ə qədər, 3 daxil deyil)
foreach (char ch in w) { }
```

### Sətirləri müqayisə etmək

`==` istinadı yox, **mətni** müqayisə edir, ona görə `"abc" == "ab" + "c"` `true`-dur. Böyük-kiçik hərfə baxmadan müqayisə üçün hər iki tərəfi kiçik hərflərə çevirmək əvəzinə `StringComparison.OrdinalIgnoreCase` istifadə edin. İstifadəçiyə göstərilən və əlifba sırası ilə düzülən mətn üçün mədəniyyətə həssas müqayisədən (`CurrentCulture`) istifadə edin.

### Interning

Kodunuzdakı eyni sətir **literalları** bir obyekti paylaşır (*intern pool*). Bu, məhz sətirlər dəyişməz olduğu üçün təhlükəsizdir. İcra zamanı qurulan sətirlər avtomatik intern olunmur.

## Tipik səhvlər

- **Qaytarılan dəyərə məhəl qoymamaq.** `s.Trim();` faydalı heç nə etmir. `s = s.Trim();` yazın.
- **Böyük döngülərdə `+=`.** `StringBuilder` və ya `string.Join` istifadə edin.
- **Müqayisə üçün kiçik hərflərə çevirmək.** `a.ToLower() == b.ToLower()` iki sətir ayırır və bəzi dillərdə səhv işləyir. `string.Equals(a, b, StringComparison.OrdinalIgnoreCase)` yazın.
- **null-u unutmaq.** Null sətirdə `s.Length` istisna atır. `string.IsNullOrEmpty(s)` ilə yoxlayın və ya `s?.Length ?? 0` yazın.
- **SQL və ya fayl yollarını `+` ilə qurmaq.** SQL üçün parametrlərdən, yollar üçün `Path.Combine`-dan istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Əsaslar →](/quiz/foundations)
