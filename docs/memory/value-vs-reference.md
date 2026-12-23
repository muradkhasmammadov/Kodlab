# Stack, heap və reference-lər

<div class="tldr">
<b>Bir cümlədə</b> <b>Value type-li</b> variable <b>məlumatın özünü</b> saxlayır; <b>reference type-li</b> variable isə yalnız başqa yerdə, heap-də olan object-ə işarə edən <b>ünvanı (oxu)</b> saxlayır.
</div>

Bu, **C#-ın ən vacib ideyalarından biridir**. Bunu başa düşən kimi bir çox "qəribə" səhv birdən mənalı olur.

## Həyatdan bənzətmə

<div class="compare">
<div>

### Value type = surət
Dostunuza qeydlərinizin **surətini** verirsiniz. O, üzərində cızma-qara edir. **Sizin qeydləriniz dəyişmir**, çünki hər birinizin öz surəti var.

`int`, `double`, `bool`, `char`, `DateTime`, hər `struct`, hər `enum`

</div>
<div>

### Reference type = ev ünvanı
Dostunuza kağıza yazılmış **ev ünvanınızı** verirsiniz. O, ora gedir və qapını qırmızıya boyayır. **İndi sizin qapınız qırmızıdır**, çünki hər ikinizdə *eyni evin* ünvanı var idi.

`class`, `string`, array-lər, `List<T>`, delegate-lər, `object`

</div>
</div>

## İzlə: value type-i kopyalamaq

<script setup>
const code1 = `struct Point { public int X; }

var a = new Point { X = 1 };
var b = a;        // surət!
b.X = 99;
Console.WriteLine(a.X);`

const steps1 = [
  { line: 1, text: '<code>Point</code> <b>struct</b>-dır, ona görə <b>value type-dir</b>.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 3, text: '<code>a</code> yaradılır. Onun məlumatı (<code>X = 1</code>) <b>birbaşa variable-ın içində</b>, stack-də yaşayır. Ox yoxdur və heap-ə heç nə getmir.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }] }], heap: [], output: [] },
  { line: 4, text: '<code>b = a</code> <b>bütün məlumatı kopyalayır</b>. İndi iki tamamilə ayrı Point var.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }, { name: 'b', type: 'Point', value: '{ X = 1 }' }] }], heap: [], output: [] },
  { line: 5, text: '<code>b</code>-ni dəyişirik. Yalnız <code>b</code>-nin surəti dəyişir.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }, { name: 'b', type: 'Point', value: '{ X = 99 }' }] }], heap: [], output: [] },
  { line: 6, text: '<code>a.X</code> hələ də <b>1</b>-dir. Surətlər bir-birindən asılı deyil.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }, { name: 'b', type: 'Point', value: '{ X = 99 }' }] }], heap: [], output: ['1'] }
]

const code2 = `class Person { public string Name; }

var p1 = new Person { Name = "Ann" };
var p2 = p1;      // OXU kopyalayır
p2.Name = "Bob";
Console.WriteLine(p1.Name);
p1 = new Person { Name = "Cat" };`

const pv = (a, b) => [{ frame: 'Main', vars: [a, b].filter(Boolean) }]
const steps2 = [
  { line: 1, text: '<code>Person</code> <b>class-dır</b>, ona görə <b>reference type-dir</b>.', stack: pv(), heap: [], output: [] },
  { line: 3, text: '<code>new Person</code> object-i <b>heap</b>-də yaradır (#1). Stack-dəki <code>p1</code> variable-ı ona yalnız <b>ox</b> saxlayır (eyni rəng = eyni object).', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 4, text: '<code>p2 = p1</code> object-i yox, <b>yalnız oxu</b> kopyalayır. Hər iki variable indi <b>eyni evə</b> işarə edir.', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 5, text: '<code>p2</code>-nin oxunun arxasınca gedib object-i dəyişirik…', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }], output: [] },
  { line: 6, text: '…ona görə <code>p1.Name</code> da <b>"Bob"</b>-dur! Həmişə cəmi <b>bir</b> Person var idi.', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }], output: ['Bob'] },
  { line: 7, text: '<code>p1</code>-ə <b>yeni</b> object təyin etmək yalnız <code>p1</code>-in oxunu başqa yerə yönəldir. <code>p2</code> hələ də dəyişməmiş #1-ə işarə edir.', stack: pv({ name: 'p1', type: 'Person', ref: '#2' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: '"Cat"' }] }], output: ['Bob'] }
]

const code3 = `void Rename(Person p)
{
    p.Name = "Zed";       // object-i dəyişir
    p = new Person();     // yalnız oxun lokal surətini dəyişir
}

var me = new Person { Name = "Ann" };
Rename(me);
Console.WriteLine(me.Name);`

const steps3 = [
  { line: 7, text: 'Person yaradırıq və <code>me</code>-ni ona yönəldirik.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 8, text: '<code>Rename</code> çağırışı <b>yeni stack frame</b> əlavə edir. <code>p</code> parameter-i <b>oxun surətini</b> alır. (C# argument-ləri həmişə <b>dəyərlə</b> ötürür; reference type üçün "dəyər" elə <i>oxun özüdür</i>.)', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 3, text: 'Oxun arxasınca getmək <b>ortaq object-i</b> dəyişir və çağıran bunu görəcək.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }], output: [] },
  { line: 4, text: '<code>p</code>-ni başqa yerə yönəltmək yalnız oxun <b>lokal surətini</b> dəyişir. <code>me</code>-yə təsir etmir.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#2' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }] }], output: [] },
  { line: 5, text: 'Method bitir və onun <b>stack frame atılır</b>. Artıq heç kim #2-yə işarə etmir, ona görə o, indi <b>garbage-dir</b>. Garbage collector onu sonra təmizləyəcək.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }], garbage: true }], output: [] },
  { line: 9, text: '<b>"Zed"</b> çap olunur: ox vasitəsilə edilən dəyişiklik qaldı, başqa yerə yönəltmə isə qalmadı.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }], garbage: true }], output: ['Zed'] }
]

const quiz = [
  { q: '<code>int a = 5; int b = a; b = 10;</code>: <code>a</code> nədir?', options: ['5', '10', '0', 'Compilation xətası'], answer: 0, why: '<code>int</code> value type-dir, ona görə <code>b</code> öz surətini aldı.' },
  { q: '<code>var l1 = new List&lt;int&gt;(); var l2 = l1; l2.Add(1);</code>: <code>l1.Count</code> nədir?', options: ['0', '1', '2', 'Exception atır'], answer: 1, why: '<code>List</code> class-dır. Hər iki variable eyni siyahıya işarə edir.' },
  { q: '"Value type-ləri həmişə stack-də yaşayır" doğrudurmu?', options: ['Bəli, həmişə', 'Xeyr: onlar container-ləri harada yaşayırsa, orada yaşayır (məsələn, heap-dəki object-in içində)', 'Xeyr: həmişə heap-də yaşayırlar', 'Yalnız Release rejimində'], answer: 1, why: 'Class-ın value type-li <b>field-i</b> həmin object-in içində, heap-də yaşayır. "Dəyər" <i>stack-də saxlanılır</i> yox, <i>dəyərlə kopyalanır</i> deməkdir.' },
  { q: 'Bunlardan hansı reference type-dir?', options: ['<code>DateTime</code>', '<code>int</code>', '<code>string</code>', '<code>bool</code>'], answer: 2, why: '<code>string</code> class-dır. O, <b>dəyişməz</b> olduğu üçün bir az dəyər kimi davranır: string object-ini heç vaxt dəyişə bilməzsiniz, yalnız yenisinə işarə edə bilərsiniz.' }
]
</script>

<Stepper title="struct: kopyalamaq məlumatı kopyalayır" :code="code1" :steps="steps1" />

## İzlə: reference type-i kopyalamaq

<Stepper title="class: kopyalamaq oxu kopyalayır" :code="code2" :steps="steps2" />

## Method-a ötürmək

Bu, bir çox proqramçını təəccübləndirir:

<Stepper title="Object-i dəyişmək və oxu başqa yerə yönəltmək" :code="code3" :steps="steps3" />

## Dərinə

### Stack və heap

| | **Stack** | **Heap** |
|---|---|---|
| Orada nə yaşayır | Method çərçivələri: lokal variable-lar, parameter-lər, qayıdış ünvanları | `new` ilə yaradılan object-lər (class-lar üçün), array-lər, string-lər |
| Sürət | Son dərəcə sürətli: sadəcə göstəricini hərəkət etdirmək | Allocate etmək sürətlidir, amma **garbage collection** tələb olunur |
| Ömür | Method qayıdanda avtomatik azad olunur | Heç nə ona reference etməyənə qədər yaşayır, sonra GC onu azad edir |
| Ölçü | Kiçik (hər thread üçün ≈1 MB) | Böyük (yaddaşla məhdudlaşır) |

### "Value type-ləri stack-də yaşayır" yalnız yarı doğrudur

Qayda belədir: **value type container-i harada yaşayırsa, orada yaşayır.**

```csharp
class Order
{
    public int Quantity;     // int (value type)… amma HEAP-DƏ yaşayır,
}                            // Order object-inin içində
```

- Lokal `int` → stack-də (method-un çərçivəsində).
- Class-ın `int` field-i → həmin object-in içində, **heap-də**.
- Lambda tərəfindən tutulan və ya `async` method-da istifadə olunan `int` → heap-ə köçürülür.

Əsl fərq **kopyalama semantikasıdır**. Value type-ləri **dəyərlə**, reference type-ləri isə **reference-lə (oxla)** kopyalanır.

### Reference əslində nədir

Reference əsasən **yaddaş ünvanıdır** (64-bitdə 8 bayt). C/C++ göstəricilərindən fərqli olaraq onunla hesab əməliyyatı etmək olmur. GC-yə həmçinin **object-ləri köçürməyə** və onlara olan hər reference-i səssizcə yeniləməyə icazə verilir. Yaddaşı belə sıxlaşdırır.

### `null`

Reference variable-ı `null` saxlaya bilər, bu da **"ox yoxdur, heç yerə işarə etmirəm"** deməkdir. Null oxun arxasınca getmək (`p` null olanda `p.Name`) məşhur `NullReferenceException`-ı atır. Adi value type-ləri null ola bilməz, amma `int?` (`Nullable<int>`) ola bilər.

### Nə vaxt `struct` yaratmalı

Tip **kiçik** (təxminən 16 bayt və ya az), **dəyişməz** olanda və **tək dəyəri** təmsil edəndə onu `struct` edin: `Point`, `Money`, `Color`, `DateTime`. Qalan hər şey `class` olmalıdır. Böyük struct-lar yavaşdır, çünki hər təyinat hər baytı kopyalayır.

## Tipik səhvlər

- `b = a`-nın **class** object-inin surətini yaratmasını gözləmək. Yaratmır, ona görə hər iki variable bir-birinin dəyişikliklərini görür.
- **Dəyişkən struct** yaradıb dəyişikliklərin niyə "itdiyinə" təəccüblənmək (siz surəti dəyişdiniz).
- "Struct-lar stack-də, class-lar heap-dədir" demək. Əvəzinə "struct-lar kopyalanır, class-lar paylaşılır" deyin.

<Quiz :questions="quiz" />

**Növbəti:** [Garbage collection və Dispose →](/memory/garbage-collection)
