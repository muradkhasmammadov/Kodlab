# Integration tests

<div class="tldr">
<b>In one sentence</b> Integration tests run <b>several real pieces together</b> (your API, its DI setup, middleware, a real database) to prove they actually work as a whole, which unit tests with fakes can't show.
</div>

Unit tests prove each part works on its own. But plenty of bugs live **between** the parts: a missing DI registration, a wrong route, an EF query that can't be translated to SQL, a middleware in the wrong order. Integration tests catch those by running the real thing, in memory, with a real (throwaway) database.

## Real-life analogy

<div class="analogy">

Unit tests are checking that each **car part** works on the bench: the engine runs, the brakes squeeze, the radio plays. An integration test is the **test drive**: you put it all together and drive around the block. That's how you find out the brake pedal isn't actually connected to the brakes.

</div>

## Watch it: a test request through the real app

<script setup>
const stages = [
  { title: 'Start the database', text: 'Testcontainers starts a <b>real</b> SQL Server or PostgreSQL in a Docker container, just for this test run. It\'s thrown away afterwards.', sample: 'var db = new PostgreSqlBuilder().Build();\nawait db.StartAsync();' },
  { title: 'Boot the app in memory', text: '<code>WebApplicationFactory&lt;Program&gt;</code> runs your <b>real</b> <code>Program.cs</code>: the same DI, middleware and endpoints, but with an in-memory server instead of a network port.', sample: 'var factory = new WebApplicationFactory<Program>()\n    .WithWebHostBuilder(b => b.UseSetting(\n        "ConnectionStrings:Shop", db.GetConnectionString()));' },
  { title: 'Swap only the edges', text: 'You replace only what you can\'t use in a test, such as the external payment API, and keep everything else real.', sample: 'b.ConfigureTestServices(s =>\n    s.AddSingleton<IPaymentGateway, FakeGateway>());' },
  { title: 'Send a request', text: 'An <code>HttpClient</code> sends a request that goes through routing, model binding, validation, your service and EF Core to the real database.', sample: 'var res = await client.PostAsJsonAsync("/orders",\n    new { customerId = 1, total = 40 });' },
  { title: 'Assert end to end', text: 'Check the HTTP status, the JSON body, and even what was actually written to the database.', sample: 'Assert.Equal(HttpStatusCode.Created, res.StatusCode);\nvar saved = await dbContext.Orders.SingleAsync();\nAssert.Equal(40, saved.Total);' }
]

// Memory animation
const memTitle = 'One app, many tests'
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
  { line: 2, badge: 'fixture', text: 'xUnit creates the fixture <b>once</b> for all tests in this class. The whole app (DI container, middleware) is built in memory a single time.', stack: yS(), heap: yF(), output: [] },
  { line: 7, badge: 'test 1', text: 'A new test object is created for the first test and the fixture is passed to its constructor. <code>CreateClient()</code> returns an <code>HttpClient</code> that talks straight to the in-memory server, with no network.', stack: yS('Get_returns_200', '#3'), heap: [...yF(), ...yT('#3', '#4')], output: [] },
  { line: 9, text: 'The request never touches a real network: the in-memory <code>TestServer</code> hands it to the app\'s pipeline.', stack: yS('Get_returns_200', '#3'), heap: [...yF(), ...yT('#3', '#4')], output: ['GET /orders/1 → 200'] },
  { line: 10, badge: 'test 2', text: 'The second test gets a new test object and a new client, but the <b>same</b> factory and server. Rebuilding the app for every test would be slow.', stack: yS('Unknown_returns_404', '#5'), heap: [...yF(), ...yT('#3', '#4', true), ...yT('#5', '#6')], output: ['GET /orders/1 → 200', 'GET /orders/999 → 404'] },
  { line: 11, badge: 'Dispose', text: 'When every test in the class has finished, the fixture is disposed: the server stops and everything becomes garbage.', stack: [], heap: [...yF(true), ...yT('#3', '#4', true), ...yT('#5', '#6', true)], output: ['GET /orders/1 → 200', 'GET /orders/999 → 404'] }
]

const quiz = [
  { q: 'What does <code>WebApplicationFactory&lt;Program&gt;</code> do?', options: ['Mocks every service', 'Boots your real app in memory and gives you an HttpClient for it', 'Deploys to a server', 'Generates unit tests'], answer: 1, why: 'It runs your real startup code, DI and middleware against an in-memory test server.' },
  { q: 'Why prefer a real database (for example Testcontainers) over the EF Core InMemory provider?', options: ['It is faster', 'The InMemory provider doesn\'t behave like SQL: no constraints, no transactions, different query translation', 'InMemory is deprecated for everything', 'No reason'], answer: 1, why: 'Tests pass against InMemory but fail against the real database. Test against what you run in production.' },
  { q: 'Which bug is an integration test most likely to catch that a unit test misses?', options: ['A wrong if condition', 'A service that was never registered in DI', 'An off-by-one in a loop', 'A typo in a variable name'], answer: 1, why: 'Unit tests construct classes by hand, so a missing registration only shows up when the real container builds the graph.' },
  { q: 'How should integration tests avoid affecting each other through the database?', options: ['Run them in a random order', 'Reset the data between tests (transactions, Respawn, or a fresh database)', 'Never write data', 'Use one test only'], answer: 1, why: 'Shared data makes tests order-dependent and flaky. Give each test a clean, known starting state.' }
]
</script>

<FlowAnim title="An end-to-end test, in memory" :stages="stages" />

## What happens in memory

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Deep dive

### The test pyramid

```text
        /\        few   end-to-end / UI tests (slow, brittle, high confidence)
       /  \
      /----\      some  integration tests (real app + real database)
     /      \
    /--------\    many  unit tests (fast, isolated)
```

Lots of fast unit tests for logic, a solid layer of integration tests for wiring and data access, and a handful of end-to-end tests for critical user journeys.

### A complete API test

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

`IClassFixture` shares **one** factory (one booted app and one database container) across all tests in the class, because starting them is the slow part.

### The factory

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

If `Program` uses top-level statements, add `public partial class Program;` at the bottom of `Program.cs` so the test project can reference it.

### Authentication in tests

Register a test authentication handler that signs in a fixed user, so protected endpoints can be called without real tokens. Then add tests for both the "allowed" and the "forbidden" case.

### Keeping tests independent

- Wrap each test in a transaction and roll it back, or
- reset tables between tests with a tool like **Respawn**, or
- create unique data per test (new customer IDs) and never assume an empty table.

### What to integration-test

- Every endpoint's **happy path** and its most important failure codes (400, 401, 404, 409).
- **Repository queries**: they're where SQL translation surprises live.
- **Startup**: one test that simply boots the app catches missing configuration and registrations.

## Common mistakes

- **Using the EF InMemory provider** and believing the queries work on SQL Server.
- **Tests that depend on each other's data** or on execution order.
- **Booting a new app per test.** Share the factory with fixtures. It's often 10× faster.
- **Replacing too much.** If you fake the database, the services and the repositories, it's a slow unit test, not an integration test.
- **Only end-to-end tests.** They're slow and brittle. Keep most logic covered by unit tests.

<Quiz :questions="quiz" />

**Next:** [Debugging & diagnostics →](/en/testing/debugging-and-diagnostics)
