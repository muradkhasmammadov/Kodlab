# ASP.NET Core pipeline

<div class="tldr">
<b>Bir cümlədə</b> Hər HTTP request-i <b>middleware zəncirindən</b> keçir: hər biri request üzərində iş görə, onu <code>next()</code> ilə ötürə və geri qayıdan cavab üzərində iş görə bilər, ta ki <b>endpoint</b> cavabı yaradana qədər.
</div>

Request ASP.NET Core tətbiqinə çatanda sizin kodunuz işləməzdən əvvəl çox şey baş verir: HTTPS-ə yönləndirmə, static fayllar, routing, autentifikasiya, avtorizasiya. Bunların hər biri **middleware** komponentidir və onların **ardıcıllığı** tətbiqinizin necə davranacağını müəyyən edir. Pipeline-ı görən kimi "niyə istifadəçim həmişə anonimdir?" kimi suallara cavab vermək asanlaşır.

## Real bənzətmə

<div class="analogy">

**Hava limanında təhlükəsizlik yoxlamasını** düşünün. Sərnişin (request) sabit ardıcıllıqla bir sıra yoxlama məntəqəsindən keçir: bilet yoxlaması, pasport nəzarəti, təhlükəsizlik skaneri, çıxış qapısı. İstənilən məntəqə sizi **dayandıra** bilər (pasport yoxdursa, geri qaytarılırsınız: qısa qapanma). Keçsəniz, növbətisinə göndərilirsiniz. Geri qayıdanda (cavab) bəzilərindən yenidən, **tərs ardıcıllıqla** keçirsiniz: gömrük, baqaj.

Çıxış qapısını pasport nəzarətindən əvvələ qoysanız, hər kəs təyyarəyə minə bilər. Middleware ardıcıllığı da məhz belə vacibdir.

</div>

## İzlə: pipeline-dan keçən request

<script setup>
const code = `var app = builder.Build();

app.Use(async (ctx, next) =>
{
    var sw = Stopwatch.StartNew();
    await next();                       // pipeline-ın qalan hissəsinə ötür
    Console.WriteLine($"{ctx.Request.Path} took {sw.ElapsedMilliseconds} ms");
});

app.UseExceptionHandler("/error");
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/orders/{id}", (int id) => new { id, total = 99 })
   .RequireAuthorization();

app.Run();`

// Memory: every middleware gets the same per-request HttpContext object.
const CTX = { name: 'ctx', type: 'HttpContext', ref: '#1' }
const V = { Timing: [CTX, { name: 'sw', type: 'Stopwatch', ref: '#2' }], Endpoint: [{ name: 'id', type: 'int', value: '7' }, { name: 'result', ref: '#4' }] }
const P = (...names) => names.map((n) => ({ frame: n, vars: V[n] || [CTX] }))
const C = (user, resp) => ({ id: '#1', type: 'HttpContext', fields: [{ name: 'Request', value: 'GET /orders/7' }, user ? { name: 'User', ref: '#3' } : { name: 'User', value: '-' }, { name: 'Response', value: resp || '-' }] })
const SW = { id: '#2', type: 'Stopwatch', value: 'running' }
const USER = { id: '#3', type: 'ClaimsPrincipal', fields: [{ name: 'Name', value: '"aysel"' }] }
const RES = { id: '#4', type: '{ id, total }', fields: [{ name: 'id', value: '7' }, { name: 'total', value: '99' }] }
const steps = [
  { line: 1, text: 'Başlanğıcda middleware-lər <code>Use...</code> çağırdığınız <b>ardıcıllıqla</b> bir zəncirə yığılır. <code>GET /orders/7</code> request-i gəlir. Kestrel bu request üçün heap-də bir <b>HttpContext</b> object-i yaradır: request, user və response məlumatı orada toplanır.', stack: P('Kestrel'), heap: [C()], output: [] },
  { line: 5, badge: '→ vaxt ölçmə', text: 'Birinci middleware saniyəölçəni işə salır, sonra <code>next()</code> çağırır. Onun kodu indi <b>dayanıb</b> və özündən sonrakı hər şeyi gözləyir.', stack: P('Kestrel', 'Timing'), heap: [C(), SW], output: [] },
  { line: 10, badge: '→ exception handler-i', text: 'Exception handler-i qalan hissəni try/catch-ə bükür. Aşağıda nəsə exception atsa, xətanı təmiz 500 cavabına çevirir.', stack: P('Kestrel', 'Timing', 'ExceptionHandler'), heap: [C(), SW], output: [] },
  { line: 11, badge: '→ autentifikasiya', text: 'Autentifikasiya cookie-ni və ya bearer tokeni oxuyur və <code>HttpContext.User</code>-i doldurur. O, "sən <b>kimsən</b>?" sualına cavab verir, amma heç kimi bloklamır. Heap-də <code>ClaimsPrincipal</code> yaranır və <code>ctx.User</code> ona işarə edir.', stack: P('Kestrel', 'Timing', 'ExceptionHandler', 'Authentication'), heap: [C(true), SW, USER], output: [] },
  { line: 12, badge: '→ avtorizasiya', text: 'Avtorizasiya endpoint-in siyasətini yoxlayır: "<b>sənə icazə varmı?</b>" Anonim istifadəçi burada 401 ilə <b>qısa qapanardı</b> və endpoint heç işləməzdi.', stack: P('Kestrel', 'Timing', 'ExceptionHandler', 'Authentication', 'Authorization'), heap: [C(true), SW, USER], output: [] },
  { line: 14, badge: 'endpoint', text: 'Routing <code>/orders/{id}</code>-ni uyğunlaşdırdı və <code>id = 7</code> bağladı. Endpoint işləyir və cavaba JSON yazır. Endpoint-in qaytardığı anonim object də heap-dədir. Hər middleware eyni <code>ctx</code>-ni (#1) görür: onlar məlumatı bir-birinə bu object vasitəsilə ötürür.', stack: P('Kestrel', 'Timing', 'ExceptionHandler', 'Authentication', 'Authorization', 'Endpoint'), heap: [C(true, '200 · JSON'), SW, USER, RES], output: [] },
  { line: 7, badge: '← geri çıxış', text: 'Cavab eyni middleware-lərdən tərs ardıcıllıqla <b>geri</b> keçir. Vaxt ölçən middleware <code>await next()</code>-dən sonra davam edir və müddəti log-a yazır.', stack: P('Kestrel', 'Timing'), heap: [C(true, '200 · JSON'), SW, USER], output: ['/orders/7 took 3 ms'] },
  { line: 16, text: 'Kestrel müştəriyə <code>{"id":7,"total":99}</code> ilə <code>200 OK</code> göndərir.', stack: P('Kestrel'), heap: [C(true, '200 · JSON'), USER], output: ['/orders/7 took 3 ms', 'HTTP 200 {"id":7,"total":99}'] }
]

const quiz = [
  { q: 'Niyə <code>UseAuthentication()</code> <code>UseAuthorization()</code>-dan əvvəl gəlməlidir?', options: ['Əlifba sırası', 'Avtorizasiyaya istifadəçinin kim olduğunu bilmək lazımdır, bunu isə autentifikasiya hazırlayır', 'Fərqi yoxdur', 'Yalnız performans üçün'], answer: 1, why: 'Avtorizasiya birinci işləsə, istifadəçi hələ anonimdir, ona görə hər qorunan endpoint 401 qaytarır.' },
  { q: 'Middleware <code>next()</code> çağırmırsa, bu nə deməkdir?', options: ['Səhvdir', 'Qısa qapanır: pipeline-ın qalan hissəsi və endpoint işləmir', 'next avtomatik çağırılır', 'Request təkrarlanır'], answer: 1, why: 'Static fayllar, CORS preflight cavabları və avtorizasiya uğursuzluqları request-i məhz belə tez bitirir.' },
  { q: 'Exception handler-i middleware-i harada olmalıdır?', options: ['Ən sonda', 'Əvvələ yaxın, ondan sonrakı hər şeyi əhatə etsin deyə', 'Endpoint-lərdən sonra', 'İstənilən yerdə'], answer: 1, why: 'Middleware yalnız pipeline-da özündən sonra gələn komponentlərin atdığı exception-ları tuta bilər.' },
  { q: 'Middleware-də <code>await next()</code>-dən sonra yazılmış kod nə vaxt işləyir?', options: ['Endpoint-dən əvvəl', 'Pipeline-ın qalan hissəsi cavabı yaratdıqdan sonra', 'Heç vaxt', 'Başqa request-də'], answer: 1, why: 'Middleware pipeline-ın qalan hissəsini əhatə edir. next()-dən əvvəlki kod request-i, sonrakı kod isə cavabı görür.' }
]
</script>

<Stepper title="GET /orders/7, içəri və çölə" :code="code" :steps="steps" />

## Dərinə

### Minimal `Program.cs`

```csharp
var builder = WebApplication.CreateBuilder(args);

// 1. service-ləri qeydiyyatdan keçir (DI)
builder.Services.AddAuthentication().AddJwtBearer();
builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();

var app = builder.Build();

// 2. pipeline-ı qur (ardıcıllıq vacibdir!)
app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

// 3. endpoint-ləri bağla
app.MapGet("/", () => "Hello");
app.Run();
```

**Əvvəl service-lər, sonra pipeline, sonra endpoint-lər.** Demək olar ki, hər ASP.NET Core tətbiqinin forması budur.

### Öz middleware-inizi yazmaq

Yuxarıdakı kimi `app.Use` ilə yerindəcə və ya class kimi:

```csharp
public class CorrelationIdMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        var id = ctx.Request.Headers["X-Correlation-Id"].FirstOrDefault() ?? Guid.NewGuid().ToString();
        ctx.Response.Headers["X-Correlation-Id"] = id;
        await next(ctx);
    }
}

app.UseMiddleware<CorrelationIdMiddleware>();
```

### Endpoint-lər: minimal API-lər və controller-lər

```csharp
var orders = app.MapGroup("/orders").RequireAuthorization();

orders.MapGet("/{id:int}", async (int id, IOrderRepository repo) =>
    await repo.FindAsync(id) is { } o ? Results.Ok(o) : Results.NotFound());

orders.MapPost("/", async (CreateOrder cmd, OrderService svc) =>
{
    var order = await svc.CreateAsync(cmd);
    return Results.Created($"/orders/{order.Id}", order);
});
```

Parameter-lər **avtomatik bağlanır**: route dəyərləri (`id`), JSON gövdələri (`CreateOrder`), query string-lər, başlıqlar və DI-dən service-lər (`IOrderRepository`). Controller-lər (`[ApiController]` class-ları) eyni işi attribute-lərlə görür və eyni pipeline-ın sonunda yerləşir.

### Tipik middleware ardıcıllığı

1. Exception-ların idarəsi / HSTS
2. HTTPS-ə yönləndirmə
3. Static fayllar (`.css`, `.js` və şəkillər üçün qısa qapanır)
4. Routing (minimal API-lərdə gizli)
5. CORS
6. Autentifikasiya
7. Avtorizasiya
8. Rate limiting, çıxış cache-i
9. Endpoint-lər

### `HttpContext`

Hər request bir `HttpContext` alır: orada `Request` (yol, başlıqlar, gövdə), `Response`, `User`, `RequestServices` (request-in DI scope-u) və `RequestAborted` (müştəri bağlantını kəsəndə istifadə olunan ləğvetmə tokeni) var. Endpoint-lərinizə və async çağırışlara `CancellationToken` ötürün ki, tərk edilmiş sorğular iş görməyi dayandırsın.

## Tipik səhvlər

- **Səhv ardıcıllıq:** autentifikasiyadan əvvəl avtorizasiya və ya ən sonda exception handler-i.
- Cavab artıq göndərilməyə başlayanda **`next()`-dən sonra cavaba yazmaq**. Bu, "headers are read-only" exception-ını atır.
- **Endpoint-lərdə bloklayan çağırışlar** (`.Result`, `Thread.Sleep`) yük altında thread pool-u ac qoyur. Sona qədər async qalın.
- **Kök endpoint-lər.** Biznes məntiqi service-lərə aiddir, ona görə endpoint sadəcə bağlamalı, çağırmalı və qaytarmalıdır.
- **`CancellationToken`-ə məhəl qoymamaq**, nəticədə server müştərinin artıq imtina etdiyi sorğular üzərində işləməyə davam edir.

<Quiz :questions="quiz" />

**Növbəti:** [Entity Framework Core →](/platform/ef-core)
