# Configuration, logging və options

<div class="tldr">
<b>Bir cümlədə</b> .NET parameter-ləri <b>qat-qat mənbələrdən</b> (JSON faylları, environment variable-ları, sirlər, komanda sətri) bir configuration-da birləşdirir, bölmələri <b>tipli seçim class-larına</b> bağlayır və tətbiqin nə etdiyini <b>strukturlu log</b> vasitəsilə qeyd edir.
</div>

Connection string-i və ya API URL-ni koda sərt yazmaq hər mühit üçün tətbiqi yenidən qurmaq deməkdir. Configuration **eyni build-in** fərqli parameter-lərlə noutbukunuzda, test mühitində və istehsalda işləməsinə imkan verir. Log isə gecə saat 3-də nəsə səhv gedəndə nə baş verdiyini öyrənmək üsuludur.

## Real bənzətmə

<div class="analogy">

Configuration proyektordakı **şəffaf təbəqələr** kimi işləyir. Ən alt təbəqədə standart dəyərlər var (`appsettings.json`). Üstünə bu mühit üçün təbəqə gəlir (`appsettings.Production.json`), sonra environment variable-ları, sonra komanda sətri argument-ləri. Təbəqələr üst-üstə düşəndə **ən üstdəki qalib gəlir** və gördüyünüz birləşmiş şəkildir.

Log isə **uçuş qeydiyyatçısıdır** (qara qutu): baş verənləri daim yazır ki, müstəntiqlər event-dən sonra onları təkrar izləyə bilsin.

</div>

## İzlə: hansı dəyər qalib gəlir?

<script setup>
const stages = [
  { title: 'appsettings.json', text: 'Mənbə nəzarətinə commit olunan əsas təbəqə. Hər mühit üçün təhlükəsiz standart dəyərləri saxlayır.', sample: '{\n  "Email": { "Host": "localhost", "Port": 25 }\n}' },
  { title: 'appsettings.{Env}.json', text: 'Cari mühit üçün üstə yüklənir (<code>ASPNETCORE_ENVIRONMENT</code> və ya <code>DOTNET_ENVIRONMENT</code> ilə təyin olunur).', sample: '// appsettings.Production.json\n{ "Email": { "Host": "smtp.mail.com" } }' },
  { title: 'İstifadəçi sirləri', text: 'Yalnız Development-də sirlər repozitoriyadan kənarda, istifadəçi profilinizdə yaşayır. Parolları heç vaxt commit etməyin.', sample: 'dotnet user-secrets set "Email:Password" "s3cret"' },
  { title: 'Environment variable-ları', text: 'Container-lərdə və bulud hostinqində geniş yayılıb. İkiqat alt xətt <code>__</code> iç-içə bölmə deməkdir.', sample: 'Email__Port=587' },
  { title: 'Komanda sətri', text: 'Son təbəqə, ona görə qalan hər şeyin üstündən yazır. Birdəfəlik işə salmalar üçün əlverişlidir.', sample: 'dotnet run --Email:Host=test.local' },
  { title: 'Nəticə', text: 'Hər açar onu təyin edən ən yuxarı təbəqədən gəlir.', sample: 'Email:Host     = smtp.mail.com   (Production json)\nEmail:Port     = 587             (environment variable-ı)\nEmail:Password = s3cret          (istifadəçi sirləri)' }
]

// Memory animation
const memTitle = 'Log yazmaq nə qədər yaddaş ayırır'
const memCode = `int orderId = 42;
decimal total = 99.5m;

logger.LogInformation("Order {Id} costs {Total}", orderId, total);

logger.LogDebug("Cache miss for {Id}", orderId);   // Debug is off`
const yS = [{ frame: 'Main', vars: [{ name: 'orderId', type: 'int', value: '42' }, { name: 'total', type: 'decimal', value: '99.5' }] }]
const yA = (g) => [{ id: '#1', type: 'object[2]', fields: [{ name: '[0]', ref: '#2' }, { name: '[1]', ref: '#3' }], garbage: g }, { id: '#2', type: 'boxed int', value: '42', garbage: g }, { id: '#3', type: 'boxed decimal', value: '99.5', garbage: g }]
const yMsg = (g) => ({ id: '#4', type: 'string', value: '"Order 42 costs 99.5"', garbage: g })
const yB = (g) => [{ id: '#5', type: 'object[1]', fields: [{ name: '[0]', ref: '#6' }], garbage: g }, { id: '#6', type: 'boxed int', value: '42', garbage: g }]
const memSteps = [
  { line: 2, text: 'Hər iki dəyər value type-dır və stack-dədir. Heap boşdur.', stack: yS, heap: [], output: [] },
  { line: 4, badge: 'params object[]', text: '<code>LogInformation</code> argument-ləri <code>params object[]</code> kimi qəbul edir. Ona görə array yaranır və hər iki dəyər <b>boxing</b> olunur: 3 allocation.', stack: yS, heap: yA(), output: [] },
  { line: 4, text: 'Mesaj formatlanıb yazılır. Hazır mətn də yeni string-dir.', stack: yS, heap: [...yA(), yMsg()], output: ['info: Order 42 costs 99.5'] },
  { line: 6, badge: 'Debug söndürülüb', text: 'Debug səviyyəsi söndürülüb, heç nə yazılmayacaq. Amma array və boxing <b>çağırışdan əvvəl</b> baş verir, ona görə 2 allocation yenə də olur. Əvvəlki object-lər artıq garbage-dir.', stack: yS, heap: [...yA(true), yMsg(true), ...yB()], output: ['info: Order 42 costs 99.5'] },
  { line: 6, text: 'Log yazılmadı, object-lər isə dərhal garbage oldu. Tez-tez işləyən kodda bunun qarşısını <code>[LoggerMessage]</code> source generator-u alır: o, səviyyəni əvvəlcə yoxlayır və dəyərləri boxing etmədən ötürür.', stack: yS, heap: [...yA(true), yMsg(true), ...yB(true)], output: ['info: Order 42 costs 99.5'] }
]

const quiz = [
  { q: '<code>Email:Port</code>-u həm <code>appsettings.json</code>, həm də environment variable-ı təyin edir. Hansı qalib gəlir?', options: ['appsettings.json', 'Environment variable-ı', 'Hansı böyükdürsə', 'Başlanğıc uğursuz olur'], answer: 1, why: 'Sonra əlavə olunan mənbələr əvvəlkilərin üstündən yazır, environment variable-ları isə JSON fayllarından sonra gəlir.' },
  { q: '<code>Email:Port</code> açarını environment variable-ı kimi necə yazırsınız?', options: ['<code>Email.Port</code>', '<code>Email__Port</code>', 'Yalnız <code>Email:Port</code>', '<code>EMAIL-PORT</code>'], answer: 1, why: 'Bir çox shell-də iki nöqtəyə icazə verilmir, ona görə ikiqat alt xətt bölmə ayırıcısını əvəz edir.' },
  { q: 'Niyə <code>$"Order {id} placed"</code> əvəzinə <code>LogInformation("Order {Id} placed", id)</code> yazmalı?', options: ['Daha qısadır', 'Id ayrıca axtarıla bilən field kimi saxlanılır və səviyyə söndürülübsə, string qurulmur', 'Interpolation log-larda işləmir', 'Heç bir səbəb yoxdur'], answer: 1, why: 'Mesaj şablonları strukturlu məlumatı saxlayır, ona görə "Id = 42 olan bütün log-ları" sorğulaya bilərsiniz.' },
  { q: 'İstehsaldakı verilənlər bazası parolu harada saxlanılmalıdır?', options: ['git-dəki appsettings.json-da', 'Key Vault kimi sirlər anbarında və ya platformanın təyin etdiyi environment variable-ında', 'Sabit kimi koda sərt yazılmış', 'Log faylında'], answer: 1, why: 'Sirlər heç vaxt commit olunmamalıdır. Platformanın sirlər anbarından, lokalda isə user-secrets-dən istifadə edin.' }
]
</script>

<FlowAnim title="Configuration təbəqələri, aşağıdan yuxarı" :stages="stages" />

## Yaddaşda nə baş verir

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Dərinə

### Configuration-ı oxumaq

```csharp
var builder = WebApplication.CreateBuilder(args);   // bütün standart təbəqələri hazırlayır

string host = builder.Configuration["Email:Host"]!;
int port    = builder.Configuration.GetValue<int>("Email:Port");
string db   = builder.Configuration.GetConnectionString("Shop")!;   // "ConnectionStrings:Shop"
```

Xam string-ləri oxumaq işləyir, amma yazı səhvləri səssizcə uğursuz olur. Elə buna görə **seçimlərdən** (options) istifadə edirsiniz.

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
    .ValidateOnStart();          // pis configuration ilk e-poçtda yox, başlanğıcda uğursuz olur
```

```csharp
public class EmailSender(IOptions<EmailOptions> options)
{
    private readonly EmailOptions _o = options.Value;
}
```

| Interface | Davranış |
|---|---|
| `IOptions<T>` | bir dəfə oxunur, singleton. Dəyişikliklər yenidən başlatma tələb edir |
| `IOptionsSnapshot<T>` | hər request-də yenidən oxunur (scoped) |
| `IOptionsMonitor<T>` | həmişə aktualdır, dəyişiklik bildirişi ilə |

### Log-un əsasları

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

`ILogger<T>` class-ın adını **kateqoriya** kimi istifadə edir, ona görə log-ları class-a görə filtrləyə bilərsiniz.

### Log səviyyələri

| Səviyyə | Nə üçün |
|---|---|
| `Trace` / `Debug` | ətraflı diaqnostika, istehsalda adətən söndürülüb |
| `Information` | normal mərhələlər: "sifariş verildi", "tətbiq başladı" |
| `Warning` | qəribə, amma idarə olunan hal: təkrar cəhd, yavaş request |
| `Error` | əməliyyat uğursuz oldu |
| `Critical` | tətbiq çətinlikdədir: disk dolub, verilənlər bazasına çatmaq olmur |

Hər kateqoriya üçün minimum səviyyələri configuration-da təyin edin:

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

### Strukturlu log

Mesaj şablonundakı `{OrderId}` sadəcə mətn yox, **adlı property-dir**. Serilog, Seq, Application Insights və ya OpenTelemetry kimi log provayderləri onu field kimi saxlayır, ona görə milyonlarla sətir arasında `OrderId = 42` axtara bilərsiniz. Qaynar yollar üçün `[LoggerMessage]` source generator yaddaş allocate etməyən log method-ları yaradır:

```csharp
public static partial class Log
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Order {OrderId} placed")]
    public static partial void OrderPlaced(ILogger logger, int orderId);
}
```

## Tipik səhvlər

- **`appsettings.json`-da sirlər.** Onlar əbədi olaraq git tarixçəsində qalır. Lokalda user-secrets, istehsalda isə sirlər anbarı istifadə edin.
- **Log çağırışlarında string interpolation-ı.** Strukturu itirirsiniz və səviyyə söndürülsə belə formatlamanın xərcini ödəyirsiniz.
- **Həssas məlumatı log-a yazmaq:** parollar, tokenlər, tam kart nömrələri, şəxsi məlumatlar.
- **Hər yerdə `IConfiguration` oxumaq.** Seçim class-larına bağlayın və onları başlanğıcda yoxlayın.
- **`Information` səviyyəsində həddən artıq çox.** Hər loop dövrəsini log-a yazmaq siqnalı basdırır və pula başa gəlir. Bunun üçün `Debug` istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [ASP.NET Core pipeline →](/platform/aspnet-core-pipeline)
