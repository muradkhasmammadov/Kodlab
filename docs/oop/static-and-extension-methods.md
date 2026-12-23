# Statik üzvlər və genişləndirmə metodları

<div class="tldr">
<b>Bir cümlədə</b> <b>Statik</b> üzv bir obyektə yox, <b>tipin özünə</b> aiddir və hamı tərəfindən paylaşılır; <b>genişləndirmə metodu</b> isə sahibi olmadığınız tip üzərində nümunə metodu <i>kimi</i> çağıra biləcəyiniz statik metoddur.
</div>

Hər şey konkret obyektə aid deyil. `Math.Sqrt`-ə "bir Math" lazım deyil. Neçə sifariş yaradıldığını sayan sayğac hər sifariş üçün ayrı deyil, ortaqdır. `static` məhz bunun üçündür. Genişləndirmə metodları isə `static` üzərində qurulur və `"hello".Shout()` kimi köməkçilər əlavə etməyə imkan verir. LINQ-in işləməsinin sirri də budur.

## Həyatdan bənzətmə

<div class="analogy">

Ofisdə hər işçinin **öz masası** var (nümunə sahələri): öz stepleri, öz qeydləri. Ofisin dəhlizində isə **bir ortaq printer** var (statik üzv). Onun sahibi yoxdur, hamı eyni printerdən istifadə edir və kimsə kağızı qurtarırsa, hamı üçün qurtarır.

Genişləndirmə metodu **taxılan aksesuardır**: telefonunuzu yenidən qura bilməzsiniz, amma ona linza taxıb elə istifadə edə bilərsiniz ki, sanki telefonda həmişə olub.

</div>

## İzlə: nümunə və statik məlumat

<script setup>
const code = `class Ticket
{
    public static int Issued;      // bütün tip üçün bir dənə
    public int Number;             // hər obyekt üçün bir dənə

    public Ticket()
    {
        Issued++;
        Number = Issued;
    }
}

var a = new Ticket();
var b = new Ticket();
Console.WriteLine($"{a.Number} {b.Number} {Ticket.Issued}");`

const S = (n) => ({ id: 'static', type: 'Ticket (statiklər)', fields: [{ name: 'Issued', value: n }] })
const T = (id, n) => ({ id, type: 'Ticket', fields: [{ name: 'Number', value: n }] })
const steps = [
  { line: 3, text: 'Statik sahələr <b>hər tip üçün bir dəfə</b>, tip ilk dəfə istifadə olunanda hazırlanan xüsusi sahədə yaşayır. <code>Issued</code> 0-dan başlayır.', stack: [{ frame: 'Main', vars: [] }], heap: [S('0')], output: [] },
  { line: 8, text: 'Birinci Ticket yaradılır. Onun konstruktoru <b>ortaq</b> sayğacı artırır: 0 → 1.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Ticket', vars: [{ name: 'this', ref: '#1' }] }], heap: [S('1'), T('#1', '0')], output: [] },
  { line: 9, text: 'Sayğacı <b>öz</b> <code>Number</code> sahəsinə kopyalayır.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }] }], heap: [S('1'), T('#1', '1')], output: [] },
  { line: 13, text: 'İkinci Ticket <b>eyni</b> sayğacı 2-yə qaldırır və öz Number-ində 2 saxlayır.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }, { name: 'b', type: 'Ticket', ref: '#2' }] }], heap: [S('2'), T('#1', '1'), T('#2', '2')], output: [] },
  { line: 14, text: 'Nümunə məlumatına obyekt vasitəsilə (<code>a.Number</code>), statik məlumata isə tip adı vasitəsilə (<code>Ticket.Issued</code>) çatırıq.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }, { name: 'b', type: 'Ticket', ref: '#2' }] }], heap: [S('2'), T('#1', '1'), T('#2', '2')], output: ['1 2 2'] }
]

const extStages = [
  { title: 'Siz yazırsınız', text: '<b>Statik sinifdə</b> birinci parametrinin qarşısında <code>this</code> olan <b>statik</b> metod.', sample: 'public static class StringExtensions\n{\n    public static string Shout(this string s)\n        => s.ToUpper() + "!";\n}' },
  { title: 'Siz çağırırsınız', text: 'Namespace import olunandan sonra elə görünür ki, <code>string</code>-in həmişə <code>Shout</code> metodu olub.', sample: 'string msg = "hello".Shout();   // "HELLO!"' },
  { title: 'Kompilyator yenidən yazır', text: 'Kompilyator çağırışı sadəcə adi statik çağırışa çevirir. <code>string</code>-ə heç nə əlavə olunmur və heç bir private məlumata çatmaq olmur.', sample: 'string msg = StringExtensions.Shout("hello");' },
  { title: 'LINQ', text: '<code>Where</code>, <code>Select</code>, <code>OrderBy</code> və digərləri hamısı <code>IEnumerable&lt;T&gt;</code> üzərində genişləndirmə metodlarıdır. Hər kolleksiya onları belə "alır".', sample: 'numbers.Where(n => n > 2)\n// əslində\nEnumerable.Where(numbers, n => n > 2)' }
]

const quiz = [
  { q: '<code>static</code> metodun içində nümunə sahəsindən birbaşa istifadə edə bilərsinizmi?', options: ['Bəli', 'Xeyr: <code>this</code> obyekti yoxdur', 'Yalnız public-dirsə', 'Yalnız struct-da'], answer: 1, why: 'Statik metod obyekt üzərində yox, tip üzərində çağırılır, ona görə sahələrini oxuya biləcəyi nümunə yoxdur.' },
  { q: 'Genişləndirmə metodu harada elan olunmalıdır?', options: ['Genişləndirdiyi tipin içində', 'Generik olmayan statik sinifdə', 'İstənilən sinifdə', 'İnterfeysdə'], answer: 1, why: 'Genişləndirmə metodları statik, iç-içə olmayan, generik olmayan sinifdəki, birinci parametrində <code>this</code> olan statik metodlardır.' },
  { q: 'Genişləndirmə metodu genişləndirdiyi tipin private sahəsini oxuya bilərmi?', options: ['Bəli', 'Xeyr: o, sadəcə kənar statik metoddur', 'Yalnız <code>ref</code> ilə', 'Yalnız sətirlər üçün'], answer: 1, why: 'O, adi statik çağırışa kompilyasiya olunur və istənilən kənar kodla eyni girişə malikdir.' },
  { q: 'Dəyişkən statik vəziyyət niyə risklidir?', options: ['Yavaşdır', 'Bütün kod və bütün axınlar tərəfindən paylaşılır, gizli asılılıq və yarış vəziyyətləri yaradır', 'Zibil yığıcı onu yığmır', 'Sətir ola bilməz'], answer: 1, why: 'İstənilən kod onu istənilən vaxt dəyişə bilər, testlər bir-birinə təsir edir və iki axın onu eyni anda yeniləyə bilər.' }
]
</script>

<Stepper title="Bir sayğac, çoxlu bilet" :code="code" :steps="steps" />

## Genişləndirmə metodları necə işləyir

<FlowAnim title="Genişləndirmə metodları kompilyator hiyləsidir" :stages="extStages" />

## Dərinə

### Statik üzvlər və statik siniflər

```csharp
public static class Temperature          // statik sinif: yalnız statik üzvlər, nümunəsi yaradılmır
{
    public const double AbsoluteZero = -273.15;      // kompilyasiya zamanı sabiti
    public static double ToFahrenheit(double c) => c * 9 / 5 + 32;
}

double f = Temperature.ToFahrenheit(20);
```

Statik siniflər **vəziyyətsiz köməkçilər** üçün yaxşıdır: `Math`, `File`, `Path`, `Convert`.

### `const` və `static readonly`

```csharp
public const int MaxItems = 100;                          // kompilyasiya zamanı çağıranlara yazılır
public static readonly DateTime StartedAt = DateTime.UtcNow;  // icra zamanı bir dəfə təyin olunur
```

`const`-u yalnız həqiqətən universal dəyərlər üçün istifadə edin (`Pi`, `DaysPerWeek`). Kitabxanadakı `const` dəyişsə, çağıranlar yenidən kompilyasiya olunana qədər **köhnə** dəyəri saxlayır.

### Statik konstruktorlar

```csharp
class Config
{
    public static readonly string Env;
    static Config() => Env = Environment.GetEnvironmentVariable("APP_ENV") ?? "dev";
}
```

O, tip ilk dəfə istifadə olunmazdan əvvəl avtomatik olaraq **bir dəfə** işləyir. Axın üçün təhlükəsizdir, amma istisna atarsa, tip proqramın qalan hissəsində istifadəyə yararsız olur.

### `using static`

```csharp
using static System.Math;
double r = Sqrt(Pow(3, 2) + Pow(4, 2));   // "Math." prefiksi yoxdur
```

### Praktikada genişləndirmə metodları

```csharp
public static class EnumerableExtensions
{
    public static bool IsEmpty<T>(this IEnumerable<T> source) => !source.Any();
}

if (orders.IsEmpty()) { }
```

Onlar sahibi olmadığınız tiplər (`string`, `IEnumerable<T>`, `DateTime`) üzərində kiçik, oxunaqlı köməkçilər üçün əladır. Eyni imzalı nümunə metodu genişləndirmə üzərində **həmişə qalib gəlir**.

C# 14 genişləndirmə xassələrinə də imkan verən **genişləndirmə üzvlərini** əlavə edir:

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

- **Qısa yol kimi dəyişkən statik vəziyyət.** `static List<User>` "keşi" sorğular və axınlar arasında paylaşılır və test etməyi çətinləşdirir. Bunun əvəzinə düzgün ömür müddəti ilə asılılıq inyeksiyasından istifadə edin.
- **Hər şeyi statik etmək.** Statik metodları testlərdə əvəz etmək və ya override etmək olmur. Biznes məntiqini interfeyslərin arxasındakı nümunələrdə saxlayın.
- **Sürpriz gizlədən genişləndirmə metodları.** Genişləndirmə kimi `obj.SaveToDatabase()` zərərsiz nümunə metoduna bənzəyir, amma I/O edir.
- **`using`-i unutmaq.** Namespace import olunana qədər genişləndirmə metodu "mövcud deyil".
- **`object`-i genişləndirmək.** `object` üzərindəki genişləndirmə IntelliSense-də hər şeydə görünür. Hədəf tipi dar saxlayın.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Obyekt yönümlü C# →](/quiz/oop)
