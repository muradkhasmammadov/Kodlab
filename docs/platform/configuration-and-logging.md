# Konfiqurasiya, loq və seçimlər

<div class="tldr">
<b>Bir cümlədə</b> .NET parametrləri <b>qat-qat mənbələrdən</b> (JSON faylları, mühit dəyişənləri, sirlər, komanda sətri) bir konfiqurasiyada birləşdirir, bölmələri <b>tipli seçim siniflərinə</b> bağlayır və tətbiqin nə etdiyini <b>strukturlu loq</b> vasitəsilə qeyd edir.
</div>

Bağlantı sətrini və ya API URL-ni koda sərt yazmaq hər mühit üçün tətbiqi yenidən qurmaq deməkdir. Konfiqurasiya **eyni qurulmanın** fərqli parametrlərlə noutbukunuzda, test mühitində və istehsalda işləməsinə imkan verir. Loq isə gecə saat 3-də nəsə səhv gedəndə nə baş verdiyini öyrənmək üsuludur.

## Həyatdan bənzətmə

<div class="analogy">

Konfiqurasiya proyektordakı **şəffaf təbəqələr** kimi işləyir. Ən alt təbəqədə standart dəyərlər var (`appsettings.json`). Üstünə bu mühit üçün təbəqə gəlir (`appsettings.Production.json`), sonra mühit dəyişənləri, sonra komanda sətri arqumentləri. Təbəqələr üst-üstə düşəndə **ən üstdəki qalib gəlir** və gördüyünüz birləşmiş şəkildir.

Loq isə **uçuş qeydiyyatçısıdır** (qara qutu): baş verənləri daim yazır ki, müstəntiqlər hadisədən sonra onları təkrar izləyə bilsin.

</div>

## İzlə: hansı dəyər qalib gəlir?

<script setup>
const stages = [
  { title: 'appsettings.json', text: 'Mənbə nəzarətinə commit olunan əsas təbəqə. Hər mühit üçün təhlükəsiz standart dəyərləri saxlayır.', sample: '{\n  "Email": { "Host": "localhost", "Port": 25 }\n}' },
  { title: 'appsettings.{Env}.json', text: 'Cari mühit üçün üstə yüklənir (<code>ASPNETCORE_ENVIRONMENT</code> və ya <code>DOTNET_ENVIRONMENT</code> ilə təyin olunur).', sample: '// appsettings.Production.json\n{ "Email": { "Host": "smtp.mail.com" } }' },
  { title: 'İstifadəçi sirləri', text: 'Yalnız Development-də sirlər repozitoriyadan kənarda, istifadəçi profilinizdə yaşayır. Parolları heç vaxt commit etməyin.', sample: 'dotnet user-secrets set "Email:Password" "s3cret"' },
  { title: 'Mühit dəyişənləri', text: 'Konteynerlərdə və bulud hostinqində geniş yayılıb. İkiqat alt xətt <code>__</code> iç-içə bölmə deməkdir.', sample: 'Email__Port=587' },
  { title: 'Komanda sətri', text: 'Son təbəqə, ona görə qalan hər şeyin üstündən yazır. Birdəfəlik işə salmalar üçün əlverişlidir.', sample: 'dotnet run --Email:Host=test.local' },
  { title: 'Nəticə', text: 'Hər açar onu təyin edən ən yuxarı təbəqədən gəlir.', sample: 'Email:Host     = smtp.mail.com   (Production json)\nEmail:Port     = 587             (mühit dəyişəni)\nEmail:Password = s3cret          (istifadəçi sirləri)' }
]

const quiz = [
  { q: '<code>Email:Port</code>-u həm <code>appsettings.json</code>, həm də mühit dəyişəni təyin edir. Hansı qalib gəlir?', options: ['appsettings.json', 'Mühit dəyişəni', 'Hansı böyükdürsə', 'Başlanğıc uğursuz olur'], answer: 1, why: 'Sonra əlavə olunan mənbələr əvvəlkilərin üstündən yazır, mühit dəyişənləri isə JSON fayllarından sonra gəlir.' },
  { q: '<code>Email:Port</code> açarını mühit dəyişəni kimi necə yazırsınız?', options: ['<code>Email.Port</code>', '<code>Email__Port</code>', 'Yalnız <code>Email:Port</code>', '<code>EMAIL-PORT</code>'], answer: 1, why: 'Bir çox shell-də iki nöqtəyə icazə verilmir, ona görə ikiqat alt xətt bölmə ayırıcısını əvəz edir.' },
  { q: 'Niyə <code>$"Order {id} placed"</code> əvəzinə <code>LogInformation("Order {Id} placed", id)</code> yazmalı?', options: ['Daha qısadır', 'Id ayrıca axtarıla bilən sahə kimi saxlanılır və səviyyə söndürülübsə, sətir qurulmur', 'İnterpolyasiya loqlarda işləmir', 'Heç bir səbəb yoxdur'], answer: 1, why: 'Mesaj şablonları strukturlu məlumatı saxlayır, ona görə "Id = 42 olan bütün loqları" sorğulaya bilərsiniz.' },
  { q: 'İstehsaldakı verilənlər bazası parolu harada saxlanılmalıdır?', options: ['git-dəki appsettings.json-da', 'Key Vault kimi sirlər anbarında və ya platformanın təyin etdiyi mühit dəyişənində', 'Sabit kimi koda sərt yazılmış', 'Loq faylında'], answer: 1, why: 'Sirlər heç vaxt commit olunmamalıdır. Platformanın sirlər anbarından, lokalda isə user-secrets-dən istifadə edin.' }
]
</script>

<FlowAnim title="Konfiqurasiya təbəqələri, aşağıdan yuxarı" :stages="stages" />

## Dərinə

### Konfiqurasiyanı oxumaq

```csharp
var builder = WebApplication.CreateBuilder(args);   // bütün standart təbəqələri hazırlayır

string host = builder.Configuration["Email:Host"]!;
int port    = builder.Configuration.GetValue<int>("Email:Port");
string db   = builder.Configuration.GetConnectionString("Shop")!;   // "ConnectionStrings:Shop"
```

Xam sətirləri oxumaq işləyir, amma yazı səhvləri səssizcə uğursuz olur. Elə buna görə **seçimlərdən** (options) istifadə edirsiniz.

### Seçimlər şablonu

```csharp
public class EmailOptions
{
    public const string Section = "Email";
    [Required] public string Host { get; set; } = "";
    [Range(1, 65535)] public int Port { get; set; } = 25;
}

builder.Services
    .AddOptions<EmailOptions>()
    .BindConfiguration(EmailOptions.Section)
    .ValidateDataAnnotations()
    .ValidateOnStart();          // pis konfiqurasiya ilk e-poçtda yox, başlanğıcda uğursuz olur
```

```csharp
public class EmailSender(IOptions<EmailOptions> options)
{
    private readonly EmailOptions _o = options.Value;
}
```

| İnterfeys | Davranış |
|---|---|
| `IOptions<T>` | bir dəfə oxunur, singleton. Dəyişikliklər yenidən başlatma tələb edir |
| `IOptionsSnapshot<T>` | hər sorğuda yenidən oxunur (scoped) |
| `IOptionsMonitor<T>` | həmişə aktualdır, dəyişiklik bildirişi ilə |

### Loqun əsasları

```csharp
public class OrderService(ILogger<OrderService> logger)
{
    public void Place(Order o)
    {
        logger.LogInformation("Placing order {OrderId} for {Customer}", o.Id, o.CustomerId);
        try { /* ... */ }
        catch (Exception ex)
        {
            logger.LogError(ex, "Order {OrderId} failed", o.Id);
            throw;
        }
    }
}
```

`ILogger<T>` sinfin adını **kateqoriya** kimi istifadə edir, ona görə loqları sinfə görə filtrləyə bilərsiniz.

### Loq səviyyələri

| Səviyyə | Nə üçün |
|---|---|
| `Trace` / `Debug` | ətraflı diaqnostika, istehsalda adətən söndürülüb |
| `Information` | normal mərhələlər: "sifariş verildi", "tətbiq başladı" |
| `Warning` | qəribə, amma idarə olunan hal: təkrar cəhd, yavaş sorğu |
| `Error` | əməliyyat uğursuz oldu |
| `Critical` | tətbiq çətinlikdədir: disk dolub, verilənlər bazasına çatmaq olmur |

Hər kateqoriya üçün minimum səviyyələri konfiqurasiyada təyin edin:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "Shop.Orders": "Debug"
    }
  }
}
```

### Strukturlu loq

Mesaj şablonundakı `{OrderId}` sadəcə mətn yox, **adlı xassədir**. Serilog, Seq, Application Insights və ya OpenTelemetry kimi loq provayderləri onu sahə kimi saxlayır, ona görə milyonlarla sətir arasında `OrderId = 42` axtara bilərsiniz. Qaynar yollar üçün `[LoggerMessage]` mənbə generatoru yaddaş ayırmayan loq metodları yaradır:

```csharp
public static partial class Log
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Order {OrderId} placed")]
    public static partial void OrderPlaced(ILogger logger, int orderId);
}
```

## Tipik səhvlər

- **`appsettings.json`-da sirlər.** Onlar əbədi olaraq git tarixçəsində qalır. Lokalda user-secrets, istehsalda isə sirlər anbarı istifadə edin.
- **Loq çağırışlarında sətir interpolyasiyası.** Strukturu itirirsiniz və səviyyə söndürülsə belə formatlamanın xərcini ödəyirsiniz.
- **Həssas məlumatı loqa yazmaq:** parollar, tokenlər, tam kart nömrələri, şəxsi məlumatlar.
- **Hər yerdə `IConfiguration` oxumaq.** Seçim siniflərinə bağlayın və onları başlanğıcda yoxlayın.
- **`Information` səviyyəsində həddən artıq çox.** Hər döngü dövrəsini loqa yazmaq siqnalı basdırır və pula başa gəlir. Bunun üçün `Debug` istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [ASP.NET Core konveyeri →](/platform/aspnet-core-pipeline)
