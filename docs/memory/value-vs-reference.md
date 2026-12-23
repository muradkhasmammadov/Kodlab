# Stek, heap və istinadlar

<div class="tldr">
<b>Bir cümlədə</b> <b>Dəyər tipli</b> dəyişən <b>məlumatın özünü</b> saxlayır; <b>istinad tipli</b> dəyişən isə yalnız başqa yerdə, heap-də olan obyektə işarə edən <b>ünvanı (oxu)</b> saxlayır.
</div>

Bu, **C#-ın ən vacib ideyalarından biridir**. Bunu başa düşən kimi bir çox "qəribə" səhv birdən mənalı olur.

## Həyatdan bənzətmə

<div class="compare">
<div>

### Dəyər tipi = surət
Dostunuza qeydlərinizin **surətini** verirsiniz. O, üzərində cızma-qara edir. **Sizin qeydləriniz dəyişmir**, çünki hər birinizin öz surəti var.

`int`, `double`, `bool`, `char`, `DateTime`, hər `struct`, hər `enum`

</div>
<div>

### İstinad tipi = ev ünvanı
Dostunuza kağıza yazılmış **ev ünvanınızı** verirsiniz. O, ora gedir və qapını qırmızıya boyayır. **İndi sizin qapınız qırmızıdır**, çünki hər ikinizdə *eyni evin* ünvanı var idi.

`class`, `string`, massivlər, `List<T>`, delegatlar, `object`

</div>
</div>

## İzlə: dəyər tipini kopyalamaq

<script setup>
const code1 = `struct Point { public int X; }

var a = new Point { X = 1 };
var b = a;        // surət!
b.X = 99;
Console.WriteLine(a.X);`

const steps1 = [
  { line: 1, text: '<code>Point</code> <b>struct</b>-dır, ona görə <b>dəyər tipidir</b>.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 3, text: '<code>a</code> yaradılır. Onun məlumatı (<code>X = 1</code>) <b>birbaşa dəyişənin içində</b>, stekdə yaşayır. Ox yoxdur və heap-ə heç nə getmir.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }] }], heap: [], output: [] },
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
  { line: 1, text: '<code>Person</code> <b>sinifdir</b>, ona görə <b>istinad tipidir</b>.', stack: pv(), heap: [], output: [] },
  { line: 3, text: '<code>new Person</code> obyekti <b>heap</b>-də yaradır (#1). Stekdəki <code>p1</code> dəyişəni ona yalnız <b>ox</b> saxlayır (eyni rəng = eyni obyekt).', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 4, text: '<code>p2 = p1</code> obyekti yox, <b>yalnız oxu</b> kopyalayır. Hər iki dəyişən indi <b>eyni evə</b> işarə edir.', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 5, text: '<code>p2</code>-nin oxunun arxasınca gedib obyekti dəyişirik…', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }], output: [] },
  { line: 6, text: '…ona görə <code>p1.Name</code> da <b>"Bob"</b>-dur! Həmişə cəmi <b>bir</b> Person var idi.', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }], output: ['Bob'] },
  { line: 7, text: '<code>p1</code>-ə <b>yeni</b> obyekt təyin etmək yalnız <code>p1</code>-in oxunu başqa yerə yönəldir. <code>p2</code> hələ də dəyişməmiş #1-ə işarə edir.', stack: pv({ name: 'p1', type: 'Person', ref: '#2' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: '"Cat"' }] }], output: ['Bob'] }
]

const code3 = `void Rename(Person p)
{
    p.Name = "Zed";       // obyekti dəyişir
    p = new Person();     // yalnız oxun lokal surətini dəyişir
}

var me = new Person { Name = "Ann" };
Rename(me);
Console.WriteLine(me.Name);`

const steps3 = [
  { line: 7, text: 'Person yaradırıq və <code>me</code>-ni ona yönəldirik.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 8, text: '<code>Rename</code> çağırışı <b>yeni stek çərçivəsi</b> əlavə edir. <code>p</code> parametri <b>oxun surətini</b> alır. (C# arqumentləri həmişə <b>dəyərlə</b> ötürür; istinad tipi üçün "dəyər" elə <i>oxun özüdür</i>.)', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 3, text: 'Oxun arxasınca getmək <b>ortaq obyekti</b> dəyişir və çağıran bunu görəcək.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }], output: [] },
  { line: 4, text: '<code>p</code>-ni başqa yerə yönəltmək yalnız oxun <b>lokal surətini</b> dəyişir. <code>me</code>-yə təsir etmir.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#2' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }] }], output: [] },
  { line: 5, text: 'Metod bitir və onun <b>stek çərçivəsi atılır</b>. Artıq heç kim #2-yə işarə etmir, ona görə o, indi <b>zibildir</b>. Zibil yığıcı onu sonra təmizləyəcək.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }], garbage: true }], output: [] },
  { line: 9, text: '<b>"Zed"</b> çap olunur: ox vasitəsilə edilən dəyişiklik qaldı, başqa yerə yönəltmə isə qalmadı.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }], garbage: true }], output: ['Zed'] }
]

const quiz = [
  { q: '<code>int a = 5; int b = a; b = 10;</code>: <code>a</code> nədir?', options: ['5', '10', '0', 'Kompilyasiya xətası'], answer: 0, why: '<code>int</code> dəyər tipidir, ona görə <code>b</code> öz surətini aldı.' },
  { q: '<code>var l1 = new List&lt;int&gt;(); var l2 = l1; l2.Add(1);</code>: <code>l1.Count</code> nədir?', options: ['0', '1', '2', 'İstisna atır'], answer: 1, why: '<code>List</code> sinifdir. Hər iki dəyişən eyni siyahıya işarə edir.' },
  { q: '"Dəyər tipləri həmişə stekdə yaşayır" doğrudurmu?', options: ['Bəli, həmişə', 'Xeyr: onlar konteynerləri harada yaşayırsa, orada yaşayır (məsələn, heap-dəki obyektin içində)', 'Xeyr: həmişə heap-də yaşayırlar', 'Yalnız Release rejimində'], answer: 1, why: 'Sinfin dəyər tipli <b>sahəsi</b> həmin obyektin içində, heap-də yaşayır. "Dəyər" <i>stekdə saxlanılır</i> yox, <i>dəyərlə kopyalanır</i> deməkdir.' },
  { q: 'Bunlardan hansı istinad tipidir?', options: ['<code>DateTime</code>', '<code>int</code>', '<code>string</code>', '<code>bool</code>'], answer: 2, why: '<code>string</code> sinifdir. O, <b>dəyişməz</b> olduğu üçün bir az dəyər kimi davranır: sətir obyektini heç vaxt dəyişə bilməzsiniz, yalnız yenisinə işarə edə bilərsiniz.' }
]
</script>

<Stepper title="struct: kopyalamaq məlumatı kopyalayır" :code="code1" :steps="steps1" />

## İzlə: istinad tipini kopyalamaq

<Stepper title="class: kopyalamaq oxu kopyalayır" :code="code2" :steps="steps2" />

## Metoda ötürmək

Bu, bir çox proqramçını təəccübləndirir:

<Stepper title="Obyekti dəyişmək və oxu başqa yerə yönəltmək" :code="code3" :steps="steps3" />

## Dərinə

### Stek və heap

| | **Stek** | **Heap** |
|---|---|---|
| Orada nə yaşayır | Metod çərçivələri: lokal dəyişənlər, parametrlər, qayıdış ünvanları | `new` ilə yaradılan obyektlər (siniflər üçün), massivlər, sətirlər |
| Sürət | Son dərəcə sürətli: sadəcə göstəricini hərəkət etdirmək | Ayırmaq sürətlidir, amma **zibil yığımı** tələb olunur |
| Ömür | Metod qayıdanda avtomatik azad olunur | Heç nə ona istinad etməyənə qədər yaşayır, sonra GC onu azad edir |
| Ölçü | Kiçik (hər axın üçün ≈1 MB) | Böyük (yaddaşla məhdudlaşır) |

### "Dəyər tipləri stekdə yaşayır" yalnız yarı doğrudur

Qayda belədir: **dəyər tipi konteyneri harada yaşayırsa, orada yaşayır.**

```csharp
class Order
{
    public int Quantity;     // int (dəyər tipi)… amma HEAP-DƏ yaşayır,
}                            // Order obyektinin içində
```

- Lokal `int` → stekdə (metodun çərçivəsində).
- Sinfin `int` sahəsi → həmin obyektin içində, **heap-də**.
- Lambda tərəfindən tutulan və ya `async` metodda istifadə olunan `int` → heap-ə köçürülür.

Əsl fərq **kopyalama semantikasıdır**. Dəyər tipləri **dəyərlə**, istinad tipləri isə **istinadla (oxla)** kopyalanır.

### İstinad əslində nədir

İstinad əsasən **yaddaş ünvanıdır** (64-bitdə 8 bayt). C/C++ göstəricilərindən fərqli olaraq onunla hesab əməliyyatı etmək olmur. GC-yə həmçinin **obyektləri köçürməyə** və onlara olan hər istinadı səssizcə yeniləməyə icazə verilir. Yaddaşı belə sıxlaşdırır.

### `null`

İstinad dəyişəni `null` saxlaya bilər, bu da **"ox yoxdur, heç yerə işarə etmirəm"** deməkdir. Null oxun arxasınca getmək (`p` null olanda `p.Name`) məşhur `NullReferenceException`-ı atır. Adi dəyər tipləri null ola bilməz, amma `int?` (`Nullable<int>`) ola bilər.

### Nə vaxt `struct` yaratmalı

Tip **kiçik** (təxminən 16 bayt və ya az), **dəyişməz** olanda və **tək dəyəri** təmsil edəndə onu `struct` edin: `Point`, `Money`, `Color`, `DateTime`. Qalan hər şey `class` olmalıdır. Böyük struct-lar yavaşdır, çünki hər təyinat hər baytı kopyalayır.

## Tipik səhvlər

- `b = a`-nın **sinif** obyektinin surətini yaratmasını gözləmək. Yaratmır, ona görə hər iki dəyişən bir-birinin dəyişikliklərini görür.
- **Dəyişkən struct** yaradıb dəyişikliklərin niyə "itdiyinə" təəccüblənmək (siz surəti dəyişdiniz).
- "Struct-lar stekdə, siniflər heap-dədir" demək. Əvəzinə "struct-lar kopyalanır, siniflər paylaşılır" deyin.

<Quiz :questions="quiz" />

**Növbəti:** [Zibil yığımı və azad etmə →](/memory/garbage-collection)
