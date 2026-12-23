# Dependency injection və hosting

<div class="tldr">
<b>Bir cümlədə</b> Class ehtiyac duyduğu object-ləri <code>new</code> ilə özü yaratmaq əvəzinə <b>onları constructor-unda istəyir</b>, <b>DI container-i</b> isə düzgün instance-ləri düzgün lifetime ilə qurub verir.
</div>

Dependency injection (DI) hər müasir .NET tətbiqinə daxildir: ASP.NET Core, worker service-ləri, MAUI və Generic Host istifadə edən konsol tətbiqləri. Kodu **test edilə bilən** (testdə saxtasını ötürmək) və **çevik** (reallaşdırmanı bir sətirdə əvəz etmək) edən budur, həmçinin object-lərin ömrünü idarə edir ki, siz bununla məşğul olmayasınız.

## Həyatdan bənzətmə

<div class="analogy">

Yemək bişirməzdən əvvəl **öz tərəvəzini əkməli, öz toyuğunu bəsləməli və öz bıçağını döyməli olan aşpaz** (hər şey üçün `new` çağırmaq) yavaşdır və düzəltdiyi nə varsa, onunla qalır.

Real restoranda aşpaz sadəcə **ehtiyac duyduqlarının siyahısını** yazır. Mətbəx müdiri (DI container-i) hər şeyin gəlməsini təmin edir: hər sifariş üçün təzə inqrediyentlər (**transient**), hər növbə üçün bir dəst qazan (**scoped**) və bütün gün hamının paylaşdığı bir böyük soba (**singleton**).

</div>

## İzlə: container qrafiki necə qurur

<script setup>
const stages = [
  { title: 'Qeydiyyat', text: 'Başlanğıcda container-ə <b>hər abstraksiya üçün hansı class-ı istifadə edəcəyini</b> və hər instance-in nə qədər yaşayacağını deyirsiniz.', sample: 'builder.Services.AddSingleton<IClock, SystemClock>();\nbuilder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();\nbuilder.Services.AddTransient<OrderService>();' },
  { title: 'Request gəlir', text: 'HTTP request-i başlayır və host onun üçün yeni <b>əhatə</b> (scope) yaradır. Scoped olan hər şey bu bir request daxilində paylaşılır.', sample: 'GET /orders/42  → yeni scope' },
  { title: 'Həll et', text: 'Endpoint-ə <code>OrderService</code> lazımdır. Container onun constructor-una baxır və ona <code>IOrderRepository</code> və <code>IClock</code> lazım olduğunu görür.', sample: 'public OrderService(IOrderRepository repo, IClock clock)' },
  { title: 'Qrafiki qur', text: 'Hər asılılığı rekursiv həll edir: <b>mövcud</b> singleton saat, bu scope üçün repozitoriya (hər request-də bir dəfə yaradılır) və <b>yeni</b> OrderService.', sample: 'OrderService (yeni)\n ├─ SqlOrderRepository (hər request-ə bir)\n │   └─ AppDbContext (hər request-ə bir)\n └─ SystemClock (singleton)' },
  { title: 'Dispose', text: 'Request bitəndə scope dispose olunur, onunla birlikdə <code>IDisposable</code> reallaşdıran bütün scoped və transient object-lər də, məsələn, verilənlər bazası bağlantıları.', sample: 'scope.Dispose()  → AppDbContext.Dispose()' }
]

const quiz = [
  { q: 'Veb tətbiqdə EF Core <code>DbContext</code> üçün hansı lifetime düzgündür?', options: ['Singleton', 'Scoped', 'Transient', 'Static'], answer: 1, why: 'DbContext bir iş vahidi üçün dəyişiklikləri izləyir və thread üçün təhlükəsiz deyil, ona görə hər request-ə bir (scoped) standartdır.' },
  { q: 'Singleton öz constructor-unda scoped service qəbul edir. Problem nədir?', options: ['Heç biri', 'Scoped service əbədi tutulur və öz scope-undan çox yaşayır (captive dependency)', 'Daha yavaşdır', 'Scoped service-lərin constructor-u ola bilməz'], answer: 1, why: 'Singleton bütün tətbiq boyu yaşayır, ona görə "hər request-ə bir" object bütün sorğular arasında paylaşılır. Development mühitində container sizi xəbərdar etmək üçün exception atır.' },
  { q: 'Constructor injection-ı class-ın içində <code>new SqlOrderRepository()</code> yazmaqdan niyə yaxşıdır?', options: ['Daha sürətlidir', 'Class abstraksiyadan asılıdır və testlər saxtasını ötürə bilər', 'Daha az yaddaş istifadə edir', 'Compiler tələb edir'], answer: 1, why: 'Class artıq hansı reallaşdırmanı istifadə edəcəyinə qərar vermir və bu, onu təkrar istifadə edilə bilən və test edilə bilən edir.' },
  { q: '"Service locator" adətən nəyə deyilir?', options: ['Tövsiyə olunan şablona', 'Biznes kodunun içindən <code>provider.GetService&lt;T&gt;()</code> çağırmağa, bu da dependency-ləri gizlədir', 'DI container-inin qeydiyyat siyahısına', 'Log funksiyasına'], answer: 1, why: 'Dependency-lər constructor-da görünməlidir. Onları hər yerdə container-dən çəkmək gizlədir və test etməyi çətinləşdirir.' }
]
</script>

<FlowAnim title="Qeydiyyatdan hazır object-ə" :stages="stages" />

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

| Lifetime | Bir instance hər... | Nə üçün yaxşıdır |
|---|---|---|
| `AddTransient` | istənildiyi dəfə | yüngül, vəziyyətsiz service-lər |
| `AddScoped` | scope üçün (bir HTTP request-i) | `DbContext`, iş vahidi, request-ə aid vəziyyət |
| `AddSingleton` | bütün tətbiq üçün | cache-lər, configuration, `HttpClient` handler-ləri, saatlar |

Qızıl qayda: service yalnız özü qədər **ən azı uzun** yaşayan service-lərdən asılı ola bilər. Singleton → scoped səhvdir.

### Generic Host

Host hər şeyi bir-birinə bağlayan "mühərrikdir": DI, configuration, log və arxa fon service-ləri.

```csharp
var builder = WebApplication.CreateBuilder(args);   // və ya Host.CreateApplicationBuilder(args)

builder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();
builder.Services.AddHostedService<CleanupWorker>(); // arxa fon loop-u

var app = builder.Build();
app.MapGet("/orders/{id}", (int id, OrderService svc) => svc.Get(id));  // endpoint-ə injection olunur
app.Run();
```

### Arxa fon service-ləri

```csharp
public class CleanupWorker(IServiceScopeFactory scopes, ILogger<CleanupWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            using var scope = scopes.CreateScope();             // hosted service singleton-dur,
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
services.AddHttpClient<IWeatherClient, WeatherClient>();         // tipli HttpClient, pool olunmuş handler-lər
services.TryAddSingleton<IClock, SystemClock>();                 // yalnız hələ heç nə qeydiyyatda deyilsə
services.AddSingleton<IRule, MaxAmountRule>();                   // eyni interface-in
services.AddSingleton<IRule, BlockedCountryRule>();              // bir neçə reallaşdırması
```

`IEnumerable<IRule>` injection etsəniz, qeydiyyatdan keçmiş **hər** `IRule`-u alırsınız. Bu, plagin üslublu qaydalar üçün əlverişlidir.

## Tipik səhvlər

- **Captive dependency:** scoped `DbContext` saxlayan singleton. Scope yaradın və ya lifetime-ı dəyişin.
- **Hər yerdə service locator.** Biznes class-larının içində `GetService<T>()` dependency-ləri gizlədir. Constructor injection-ından istifadə edin.
- **10+ asılılığı olan constructor-lar.** Class çox iş görür. Onu bölün.
- **Hər çağırışda `HttpClient`-i `new` ilə yaratmaq.** Soketləri tükəndirir. `IHttpClientFactory` / `AddHttpClient` istifadə edin.
- **Constructor-larda ağır iş görmək.** Service-lər tez-tez yaradılır. Constructor-ları ucuz saxlayın və işi method-larda görün.

<Quiz :questions="quiz" />

**Növbəti:** [Configuration, logging və options →](/platform/configuration-and-logging)
