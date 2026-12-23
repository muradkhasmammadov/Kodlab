# Record-lar, struct-lar və enum-lar

<div class="tldr">
<b>Bir cümlədə</b> Məzmunu eyni olanda bərabər sayılan məlumat üçün <b>record</b>, ədədlər kimi kopyalanan kiçik dəyərlər üçün <b>struct</b>, sabit adlı seçimlər dəsti üçün isə <b>enum</b> istifadə edin.
</div>

Class-lar standart seçimdir, amma C#-da hər biri konkret iş üçün yaradılmış daha üç tip növü var. Düzgün olanı seçmək niyyətinizi aydın edir və xeyli əl ilə yazılan kodu aradan qaldırır.

## Həyatdan bənzətmə

<div class="analogy">

- **Record** **əskinasın dəyəri** kimidir: iki 10 manatlıq əskinas ayrı kağız parçaları olsa da, praktik baxımdan "eynidir".
- **Struct** **yapışqanlı kağıza yazılmış ədəd** kimidir: onu kiməsə vermək ona surət vermək deməkdir.
- **Enum** **svetofordur**: o, yalnız Qırmızı, Sarı və ya Yaşıl ola bilər, heç vaxt "Bənövşəyi" və ya 42 yox.

</div>

## İzlə: class və record bərabərliyi

<script setup>
const code = `class PointC { public int X, Y; }
record PointR(int X, int Y);

var c1 = new PointC { X = 1, Y = 2 };
var c2 = new PointC { X = 1, Y = 2 };
Console.WriteLine(c1 == c2);

var r1 = new PointR(1, 2);
var r2 = new PointR(1, 2);
Console.WriteLine(r1 == r2);

var r3 = r1 with { Y = 9 };
Console.WriteLine(r3);`

const pc = (id) => ({ id, type: 'PointC', fields: [{ name: 'X', value: '1' }, { name: 'Y', value: '2' }] })
const pr = (id, y = '2') => ({ id, type: 'PointR', fields: [{ name: 'X', value: '1' }, { name: 'Y', value: y }] })
const v = (...xs) => [{ frame: 'Main', vars: xs }]
const C = [{ name: 'c1', type: 'PointC', ref: '#1' }, { name: 'c2', type: 'PointC', ref: '#2' }]
const R = [{ name: 'r1', type: 'PointR', ref: '#3' }, { name: 'r2', type: 'PointR', ref: '#4' }]
const steps = [
  { line: 5, text: 'Eyni məlumatlı iki <b>class</b> object-i. Onlar heap-də iki ayrı object-dir.', stack: v(...C), heap: [pc('#1'), pc('#2')], output: [] },
  { line: 6, badge: 'reference bərabərliyi', text: 'Class üçün <code>==</code> "bu <b>eyni object-dirmi</b>?" soruşur. #1 və #2 fərqlidir, ona görə: <b>False</b>.', stack: v(...C), heap: [pc('#1'), pc('#2')], output: ['False'] },
  { line: 9, text: 'Eyni məlumatlı iki <b>record</b> object-i. Yenə də heap-də iki object.', stack: v(...C, ...R), heap: [pc('#1'), pc('#2'), pr('#3'), pr('#4')], output: ['False'] },
  { line: 10, badge: 'dəyər bərabərliyi', text: 'Record üçün compiler <b>hər property-ni</b> müqayisə edən <code>==</code> yaradıb. X və Y üst-üstə düşür, ona görə: <b>True</b>.', stack: v(...C, ...R), heap: [pc('#1'), pc('#2'), pr('#3'), pr('#4')], output: ['False', 'True'] },
  { line: 12, badge: 'dağıtmayan surət', text: '<code>with</code> Y-i dəyişdirilmiş r1-in <b>surətini</b> yaradır. r1-in özünə toxunulmur: record-lar standart olaraq immutable-dır.', stack: v(...C, ...R, { name: 'r3', type: 'PointR', ref: '#5' }), heap: [pc('#1'), pc('#2'), pr('#3'), pr('#4'), pr('#5', '9')], output: ['False', 'True'] },
  { line: 13, text: 'Record-lar həmçinin pulsuz olaraq oxunaqlı <code>ToString()</code> alır.', stack: v(...C, ...R, { name: 'r3', type: 'PointR', ref: '#5' }), heap: [pc('#1'), pc('#2'), pr('#3'), pr('#4'), pr('#5', '9')], output: ['False', 'True', 'PointR { X = 1, Y = 9 }'] }
]

const quiz = [
  { q: '<code>record Money(decimal Amount, string Currency);</code> <code>new Money(5, "EUR") == new Money(5, "EUR")</code> nədir?', options: ['True', 'False', 'Compilation xətası', 'Runtime-dan asılıdır'], answer: 0, why: 'Record-lar dəyərə görə müqayisə olunur: eyni tip və bərabər property-lər bərabərlik deməkdir.' },
  { q: '<code>var b = a with { Name = "Bo" };</code> <code>a</code>-ya nə edir?', options: ['Onun Name-ini dəyişir', 'Heç nə: dəyişdirilmiş surət yaradır', 'Onu silir', 'a və b-ni eyni object edir'], answer: 1, why: '<code>with</code> dağıtmır. Bütün property-ləri kopyalayır, sonra dəyişikliklərinizi surətə tətbiq edir.' },
  { q: '<code>struct</code> üçün ən uyğun hansıdır?', options: ['20 property-li Customer', '2D nöqtə və ya temperatur kimi kiçik, immutable dəyər', 'Inheritance tələb edən istənilən şey', 'Service class-ı'], answer: 1, why: 'Struct-lar hər təyinatda kopyalanır, ona görə ədədlər kimi davranan kiçik dəyərlərə (təxminən 16 bayt və ya az) uyğundur.' },
  { q: '<code>enum Color { Red, Green, Blue }</code>. <code>(int)Color.Blue</code> nədir?', options: ['0', '1', '2', '3'], answer: 2, why: 'Dəyərləri özünüz verməsəniz, enum member-ləri 0-dan nömrələnir.' }
]
</script>

<Stepper title="Class bərabərliyi və record bərabərliyi" :code="code" :steps="steps" />

## Dərinə

### Record-lar

```csharp
public record Person(string Name, int Age);          // mövqeli record (class-dır)

var p = new Person("Ada", 36);
var (name, age) = p;                                  // pulsuz dekonstruksiya
var older = p with { Age = 37 };
```

Bir sətir sizə bunları verir: constructor, `init`-only property-lər, dəyərə əsaslanan `Equals`/`==`/`GetHashCode`, `ToString`, dekonstruksiya və `with`. Record-lar **DTO-lar, API mesajları, event-lər və dəyər object-ləri** üçün idealdır.

Yenə də member-lər əlavə edə bilərsiniz, value type-li record lazımdırsa, `record struct` istifadə edin:

```csharp
public record Order(int Id, IReadOnlyList<Line> Lines)
{
    public decimal Total => Lines.Sum(l => l.Price);
}
public readonly record struct Coordinate(double Lat, double Lng);
```

### Struct-lar

```csharp
public readonly struct Temperature(double celsius)
{
    public double Celsius { get; } = celsius;
    public double Fahrenheit => Celsius * 9 / 5 + 32;
}
```

- **Value type:** məlumat birbaşa variable-ın içində yaşayır (stack-də və ya onu saxlayan object-in daxilində). Təyinat onu **kopyalayır**. Bax: [Stack, heap və reference-lər](/memory/value-vs-reference).
- **Inheritance yoxdur** (amma interface-lər reallaşdıra bilər).
- Həmişə bütün field-ləri sıfır olan standart dəyəri var: `default(Temperature)`.
- Heç kim təsadüfən surəti dəyişməsin deyə onları `readonly` qeyd edin.

Tip **kiçik** (təxminən 16 bayt və ya az), **immutable** və məntiqi olaraq **tək dəyər** olanda struct seçin. `int`, `DateTime`, `Guid` və `decimal` hamısı struct-dır.

### Enum-lar

```csharp
public enum OrderStatus { Pending, Paid, Shipped, Cancelled }

var s = OrderStatus.Paid;
if (s == OrderStatus.Shipped) { }
string text = s.ToString();                       // "Paid"
var parsed = Enum.Parse<OrderStatus>("Shipped");
```

Enum sadəcə **adlı tam ədəddir**, ona görə icra zamanı heç bir xərci yoxdur və `"shiped"` kimi yazı səhvlərinin qarşısını alır.

Kombinasiyalar üçün ikinin qüvvətləri ilə **bayraqlardan** (flags) istifadə edin:

```csharp
[Flags]
public enum Permission { None = 0, Read = 1, Write = 2, Delete = 4 }

var p = Permission.Read | Permission.Write;
bool canWrite = p.HasFlag(Permission.Write);    // true
```

### Tez seçim

| İstəyirsiniz... | İstifadə edin |
|---|---|
| Kimliyi və davranışı olan varlıq (Customer, Order) | `class` |
| Dəyərə görə müqayisə olunan immutable məlumat (DTO, event, Money) | `record` |
| Ədəd kimi kopyalanan kiçik dəyər (Point, Temperature) | `readonly struct` və ya `readonly record struct` |
| Sabit seçimlər dəstindən biri | `enum` |

## Tipik səhvlər

- **Böyük və ya dəyişkən struct-lar.** Böyük struct-ları kopyalamaq yavaşdır, birini dəyişmək isə çox vaxt orijinalı yox, **surəti** dəyişir (elə buna görə `list[0].X = 5` heç compile olunmur).
- **Dəyişkən collection-lı record-lar.** `record Cart(List<Item> Items)` daxildən yenə də dəyişkəndir və bərabərlik siyahının məzmununu yox, **reference-ini** müqayisə edir.
- **Varlıqlar üçün record istifadə etmək.** Eyni adlı iki müştəri eyni müştəri deyil. Varlıqların kimliyi var, ona görə class istifadə edin.
- **Enum dəyərlərinə kor-koranə etibar etmək.** `(OrderStatus)42` compile olunur. Dəyərlər kənardan gələndə `Enum.IsDefined` ilə yoxlayın.
- **Enum adlarını verilənlər bazasında saxlayıb sonra member-in adını dəyişmək.** Adı dəyişmək köhnə məlumatı sındırır. Ədədi saxlayın və ya heç vaxt adı dəyişməyin.

<Quiz :questions="quiz" />

**Növbəti:** [Static member-lər və extension method-lar →](/oop/static-and-extension-methods)
