# Integration test-lər

<div class="tldr">
<b>Bir cümlədə</b> İnteqrasiya testləri <b>bir neçə real hissəni birlikdə</b> (API-niz, onun DI quraşdırması, middleware, real verilənlər bazası) işə salır və onların bütöv halda həqiqətən işlədiyini sübut edir. Fake-lərlə yazılmış unit testlər bunu göstərə bilməz.
</div>

Unit testlər hər hissənin ayrılıqda işlədiyini sübut edir. Amma çoxlu səhv hissələrin **arasında** yaşayır: çatışmayan DI qeydiyyatı, səhv route, SQL-ə çevrilə bilməyən EF request-i, səhv yerdə olan middleware. İnteqrasiya testləri real şeyi yaddaşda, real (birdəfəlik) verilənlər bazası ilə işə salaraq bunları tutur.

## Real bənzətmə

<div class="analogy">

Unit testlər hər **avtomobil hissəsinin** stend üzərində işlədiyini yoxlamaqdır: mühərrik işləyir, əyləclər sıxır, radio oxuyur. İnteqrasiya testi isə **sınaq sürüşüdür**: hamısını bir yerə yığıb məhəllədə bir dövrə vurursunuz. Əyləc pedalının əslində əyləclərə bağlı olmadığını belə öyrənirsiniz.

</div>

## İzlə: real tətbiqdən keçən test request-i

<script setup>
const stages = [
  { title: 'Verilənlər bazasını başlat', text: 'Testcontainers yalnız bu test işi üçün Docker container-ində <b>real</b> SQL Server və ya PostgreSQL başladır. Sonra o, atılır.', sample: 'var db = new PostgreSqlBuilder().Build();\nawait db.StartAsync();' },
  { title: 'Tətbiqi yaddaşda başlat', text: '<code>WebApplicationFactory&lt;Program&gt;</code> sizin <b>real</b> <code>Program.cs</code>-inizi işə salır: eyni DI, middleware və endpoint-lər, amma şəbəkə portu əvəzinə yaddaşdaxili serverlə.', sample: 'var factory = new WebApplicationFactory<Program>()\n    .WithWebHostBuilder(b => b.UseSetting(\n        "ConnectionStrings:Shop", db.GetConnectionString()));' },
  { title: 'Yalnız kənarları dəyiş', text: 'Yalnız testdə istifadə edə bilmədiyinizi, məsələn, xarici ödəniş API-ni əvəz edirsiniz və qalan hər şeyi real saxlayırsınız.', sample: 'b.ConfigureTestServices(s =>\n    s.AddSingleton<IPaymentGateway, FakeGateway>());' },
  { title: 'Request göndər', text: '<code>HttpClient</code> routing, model binding, yoxlama, service-iniz və EF Core vasitəsilə real verilənlər bazasına gedən request göndərir.', sample: 'var res = await client.PostAsJsonAsync("/orders",\n    new { customerId = 1, total = 40 });' },
  { title: 'Başdan-sona yoxla', text: 'HTTP statusunu, JSON gövdəsini və hətta verilənlər bazasına həqiqətən nə yazıldığını yoxlayın.', sample: 'Assert.Equal(HttpStatusCode.Created, res.StatusCode);\nvar saved = await dbContext.Orders.SingleAsync();\nAssert.Equal(40, saved.Total);' }
]

// Memory animation
const memTitle = 'Bir tətbiq, çox test'
const memCode = `public class OrdersApiTests
    : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public OrdersApiTests(WebApplicationFactory<Program> factory)
        => _client = factory.CreateClient();

    [Fact] public async Task Get_returns_200() { /* GET /orders/1 */ }
    [Fact] public async Task Unknown_returns_404() { /* GET /orders/999 */ }
}`
const yF = (g) => [{ id: '#1', type: 'WebApplicationFactory', fields: [{ name: 'Server', ref: '#2' }], garbage: g }, { id: '#2', type: 'TestServer', value: 'app + DI + middleware', garbage: g }]
const yT = (t, c, g) => [{ id: t, type: 'OrdersApiTests', fields: [{ name: '_client', ref: c }], garbage: g }, { id: c, type: 'HttpClient', fields: [{ name: 'sends to', ref: '#2' }], garbage: g }]
const yS = (name, t) => [{ frame: 'xUnit runner', vars: [{ name: 'fixture', ref: '#1' }] }, ...(name ? [{ frame: name, vars: [{ name: 'this', ref: t }] }] : [])]
const memSteps = [
  { line: 2, badge: 'fixture', text: 'xUnit fixture-ı bu class-ın bütün testləri üçün <b>bir dəfə</b> yaradır. Bütün tətbiq (DI container, middleware-lər) yaddaşda bir dəfə qurulur.', stack: yS(), heap: yF(), output: [] },
  { line: 7, badge: 'test 1', text: 'Birinci test üçün yeni test object-i yaranır və fixture constructor-a verilir. <code>CreateClient()</code> şəbəkəsiz, birbaşa yaddaşdakı server-ə gedən <code>HttpClient</code> verir.', stack: yS('Get_returns_200', '#3'), heap: [...yF(), ...yT('#3', '#4')], output: [] },
  { line: 9, text: 'Request real şəbəkədən keçmir: yaddaşdakı <code>TestServer</code> onu tətbiqin pipeline-ına ötürür.', stack: yS('Get_returns_200', '#3'), heap: [...yF(), ...yT('#3', '#4')], output: ['GET /orders/1 → 200'] },
  { line: 10, badge: 'test 2', text: 'İkinci test yeni test object-i və yeni client alır, amma <b>eyni</b> factory və server istifadə olunur. Tətbiqi hər test üçün yenidən qurmaq yavaş olardı.', stack: yS('Unknown_returns_404', '#5'), heap: [...yF(), ...yT('#3', '#4', true), ...yT('#5', '#6')], output: ['GET /orders/1 → 200', 'GET /orders/999 → 404'] },
  { line: 11, badge: 'Dispose', text: 'Class-ın bütün testləri bitəndə fixture Dispose olunur: server dayanır və hamısı garbage olur.', stack: [], heap: [...yF(true), ...yT('#3', '#4', true), ...yT('#5', '#6', true)], output: ['GET /orders/1 → 200', 'GET /orders/999 → 404'] }
]

const quiz = [
  { q: '<code>WebApplicationFactory&lt;Program&gt;</code> nə edir?', options: ['Hər service-i mock edir', 'Real tətbiqinizi yaddaşda başladır və onun üçün sizə HttpClient verir', 'Serverə yerləşdirir', 'Unit testlər yaradır'], answer: 1, why: 'O, real başlanğıc kodunuzu, DI-ni və middleware-i yaddaşdaxili test serverinə qarşı işə salır.' },
  { q: 'Niyə EF Core InMemory provayderi əvəzinə real verilənlər bazası (məsələn, Testcontainers) üstündür?', options: ['Daha sürətlidir', 'InMemory provayderi SQL kimi davranmır: məhdudiyyət yoxdur, transaction yoxdur, request çevrilməsi fərqlidir', 'InMemory hər şey üçün köhnəlib', 'Heç bir səbəb yoxdur'], answer: 1, why: 'Testlər InMemory-də keçir, amma real verilənlər bazasında uğursuz olur. İstehsalda işlətdiyinizə qarşı test edin.' },
  { q: 'Unit testin buraxdığı hansı səhvi inteqrasiya testi daha çox ehtimalla tutur?', options: ['Səhv if şərti', 'DI-də heç vaxt qeydiyyatdan keçməmiş service', 'Loop-da bir artıq/bir əskik səhvi', 'Variable adında yazı səhvi'], answer: 1, why: 'Unit testlər class-ları əl ilə qurur, ona görə çatışmayan qeydiyyat yalnız real container qrafiki quranda üzə çıxır.' },
  { q: 'İnteqrasiya testləri verilənlər bazası vasitəsilə bir-birinə təsir etməməsi üçün nə etməlidir?', options: ['Təsadüfi ardıcıllıqla işləmək', 'Testlər arasında məlumatı sıfırlamaq (transaction-lar, Respawn və ya təzə verilənlər bazası)', 'Heç vaxt məlumat yazmamaq', 'Yalnız bir test istifadə etmək'], answer: 1, why: 'Ortaq məlumat testləri ardıcıllıqdan asılı və etibarsız edir. Hər testə təmiz, məlum başlanğıc vəziyyəti verin.' }
]
</script>

<FlowAnim title="Yaddaşda başdan-sona test" :stages="stages" />

## Yaddaşda nə baş verir

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Dərinə

### Test piramidası

```text
        /\        az      başdan-sona / UI testləri (yavaş, kövrək, yüksək inam)
       /  \
      /----\      bir qədər  inteqrasiya testləri (real tətbiq + real verilənlər bazası)
     /      \
    /--------\    çox     unit testlər (sürətli, təcrid olunmuş)
```

Məntiq üçün çoxlu sürətli unit test, bağlantılar və məlumata giriş üçün möhkəm inteqrasiya testləri qatı və kritik istifadəçi yolları üçün bir neçə başdan-sona test.

### Tam API testi

```csharp
public class OrdersApiTests(ShopApiFactory factory) : IClassFixture<ShopApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Creating_an_order_returns_201_and_saves_it()
    {
        var response = await _client.PostAsJsonAsync("/orders", new { customerId = 1, total = 40m });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var order = await response.Content.ReadFromJsonAsync<OrderDto>();
        Assert.Equal(40m, order!.Total);
    }

    [Fact]
    public async Task Unknown_order_returns_404()
    {
        var response = await _client.GetAsync("/orders/999999");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
```

`IClassFixture` class-dakı bütün testlər arasında **bir** factory-ni (bir başladılmış tətbiq və bir verilənlər bazası container-i) paylaşır, çünki onları başlatmaq yavaş hissədir.

### Factory

```csharp
public class ShopApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _db = new PostgreSqlBuilder().Build();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Shop", _db.GetConnectionString());
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IPaymentGateway>();
            services.AddSingleton<IPaymentGateway, AlwaysApprovesGateway>();
        });
    }

    public async Task InitializeAsync()
    {
        await _db.StartAsync();
        using var scope = Services.CreateScope();
        await scope.ServiceProvider.GetRequiredService<ShopContext>().Database.MigrateAsync();
    }

    public new Task DisposeAsync() => _db.DisposeAsync().AsTask();
}
```

`Program` üst səviyyəli ifadələrdən istifadə edirsə, test layihəsi ona reference edə bilsin deyə `Program.cs`-in sonuna `public partial class Program;` əlavə edin.

### Testlərdə autentifikasiya

Sabit istifadəçini daxil edən test autentifikasiya handler-ini qeydiyyatdan keçirin ki, qorunan endpoint-ləri real tokenlər olmadan çağırmaq mümkün olsun. Sonra həm "icazəli", həm də "qadağan" halı üçün testlər əlavə edin.

### Testləri müstəqil saxlamaq

- Hər testi transaction-a bükün və geri qaytarın, və ya
- **Respawn** kimi alətlə testlər arasında cədvəlləri sıfırlayın, və ya
- hər test üçün unikal məlumat yaradın (yeni müştəri ID-ləri) və heç vaxt cədvəlin boş olduğunu fərz etməyin.

### Nəyi inteqrasiya testi ilə yoxlamalı

- Hər endpoint-in **uğurlu yolu** və onun ən vacib uğursuzluq kodları (400, 401, 404, 409).
- **Repozitoriya sorğuları**: SQL çevrilməsi sürprizləri orada yaşayır.
- **Başlanğıc**: sadəcə tətbiqi başladan bir test çatışmayan configuration və qeydiyyatları tutur.

## Tipik səhvlər

- **EF InMemory provayderindən istifadə edib** sorğuların SQL Server-də işlədiyinə inanmaq.
- Bir-birinin məlumatından və ya icra ardıcıllığından **asılı olan testlər**.
- **Hər test üçün yeni tətbiq başlatmaq.** Factory-ni fixture-lərlə paylaşın. Bu, çox vaxt 10 dəfə sürətlidir.
- **Həddən artıq çox şeyi əvəz etmək.** Verilənlər bazasını, service-ləri və repozitoriyaları saxta etsəniz, bu, inteqrasiya testi yox, yavaş unit testdir.
- **Yalnız başdan-sona testlər.** Onlar yavaş və kövrəkdir. Məntiqin çoxunu unit testlərlə əhatə edin.

<Quiz :questions="quiz" />

**Növbəti:** [Debugging və diagnostics →](/testing/debugging-and-diagnostics)
