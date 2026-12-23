# Asılılıq inyeksiyası və hostinq

<div class="tldr">
<b>Bir cümlədə</b> Sinif ehtiyac duyduğu obyektləri <code>new</code> ilə özü yaratmaq əvəzinə <b>onları konstruktorunda istəyir</b>, <b>DI konteyneri</b> isə düzgün nümunələri düzgün ömür müddəti ilə qurub verir.
</div>

Asılılıq inyeksiyası (DI) hər müasir .NET tətbiqinə daxildir: ASP.NET Core, worker servisləri, MAUI və Generic Host istifadə edən konsol tətbiqləri. Kodu **test edilə bilən** (testdə saxtasını ötürmək) və **çevik** (reallaşdırmanı bir sətirdə əvəz etmək) edən budur, həmçinin obyektlərin ömrünü idarə edir ki, siz bununla məşğul olmayasınız.

## Həyatdan bənzətmə

<div class="analogy">

Yemək bişirməzdən əvvəl **öz tərəvəzini əkməli, öz toyuğunu bəsləməli və öz bıçağını döyməli olan aşpaz** (hər şey üçün `new` çağırmaq) yavaşdır və düzəltdiyi nə varsa, onunla qalır.

Real restoranda aşpaz sadəcə **ehtiyac duyduqlarının siyahısını** yazır. Mətbəx müdiri (DI konteyneri) hər şeyin gəlməsini təmin edir: hər sifariş üçün təzə inqrediyentlər (**transient**), hər növbə üçün bir dəst qazan (**scoped**) və bütün gün hamının paylaşdığı bir böyük soba (**singleton**).

</div>

## İzlə: konteyner qrafiki necə qurur

<script setup>
const stages = [
  { title: 'Qeydiyyat', text: 'Başlanğıcda konteynerə <b>hər abstraksiya üçün hansı sinfi istifadə edəcəyini</b> və hər nümunənin nə qədər yaşayacağını deyirsiniz.', sample: 'builder.Services.AddSingleton<IClock, SystemClock>();\nbuilder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();\nbuilder.Services.AddTransient<OrderService>();' },
  { title: 'Sorğu gəlir', text: 'HTTP sorğusu başlayır və host onun üçün yeni <b>əhatə</b> (scope) yaradır. Scoped olan hər şey bu bir sorğu daxilində paylaşılır.', sample: 'GET /orders/42  → yeni scope' },
  { title: 'Həll et', text: 'Endpoint-ə <code>OrderService</code> lazımdır. Konteyner onun konstruktoruna baxır və ona <code>IOrderRepository</code> və <code>IClock</code> lazım olduğunu görür.', sample: 'public OrderService(IOrderRepository repo, IClock clock)' },
  { title: 'Qrafiki qur', text: 'Hər asılılığı rekursiv həll edir: <b>mövcud</b> singleton saat, bu scope üçün repozitoriya (hər sorğuda bir dəfə yaradılır) və <b>yeni</b> OrderService.', sample: 'OrderService (yeni)\n ├─ SqlOrderRepository (hər sorğuya bir)\n │   └─ AppDbContext (hər sorğuya bir)\n └─ SystemClock (singleton)' },
  { title: 'Dispose', text: 'Sorğu bitəndə scope dispose olunur, onunla birlikdə <code>IDisposable</code> reallaşdıran bütün scoped və transient obyektlər də, məsələn, verilənlər bazası bağlantıları.', sample: 'scope.Dispose()  → AppDbContext.Dispose()' }
]

const quiz = [
  { q: 'Veb tətbiqdə EF Core <code>DbContext</code> üçün hansı ömür müddəti düzgündür?', options: ['Singleton', 'Scoped', 'Transient', 'Static'], answer: 1, why: 'DbContext bir iş vahidi üçün dəyişiklikləri izləyir və axın üçün təhlükəsiz deyil, ona görə hər sorğuya bir (scoped) standartdır.' },
  { q: 'Singleton öz konstruktorunda scoped servis qəbul edir. Problem nədir?', options: ['Heç biri', 'Scoped servis əbədi tutulur və öz scope-undan çox yaşayır (captive dependency)', 'Daha yavaşdır', 'Scoped servislərin konstruktoru ola bilməz'], answer: 1, why: 'Singleton bütün tətbiq boyu yaşayır, ona görə "hər sorğuya bir" obyekt bütün sorğular arasında paylaşılır. Development mühitində konteyner sizi xəbərdar etmək üçün istisna atır.' },
  { q: 'Konstruktor inyeksiyası sinfin içində <code>new SqlOrderRepository()</code> yazmaqdan niyə yaxşıdır?', options: ['Daha sürətlidir', 'Sinif abstraksiyadan asılıdır və testlər saxtasını ötürə bilər', 'Daha az yaddaş istifadə edir', 'Kompilyator tələb edir'], answer: 1, why: 'Sinif artıq hansı reallaşdırmanı istifadə edəcəyinə qərar vermir və bu, onu təkrar istifadə edilə bilən və test edilə bilən edir.' },
  { q: '"Service locator" adətən nəyə deyilir?', options: ['Tövsiyə olunan şablona', 'Biznes kodunun içindən <code>provider.GetService&lt;T&gt;()</code> çağırmağa, bu da asılılıqları gizlədir', 'DI konteynerinin qeydiyyat siyahısına', 'Loq funksiyasına'], answer: 1, why: 'Asılılıqlar konstruktorda görünməlidir. Onları hər yerdə konteynerdən çəkmək gizlədir və test etməyi çətinləşdirir.' }
]
</script>

<FlowAnim title="Qeydiyyatdan hazır obyektə" :stages="stages" />

## Dərinə

### DI olmadan və DI ilə

```csharp
// DI olmadan: sərt bağlı, test edilə bilməz
public class OrderService
{
    private readonly SqlOrderRepository _repo = new("Server=prod;...");
}

// DI ilə: müqavilədən asılıdır, onu kənardan alır
public class OrderService(IOrderRepository repo, ILogger<OrderService> logger)
{
    public async Task<Order?> Get(int id)
    {
        logger.LogInformation("Loading order {Id}", id);
        return await repo.FindAsync(id);
    }
}
```

Testdə: `new OrderService(new FakeOrderRepository(), NullLogger<OrderService>.Instance)`. Verilənlər bazası lazım deyil.

### Ömür müddətləri

| Ömür müddəti | Bir nümunə hər... | Nə üçün yaxşıdır |
|---|---|---|
| `AddTransient` | istənildiyi dəfə | yüngül, vəziyyətsiz servislər |
| `AddScoped` | scope üçün (bir HTTP sorğusu) | `DbContext`, iş vahidi, sorğuya aid vəziyyət |
| `AddSingleton` | bütün tətbiq üçün | keşlər, konfiqurasiya, `HttpClient` idarəediciləri, saatlar |

Qızıl qayda: servis yalnız özü qədər **ən azı uzun** yaşayan servislərdən asılı ola bilər. Singleton → scoped səhvdir.

### Generic Host

Host hər şeyi bir-birinə bağlayan "mühərrikdir": DI, konfiqurasiya, loq və arxa fon servisləri.

```csharp
var builder = WebApplication.CreateBuilder(args);   // və ya Host.CreateApplicationBuilder(args)

builder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();
builder.Services.AddHostedService<CleanupWorker>(); // arxa fon döngüsü

var app = builder.Build();
app.MapGet("/orders/{id}", (int id, OrderService svc) => svc.Get(id));  // endpoint-ə inyeksiya olunur
app.Run();
```

### Arxa fon servisləri

```csharp
public class CleanupWorker(IServiceScopeFactory scopes, ILogger<CleanupWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            using var scope = scopes.CreateScope();             // hosted servis singleton-dur,
            var repo = scope.ServiceProvider.GetRequiredService<IOrderRepository>(); // ona görə scope yarat
            await repo.DeleteExpiredAsync(stop);
            await Task.Delay(TimeSpan.FromHours(1), stop);
        }
    }
}
```

### Digər faydalı qeydiyyatlar

```csharp
services.AddKeyedSingleton<IStorage, S3Storage>("s3");           // açara görə bir neçə reallaşdırma
services.AddHttpClient<IWeatherClient, WeatherClient>();         // tipli HttpClient, hovuzlanmış idarəedicilər
services.TryAddSingleton<IClock, SystemClock>();                 // yalnız hələ heç nə qeydiyyatda deyilsə
services.AddSingleton<IRule, MaxAmountRule>();                   // eyni interfeysin
services.AddSingleton<IRule, BlockedCountryRule>();              // bir neçə reallaşdırması
```

`IEnumerable<IRule>` inyeksiya etsəniz, qeydiyyatdan keçmiş **hər** `IRule`-u alırsınız. Bu, plagin üslublu qaydalar üçün əlverişlidir.

## Tipik səhvlər

- **Captive dependency:** scoped `DbContext` saxlayan singleton. Scope yaradın və ya ömür müddətini dəyişin.
- **Hər yerdə service locator.** Biznes siniflərinin içində `GetService<T>()` asılılıqları gizlədir. Konstruktor inyeksiyasından istifadə edin.
- **10+ asılılığı olan konstruktorlar.** Sinif çox iş görür. Onu bölün.
- **Hər çağırışda `HttpClient`-i `new` ilə yaratmaq.** Soketləri tükəndirir. `IHttpClientFactory` / `AddHttpClient` istifadə edin.
- **Konstruktorlarda ağır iş görmək.** Servislər tez-tez yaradılır. Konstruktorları ucuz saxlayın və işi metodlarda görün.

<Quiz :questions="quiz" />

**Növbəti:** [Konfiqurasiya, loq və seçimlər →](/platform/configuration-and-logging)
