# Static member-lər və extension method-lar

<div class="tldr">
<b>Bir cümlədə</b> <b>Static</b> member bir object-ə yox, <b>tipin özünə</b> aiddir və hamı tərəfindən paylaşılır; <b>extension method-u</b> isə sahibi olmadığınız tip üzərində instance method-u <i>kimi</i> çağıra biləcəyiniz static method-dur.
</div>

Hər şey konkret object-ə aid deyil. `Math.Sqrt`-ə "bir Math" lazım deyil. Neçə sifariş yaradıldığını sayan sayğac hər sifariş üçün ayrı deyil, ortaqdır. `static` məhz bunun üçündür. Extension method-ları isə `static` üzərində qurulur və `"hello".Shout()` kimi köməkçilər əlavə etməyə imkan verir. LINQ-in işləməsinin sirri də budur.

## Həyatdan bənzətmə

<div class="analogy">

Ofisdə hər işçinin **öz masası** var (instance field-ləri): öz stepleri, öz qeydləri. Ofisin dəhlizində isə **bir ortaq printer** var (static member). Onun sahibi yoxdur, hamı eyni printerdən istifadə edir və kimsə kağızı qurtarırsa, hamı üçün qurtarır.

Extension method-u **taxılan aksesuardır**: telefonunuzu yenidən qura bilməzsiniz, amma ona linza taxıb elə istifadə edə bilərsiniz ki, sanki telefonda həmişə olub.

</div>

## İzlə: instance və static məlumat

<script setup>
const code = `class Ticket
{
    public static int Issued;      // bütün tip üçün bir dənə
    public int Number;             // hər object üçün bir dənə

    public Ticket()
    {
        Issued++;
        Number = Issued;
    }
}

var a = new Ticket();
var b = new Ticket();
Console.WriteLine($"{a.Number} {b.Number} {Ticket.Issued}");`

const S = (n) => ({ id: 'static', type: 'Ticket (static-lər)', fields: [{ name: 'Issued', value: n }] })
const T = (id, n) => ({ id, type: 'Ticket', fields: [{ name: 'Number', value: n }] })
const steps = [
  { line: 3, text: 'Static field-lər <b>hər tip üçün bir dəfə</b>, tip ilk dəfə istifadə olunanda hazırlanan xüsusi field-də yaşayır. <code>Issued</code> 0-dan başlayır.', stack: [{ frame: 'Main', vars: [] }], heap: [S('0')], output: [] },
  { line: 8, text: 'Birinci Ticket yaradılır. Onun constructor-u <b>ortaq</b> sayğacı artırır: 0 → 1.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Ticket', vars: [{ name: 'this', ref: '#1' }] }], heap: [S('1'), T('#1', '0')], output: [] },
  { line: 9, text: 'Sayğacı <b>öz</b> <code>Number</code> field-inə kopyalayır.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }] }], heap: [S('1'), T('#1', '1')], output: [] },
  { line: 13, text: 'İkinci Ticket <b>eyni</b> sayğacı 2-yə qaldırır və öz Number-ində 2 saxlayır.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }, { name: 'b', type: 'Ticket', ref: '#2' }] }], heap: [S('2'), T('#1', '1'), T('#2', '2')], output: [] },
  { line: 14, text: 'Instance məlumatına object vasitəsilə (<code>a.Number</code>), static məlumata isə tip adı vasitəsilə (<code>Ticket.Issued</code>) çatırıq.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }, { name: 'b', type: 'Ticket', ref: '#2' }] }], heap: [S('2'), T('#1', '1'), T('#2', '2')], output: ['1 2 2'] }
]

const extStages = [
  { title: 'Siz yazırsınız', text: '<b>Static class-da</b> birinci parameter-inin qarşısında <code>this</code> olan <b>static</b> method.', sample: 'public static class StringExtensions\n{\n    public static string Shout(this string s)\n        => s.ToUpper() + "!";\n}' },
  { title: 'Siz çağırırsınız', text: 'Namespace import olunandan sonra elə görünür ki, <code>string</code>-in həmişə <code>Shout</code> method-u olub.', sample: 'string msg = "hello".Shout();   // "HELLO!"' },
  { title: 'Compiler yenidən yazır', text: 'Compiler çağırışı sadəcə adi static çağırışa çevirir. <code>string</code>-ə heç nə əlavə olunmur və heç bir private məlumata çatmaq olmur.', sample: 'string msg = StringExtensions.Shout("hello");' },
  { title: 'LINQ', text: '<code>Where</code>, <code>Select</code>, <code>OrderBy</code> və digərləri hamısı <code>IEnumerable&lt;T&gt;</code> üzərində extension method-larıdır. Hər collection onları belə "alır".', sample: 'numbers.Where(n => n > 2)\n// əslində\nEnumerable.Where(numbers, n => n > 2)' }
]

const quiz = [
  { q: '<code>static</code> method-un içində instance field-indən birbaşa istifadə edə bilərsinizmi?', options: ['Bəli', 'Xeyr: <code>this</code> object-i yoxdur', 'Yalnız public-dirsə', 'Yalnız struct-da'], answer: 1, why: 'Static method object üzərində yox, tip üzərində çağırılır, ona görə field-lərini oxuya biləcəyi instance yoxdur.' },
  { q: 'Extension method-u harada elan olunmalıdır?', options: ['Genişləndirdiyi tipin içində', 'Generic olmayan static class-da', 'İstənilən class-da', 'Interface-də'], answer: 1, why: 'Extension method-ları static, iç-içə olmayan, generic olmayan class-dakı, birinci parameter-ində <code>this</code> olan static method-lardır.' },
  { q: 'Extension method-u genişləndirdiyi tipin private field-ini oxuya bilərmi?', options: ['Bəli', 'Xeyr: o, sadəcə kənar static method-dur', 'Yalnız <code>ref</code> ilə', 'Yalnız string-lər üçün'], answer: 1, why: 'O, adi static çağırışa compile olunur və istənilən kənar kodla eyni girişə malikdir.' },
  { q: 'Dəyişkən static vəziyyət niyə risklidir?', options: ['Yavaşdır', 'Bütün kod və bütün thread-lər tərəfindən paylaşılır, gizli dependency və yarış vəziyyətləri yaradır', 'Garbage collector onu yığmır', 'String ola bilməz'], answer: 1, why: 'İstənilən kod onu istənilən vaxt dəyişə bilər, testlər bir-birinə təsir edir və iki thread onu eyni anda yeniləyə bilər.' }
]
</script>

<Stepper title="Bir sayğac, çoxlu bilet" :code="code" :steps="steps" />

## Extension method-ları necə işləyir

<FlowAnim title="Extension method-ları compiler hiyləsidir" :stages="extStages" />

## Dərinə

### Static member-lər və static class-lar

```csharp
public static class Temperature          // static class: yalnız static member-lər, instance-i yaradılmır
{
    public const double AbsoluteZero = -273.15;      // compile zamanı sabiti
    public static double ToFahrenheit(double c) => c * 9 / 5 + 32;
}

double f = Temperature.ToFahrenheit(20);
```

Static class-lar **vəziyyətsiz köməkçilər** üçün yaxşıdır: `Math`, `File`, `Path`, `Convert`.

### `const` və `static readonly`

```csharp
public const int MaxItems = 100;                          // compile zamanı çağıranlara yazılır
public static readonly DateTime StartedAt = DateTime.UtcNow;  // icra zamanı bir dəfə təyin olunur
```

`const`-u yalnız həqiqətən universal dəyərlər üçün istifadə edin (`Pi`, `DaysPerWeek`). Library-dəki `const` dəyişsə, çağıranlar yenidən compile olunana qədər **köhnə** dəyəri saxlayır.

### Static constructor-lar

```csharp
class Config
{
    public static readonly string Env;
    static Config() => Env = Environment.GetEnvironmentVariable("APP_ENV") ?? "dev";
}
```

O, tip ilk dəfə istifadə olunmazdan əvvəl avtomatik olaraq **bir dəfə** işləyir. Thread üçün təhlükəsizdir, amma exception atarsa, tip proqramın qalan hissəsində istifadəyə yararsız olur.

### `using static`

```csharp
using static System.Math;
double r = Sqrt(Pow(3, 2) + Pow(4, 2));   // "Math." prefiksi yoxdur
```

### Praktikada extension method-ları

```csharp
public static class EnumerableExtensions
{
    public static bool IsEmpty<T>(this IEnumerable<T> source) => !source.Any();
}

if (orders.IsEmpty()) { }
```

Onlar sahibi olmadığınız tiplər (`string`, `IEnumerable<T>`, `DateTime`) üzərində kiçik, oxunaqlı köməkçilər üçün əladır. Eyni imzalı instance method-u genişləndirmə üzərində **həmişə qalib gəlir**.

C# 14 genişləndirmə property-lərinə də imkan verən **extension member-lərini** əlavə edir:

```csharp
public static class StringExtensions
{
    extension(string s)
    {
        public bool IsBlank => string.IsNullOrWhiteSpace(s);
    }
}
```

## Tipik səhvlər

- **Qısa yol kimi dəyişkən static vəziyyət.** `static List<User>` "cache-i" sorğular və thread-lər arasında paylaşılır və test etməyi çətinləşdirir. Bunun əvəzinə düzgün lifetime ilə dependency injection-dan istifadə edin.
- **Hər şeyi static etmək.** Static method-ları testlərdə əvəz etmək və ya override etmək olmur. Biznes məntiqini interface-lərin arxasındakı instance-lərdə saxlayın.
- **Sürpriz gizlədən extension method-ları.** Genişləndirmə kimi `obj.SaveToDatabase()` zərərsiz instance method-una bənzəyir, amma I/O edir.
- **`using`-i unutmaq.** Namespace import olunana qədər extension method-u "mövcud deyil".
- **`object`-i genişləndirmək.** `object` üzərindəki genişləndirmə IntelliSense-də hər şeydə görünür. Hədəf tipi dar saxlayın.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Object-oriented C# →](/quiz/oop)
