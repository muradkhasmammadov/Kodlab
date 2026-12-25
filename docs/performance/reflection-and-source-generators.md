# Reflection, attribute-lər və source generator-lar

<div class="tldr">
<b>Bir cümlədə</b> <b>Attribute-lər</b> kodunuza əlavə məlumat bağlayır; <b>reflection</b> həmin məlumatı (və istənilən tipin member-lərini) <b>icra zamanı</b> oxuyur; <b>source generator-ları</b> isə onu <b>compile zamanı</b> oxuyur və kodu sizin yerinizə yazır. Bu, daha sürətlidir və Native AOT ilə işləyir.
</div>

JSON serializer-i property-lərinizin adlarını haradan bilir? ASP.NET Core controller-lərinizi, xUnit isə `[Fact]` ilə işarələnmiş method-ları necə tapır? Onlar kodunuzu məlumat kimi yoxlayır: ya proqram işləyərkən (reflection), ya da compile olunarkən (source generator-ları). Bu, .NET framework-lərinin çoxunun arxasındakı mexanizmdir.

## Real bənzətmə

<div class="analogy">

Attribute-lər anbardakı qutuların üzərindəki **yapışqanlı etiketlərdir**: "kövrəkdir", "bu tərəf yuxarı", "soyuqda saxla".

**Reflection** **iş günü ərzində** anbarı gəzən, hər etiketi oxuyan və nə edəcəyinə qərar verən işçidir. Çevikdir, amma yavaşdır və hər şeyi ləngidir.

**Source generator** isə bütün etiketləri **bir gecə əvvəl** oxuyur və hər qutu üçün dəqiq təlimatlar çap edir. Səhər iş sadəcə çap olunmuş plana əsasən gedir: sürətlə, axtarış olmadan.

</div>

## İzlə: reflection və source generator

<script setup>
const stages = [
  { title: 'Attribute', text: 'Kodunuzun üzərinə metadata qoyursunuz. Attribute sadəcə class-dır və özü-özlüyündə <b>heç nə etmir</b>. Onu nəsə oxumalıdır.', sample: 'public class User\n{\n    [JsonPropertyName("user_name")]\n    public string Name { get; set; } = "";\n}' },
  { title: 'Reflection (icra zamanı)', text: 'İcra zamanı serializer tip sistemindən soruşur: "<code>User</code>-in hansı property-ləri var və onların üzərində hansı attribute-lər var?" Sonra dəyərləri yavaş, dinamik çağırışlarla oxuyur.', sample: 'foreach (var p in typeof(User).GetProperties())\n{\n    var attr = p.GetCustomAttribute<JsonPropertyNameAttribute>();\n    var value = p.GetValue(user);   // dinamik və yavaş\n}' },
  { title: 'Xərc', text: 'Tipləri və member-ləri kəşf etmək başlanğıcda vaxt aparır, hər <code>GetValue</code> birbaşa property müraciətindən xeyli yavaşdır və trimmer hansı member-lərin istifadə olunduğunu bilə bilmir, bu da Native AOT-u sındırır.', sample: 'başlanğıc: tipləri skan et\nhər çağırış: dinamik axtarışlar\nAOT: member-lər kəsilib atıla bilər' },
  { title: 'Source generator (compile zamanı)', text: 'Generator <b>compiler-in içində</b> işləyir, eyni attribute-ləri sintaksisinizdən oxuyur və kodunuzla birlikdə compile olunan adi C# yaradır.', sample: '[JsonSerializable(typeof(User))]\npartial class AppJsonContext : JsonSerializerContext { }' },
  { title: 'Yaradılmış kod', text: 'Nəticə adi, birbaşa koddur, icra zamanı heç bir axtarış yoxdur. Sürətlidir, trimming üçün təhlükəsizdir, AOT-a uyğundur və onu IDE-nizdə açıb oxuya bilərsiniz.', sample: '// yaradılmış\nwriter.WriteString("user_name", value.Name);' }
]

// Memory animation
const memTitle = 'Reflection və boxing'
const memCode = `var order = new Order { Total = 99.5m };

PropertyInfo prop = typeof(Order).GetProperty("Total")!;
object? value = prop.GetValue(order);
decimal total = (decimal)value!;

prop.SetValue(order, 120m);`
const yO = (t) => ({ id: '#1', type: 'Order', fields: [{ name: 'Total', value: t }] })
const yP = { id: '#2', type: 'PropertyInfo', fields: [{ name: 'Name', value: '"Total"' }, { name: 'PropertyType', value: 'decimal' }] }
const yBox = (id, v, g) => ({ id, type: 'boxed decimal', value: v, garbage: g })
const yOrder = { name: 'order', type: 'Order', ref: '#1' }
const yProp = { name: 'prop', type: 'PropertyInfo', ref: '#2' }
const yS = (...vars) => [{ frame: 'Main', vars }]
const memSteps = [
  { line: 1, text: 'Adi object: <code>Total</code> decimal field-i object-in içindədir.', stack: yS(yOrder), heap: [yO('99.5')] },
  { line: 3, text: 'Reflection tip haqqında məlumatı da <b>object</b> kimi verir: <code>PropertyInfo</code> heap-dədir. .NET onu cache edir, amma ilk axtarış iş görür.', stack: yS(yOrder, yProp), heap: [yO('99.5'), yP] },
  { line: 4, badge: 'boxing', text: '<code>GetValue</code> property-nin tipini compile zamanı bilmir, ona görə <code>object</code> qaytarır: decimal <b>boxing</b> olunur və yeni object yaranır.', stack: yS(yOrder, yProp, { name: 'value', type: 'object', ref: '#3' }), heap: [yO('99.5'), yP, yBox('#3', '99.5')] },
  { line: 5, badge: 'unboxing', text: 'Cast (unboxing) dəyəri stack-ə kopyalayır. Box object-i artıq lazım deyil.', stack: yS(yOrder, yProp, { name: 'total', type: 'decimal', value: '99.5' }), heap: [yO('99.5'), yP, yBox('#3', '99.5', true)] },
  { line: 7, badge: 'boxing', text: '<code>SetValue</code> də dəyəri <code>object</code> kimi alır, ona görə 120m yenidən boxing olunur. Birbaşa <code>order.Total = 120m</code> heç nə ayırmazdı. Source generator-lar bu cür kodu compile zamanı adi, tipli koda çevirir.', stack: yS(yOrder, yProp, { name: 'total', type: 'decimal', value: '99.5' }), heap: [yO('120'), yP, yBox('#3', '99.5', true), yBox('#4', '120', true)] }
]

const quiz = [
  { q: '<code>[Obsolete]</code> kimi attribute özü-özlüyündə nə edir?', options: ['Method-un necə işlədiyini dəyişir', 'Heç nə, ta ki bir alət (compiler, framework və ya reflection) onu oxuyana qədər', 'Method-u silir', 'Onu private edir'], answer: 1, why: 'Attribute-lər metadata-dır. Compiler <code>[Obsolete]</code>-i oxuyur və xəbərdarlıq verir; digər attribute-ləri framework-lər oxuyur.' },
  { q: 'Reflection Native AOT və trimming üçün niyə problemdir?', options: ['Problem deyil', 'İcra zamanı yalnız adla müraciət olunan member-lər istifadə olunmamış görünür, ona görə trimmer onları silə bilər', 'Reflection-a internet lazımdır', 'AOT-da tip yoxdur'], answer: 1, why: 'Trimmer static reference-ləri təhlil edir. <code>GetProperty</code>-yə ötürülən <code>"Name"</code> kimi string-lər ona görünmür.' },
  { q: 'Source generator nə vaxt işləyir?', options: ['İcra zamanı, ilk çağırışda', 'Compile zamanı, layihənizə yeni C# əlavə edərək', 'Yalnız testlərdə', 'Tətbiq yerləşdiriləndə'], answer: 1, why: 'Generatorlar compiler plaginləridir. Onların nəticəsi özünüz yazdığınız kod kimi compile olunur.' },
  { q: 'Bu gün reflection-ın yaxşı istifadəsi hansıdır?', options: ['Qaynar loop-da property oxumaq', 'Çevikliyin sürətdən vacib olduğu alətlər, plaginlər və birdəfəlik başlanğıc kəşfi', 'Bütün interface-ləri əvəz etmək', 'AOT tətbiqində hər request-i serialization etmək'], answer: 1, why: 'Reflection sürətin vacib olmadığı yerdə normaldır. Qaynar yollarda və ya AOT tətbiqlərində yaradılmış koda üstünlük verin.' }
]
</script>

<FlowAnim title="Kodunuzu məlumat kimi oxumağın iki yolu" :stages="stages" />

## Yaddaşda nə baş verir

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Dərinə

### Attribute-lər

```csharp
[Obsolete("Use PlaceOrderAsync instead")]          // compiler çağıranları xəbərdar edir
public void PlaceOrder() { }

public class CreateUser
{
    [Required, EmailAddress] public string Email { get; set; } = "";   // yoxlama tərəfindən oxunur
    [Range(18, 120)] public int Age { get; set; }
}

[Fact]                                               // xUnit test runner tərəfindən oxunur
public void Test() { }
```

Özünüzünkünü yazmaq sadədir:

```csharp
[AttributeUsage(AttributeTargets.Property)]
public sealed class SensitiveAttribute : Attribute { }

public class Customer
{
    public string Name { get; set; } = "";
    [Sensitive] public string TaxId { get; set; } = "";
}
```

### Reflection

```csharp
Type t = typeof(Customer);            // və ya obj.GetType()
Console.WriteLine(t.FullName);

foreach (PropertyInfo p in t.GetProperties())
{
    bool hidden = p.IsDefined(typeof(SensitiveAttribute));
    Console.WriteLine($"{p.Name}: {(hidden ? "***" : p.GetValue(customer))}");
}

object? instance = Activator.CreateInstance(t);          // 'new' olmadan yarat
MethodInfo? m = t.GetMethod("ToString");
m?.Invoke(instance, null);                               // adla çağır
```

Reflection demək olar ki, hər şeyi edə bilir, private member-lərə çatmaq da daxil olmaqla. Elə buna görə ORM-ləri, serializer-ləri, DI container-lərini və test framework-lərini işlədir. Onun xərcləri:

- **yavaş**: dinamik axtarışlar və çağırışlar, argument-lərin boxing-i,
- **kövrək**: property-nin adını dəyişmək ona reference edən string-ləri yeniləmir,
- **AOT və trimming üçün əlverişsiz**.

Onu loop-da istifadə etməli olsanız, member-ləri **bir dəfə** axtarıb cache edin və ya delegate-lərə compile edin.

### `nameof`: reflection lazım deyil

```csharp
throw new ArgumentNullException(nameof(customer));   // "customer", compiler tərəfindən yoxlanılır
```

### Source generator-ları

Source generator kodunuzu yoxlayan və yeni source file-ləri **əlavə edən** compiler plaginidir (ayrı layihədəki `IIncrementalGenerator`). Yazdığınızdan qat-qat çoxundan istifadə edirsiniz:

```csharp
// System.Text.Json: serializer kodu compile zamanı yaradılır
[JsonSerializable(typeof(Order))]
internal partial class ShopJsonContext : JsonSerializerContext { }
var json = JsonSerializer.Serialize(order, ShopJsonContext.Default.Order);

// Build zamanı C#-a compile olunan Regex
[GeneratedRegex(@"^\d{3}-\d{4}$")]
private static partial Regex PhoneRegex();

// Yüksək performanslı log
[LoggerMessage(Level = LogLevel.Warning, Message = "Retry {Attempt} for {Url}")]
static partial void LogRetry(ILogger logger, int attempt, string url);
```

Şablon həmişə eynidir: attribute-li **`partial`** elan yazırsınız, generator isə o biri yarısını doldurur. Yaradılmış fayllar IDE-nizdə **Dependencies → Analyzers** altında görünür və debugging zamanı onların içinə keçə bilərsiniz.

### Seçim

| Ehtiyac | İstifadə edin |
|---|---|
| Framework-ün əsasında iş görməli olduğu metadata | attribute-lər |
| İcra zamanı kəşf olunan plaginlər, alətlər, nadir birdəfəlik yoxlama | reflection |
| Tipləriniz əsasında təkrarlanan kod (serializer-lər, mapper-lər, regex-lər, log) | source generator-ları |
| Native AOT və ya trimming olunmuş tətbiqlər | source generator-ları, reflection-dan qaçın |

## Tipik səhvlər

- **Qaynar yollarda reflection.** `PropertyInfo`-nu cache edin, delegate-lər compile edin və ya generatora keçin.
- **Member adları string kimi.** `GetProperty("Name")` ad variable-da səssizcə sınır. `nameof` istifadə edin.
- İstehsal kodunda **encapsulation-ı aşmaq üçün reflection-dan istifadə** (private field-ləri oxumaq).
- Generatorun tamamlamalı olduğu class və ya method-da **`partial`-ı unutmaq**.
- **AOT-u açıb trimming xəbərdarlıqlarına məhəl qoymamaq.** Onlar hansı reflection-ın icra zamanı uğursuz olacağını deyir.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Performance və internals →](/quiz/performance)
