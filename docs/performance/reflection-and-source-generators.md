# Refleksiya, atributlar və mənbə generatorları

<div class="tldr">
<b>Bir cümlədə</b> <b>Atributlar</b> kodunuza əlavə məlumat bağlayır; <b>refleksiya</b> həmin məlumatı (və istənilən tipin üzvlərini) <b>icra zamanı</b> oxuyur; <b>mənbə generatorları</b> isə onu <b>kompilyasiya zamanı</b> oxuyur və kodu sizin yerinizə yazır. Bu, daha sürətlidir və Native AOT ilə işləyir.
</div>

JSON serializatoru xassələrinizin adlarını haradan bilir? ASP.NET Core kontrollerlərinizi, xUnit isə `[Fact]` ilə işarələnmiş metodları necə tapır? Onlar kodunuzu məlumat kimi yoxlayır: ya proqram işləyərkən (refleksiya), ya da kompilyasiya olunarkən (mənbə generatorları). Bu, .NET framework-lərinin çoxunun arxasındakı mexanizmdir.

## Həyatdan bənzətmə

<div class="analogy">

Atributlar anbardakı qutuların üzərindəki **yapışqanlı etiketlərdir**: "kövrəkdir", "bu tərəf yuxarı", "soyuqda saxla".

**Refleksiya** **iş günü ərzində** anbarı gəzən, hər etiketi oxuyan və nə edəcəyinə qərar verən işçidir. Çevikdir, amma yavaşdır və hər şeyi ləngidir.

**Mənbə generatoru** isə bütün etiketləri **bir gecə əvvəl** oxuyur və hər qutu üçün dəqiq təlimatlar çap edir. Səhər iş sadəcə çap olunmuş plana əsasən gedir: sürətlə, axtarış olmadan.

</div>

## İzlə: refleksiya və mənbə generatoru

<script setup>
const stages = [
  { title: 'Atribut', text: 'Kodunuzun üzərinə metaməlumat qoyursunuz. Atribut sadəcə sinifdir və özü-özlüyündə <b>heç nə etmir</b>. Onu nəsə oxumalıdır.', sample: 'public class User\n{\n    [JsonPropertyName("user_name")]\n    public string Name { get; set; } = "";\n}' },
  { title: 'Refleksiya (icra zamanı)', text: 'İcra zamanı serializator tip sistemindən soruşur: "<code>User</code>-in hansı xassələri var və onların üzərində hansı atributlar var?" Sonra dəyərləri yavaş, dinamik çağırışlarla oxuyur.', sample: 'foreach (var p in typeof(User).GetProperties())\n{\n    var attr = p.GetCustomAttribute<JsonPropertyNameAttribute>();\n    var value = p.GetValue(user);   // dinamik və yavaş\n}' },
  { title: 'Xərc', text: 'Tipləri və üzvləri kəşf etmək başlanğıcda vaxt aparır, hər <code>GetValue</code> birbaşa xassə müraciətindən xeyli yavaşdır və trimmer hansı üzvlərin istifadə olunduğunu bilə bilmir, bu da Native AOT-u sındırır.', sample: 'başlanğıc: tipləri skan et\nhər çağırış: dinamik axtarışlar\nAOT: üzvlər kəsilib atıla bilər' },
  { title: 'Mənbə generatoru (kompilyasiya zamanı)', text: 'Generator <b>kompilyatorun içində</b> işləyir, eyni atributları sintaksisinizdən oxuyur və kodunuzla birlikdə kompilyasiya olunan adi C# yaradır.', sample: '[JsonSerializable(typeof(User))]\npartial class AppJsonContext : JsonSerializerContext { }' },
  { title: 'Yaradılmış kod', text: 'Nəticə adi, birbaşa koddur, icra zamanı heç bir axtarış yoxdur. Sürətlidir, trimming üçün təhlükəsizdir, AOT-a uyğundur və onu IDE-nizdə açıb oxuya bilərsiniz.', sample: '// yaradılmış\nwriter.WriteString("user_name", value.Name);' }
]

const quiz = [
  { q: '<code>[Obsolete]</code> kimi atribut özü-özlüyündə nə edir?', options: ['Metodun necə işlədiyini dəyişir', 'Heç nə, ta ki bir alət (kompilyator, framework və ya refleksiya) onu oxuyana qədər', 'Metodu silir', 'Onu private edir'], answer: 1, why: 'Atributlar metaməlumatdır. Kompilyator <code>[Obsolete]</code>-i oxuyur və xəbərdarlıq verir; digər atributları framework-lər oxuyur.' },
  { q: 'Refleksiya Native AOT və trimming üçün niyə problemdir?', options: ['Problem deyil', 'İcra zamanı yalnız adla müraciət olunan üzvlər istifadə olunmamış görünür, ona görə trimmer onları silə bilər', 'Refleksiyaya internet lazımdır', 'AOT-da tip yoxdur'], answer: 1, why: 'Trimmer statik istinadları təhlil edir. <code>GetProperty</code>-yə ötürülən <code>"Name"</code> kimi sətirlər ona görünmür.' },
  { q: 'Mənbə generatoru nə vaxt işləyir?', options: ['İcra zamanı, ilk çağırışda', 'Kompilyasiya zamanı, layihənizə yeni C# əlavə edərək', 'Yalnız testlərdə', 'Tətbiq yerləşdiriləndə'], answer: 1, why: 'Generatorlar kompilyator plaginləridir. Onların nəticəsi özünüz yazdığınız kod kimi kompilyasiya olunur.' },
  { q: 'Bu gün refleksiyanın yaxşı istifadəsi hansıdır?', options: ['Qaynar döngüdə xassə oxumaq', 'Çevikliyin sürətdən vacib olduğu alətlər, plaginlər və birdəfəlik başlanğıc kəşfi', 'Bütün interfeysləri əvəz etmək', 'AOT tətbiqində hər sorğunu serializasiya etmək'], answer: 1, why: 'Refleksiya sürətin vacib olmadığı yerdə normaldır. Qaynar yollarda və ya AOT tətbiqlərində yaradılmış koda üstünlük verin.' }
]
</script>

<FlowAnim title="Kodunuzu məlumat kimi oxumağın iki yolu" :stages="stages" />

## Dərinə

### Atributlar

```csharp
[Obsolete("Use PlaceOrderAsync instead")]          // kompilyator çağıranları xəbərdar edir
public void PlaceOrder() { }

public class CreateUser
{
    [Required, EmailAddress] public string Email { get; set; } = "";   // yoxlama tərəfindən oxunur
    [Range(18, 120)] public int Age { get; set; }
}

[Fact]                                               // xUnit test icraçısı tərəfindən oxunur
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

### Refleksiya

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

Refleksiya demək olar ki, hər şeyi edə bilir, private üzvlərə çatmaq da daxil olmaqla. Elə buna görə ORM-ləri, serializatorları, DI konteynerlərini və test framework-lərini işlədir. Onun xərcləri:

- **yavaş**: dinamik axtarışlar və çağırışlar, arqumentlərin boxing-i,
- **kövrək**: xassənin adını dəyişmək ona istinad edən sətirləri yeniləmir,
- **AOT və trimming üçün əlverişsiz**.

Onu döngüdə istifadə etməli olsanız, üzvləri **bir dəfə** axtarıb keşləyin və ya delegatlara kompilyasiya edin.

### `nameof`: refleksiya lazım deyil

```csharp
throw new ArgumentNullException(nameof(customer));   // "customer", kompilyator tərəfindən yoxlanılır
```

### Mənbə generatorları

Mənbə generatoru kodunuzu yoxlayan və yeni mənbə faylları **əlavə edən** kompilyator plaginidir (ayrı layihədəki `IIncrementalGenerator`). Yazdığınızdan qat-qat çoxundan istifadə edirsiniz:

```csharp
// System.Text.Json: serializator kodu kompilyasiya zamanı yaradılır
[JsonSerializable(typeof(Order))]
internal partial class ShopJsonContext : JsonSerializerContext { }
var json = JsonSerializer.Serialize(order, ShopJsonContext.Default.Order);

// Qurulma zamanı C#-a kompilyasiya olunan Regex
[GeneratedRegex(@"^\d{3}-\d{4}$")]
private static partial Regex PhoneRegex();

// Yüksək performanslı loq
[LoggerMessage(Level = LogLevel.Warning, Message = "Retry {Attempt} for {Url}")]
static partial void LogRetry(ILogger logger, int attempt, string url);
```

Şablon həmişə eynidir: atributlu **`partial`** elan yazırsınız, generator isə o biri yarısını doldurur. Yaradılmış fayllar IDE-nizdə **Dependencies → Analyzers** altında görünür və sazlama zamanı onların içinə keçə bilərsiniz.

### Seçim

| Ehtiyac | İstifadə edin |
|---|---|
| Framework-ün əsasında iş görməli olduğu metaməlumat | atributlar |
| İcra zamanı kəşf olunan plaginlər, alətlər, nadir birdəfəlik yoxlama | refleksiya |
| Tipləriniz əsasında təkrarlanan kod (serializatorlar, mapper-lər, regex-lər, loq) | mənbə generatorları |
| Native AOT və ya trimming olunmuş tətbiqlər | mənbə generatorları, refleksiyadan qaçın |

## Tipik səhvlər

- **Qaynar yollarda refleksiya.** `PropertyInfo`-nu keşləyin, delegatlar kompilyasiya edin və ya generatora keçin.
- **Üzv adları sətir kimi.** `GetProperty("Name")` ad dəyişəndə səssizcə sınır. `nameof` istifadə edin.
- İstehsal kodunda **inkapsulyasiyanı aşmaq üçün refleksiyadan istifadə** (private sahələri oxumaq).
- Generatorun tamamlamalı olduğu sinif və ya metodda **`partial`-ı unutmaq**.
- **AOT-u açıb trimming xəbərdarlıqlarına məhəl qoymamaq.** Onlar hansı refleksiyanın icra zamanı uğursuz olacağını deyir.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Performans və daxili quruluş →](/quiz/performance)
