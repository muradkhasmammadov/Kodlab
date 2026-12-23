# Dependency injection & hosting

<div class="tldr">
<b>In one sentence</b> Instead of a class creating the objects it needs with <code>new</code>, it <b>asks for them in its constructor</b>, and a <b>DI container</b> builds and hands over the right instances with the right lifetime.
</div>

Dependency injection (DI) is built into every modern .NET app: ASP.NET Core, worker services, MAUI and console apps using the Generic Host. It's what makes code **testable** (pass a fake in a test) and **flexible** (swap an implementation in one line), and it manages object lifetimes so you don't have to.

## Real-life analogy

<div class="analogy">

A chef who has to **grow their own vegetables, raise their own chickens and forge their own knives** before cooking (calling `new` for everything) is slow, and stuck with whatever they made.

In a real restaurant the chef just writes a **list of what they need**. The kitchen manager (the DI container) makes sure everything arrives: fresh ingredients for every order (**transient**), one set of pans per shift (**scoped**), and one big oven shared by everyone, all day (**singleton**).

</div>

## Watch it: how the container builds a graph

<script setup>
const stages = [
  { title: 'Register', text: 'At startup you tell the container <b>which class to use for each abstraction</b>, and how long each instance should live.', sample: 'builder.Services.AddSingleton<IClock, SystemClock>();\nbuilder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();\nbuilder.Services.AddTransient<OrderService>();' },
  { title: 'Request arrives', text: 'An HTTP request starts, and the host creates a new <b>scope</b> for it. Everything scoped is shared within this one request.', sample: 'GET /orders/42  → new scope' },
  { title: 'Resolve', text: 'An endpoint needs <code>OrderService</code>. The container looks at its constructor and sees that it needs an <code>IOrderRepository</code> and an <code>IClock</code>.', sample: 'public OrderService(IOrderRepository repo, IClock clock)' },
  { title: 'Build the graph', text: 'It resolves each dependency recursively: the <b>existing</b> singleton clock, a repository for this scope (created once per request), and a <b>new</b> OrderService.', sample: 'OrderService (new)\n ├─ SqlOrderRepository (per request)\n │   └─ AppDbContext (per request)\n └─ SystemClock (singleton)' },
  { title: 'Dispose', text: 'When the request ends, the scope is disposed, and so is everything scoped or transient that implements <code>IDisposable</code>, such as database connections.', sample: 'scope.Dispose()  → AppDbContext.Dispose()' }
]

const quiz = [
  { q: 'Which lifetime is right for an EF Core <code>DbContext</code> in a web app?', options: ['Singleton', 'Scoped', 'Transient', 'Static'], answer: 1, why: 'A DbContext tracks changes for one unit of work and isn\'t thread-safe, so one per request (scoped) is the standard.' },
  { q: 'A singleton takes a scoped service in its constructor. What is the problem?', options: ['None', 'The scoped service is captured forever and outlives its scope (a captive dependency)', 'It is slower', 'Scoped services can\'t have constructors'], answer: 1, why: 'The singleton lives for the whole app, so the "per request" object becomes shared by all requests. In Development the container throws to warn you.' },
  { q: 'Why is constructor injection better than <code>new SqlOrderRepository()</code> inside the class?', options: ['It is faster', 'The class depends on an abstraction, and tests can pass a fake', 'It uses less memory', 'The compiler requires it'], answer: 1, why: 'The class no longer decides which implementation to use, and that makes it reusable and testable.' },
  { q: 'What does "service locator" usually refer to?', options: ['A recommended pattern', 'Calling <code>provider.GetService&lt;T&gt;()</code> from inside business code, which hides its dependencies', 'The DI container\'s registration list', 'A logging feature'], answer: 1, why: 'Dependencies should be visible in the constructor. Pulling them from the container everywhere hides them and makes testing harder.' }
]
</script>

<FlowAnim title="From registration to a ready object" :stages="stages" />

## Deep dive

### Without and with DI

```csharp
// Without DI: hard-wired, untestable
public class OrderService
{
    private readonly SqlOrderRepository _repo = new("Server=prod;...");
}

// With DI: depends on a contract, receives it from outside
public class OrderService(IOrderRepository repo, ILogger<OrderService> logger)
{
    public async Task<Order?> Get(int id)
    {
        logger.LogInformation("Loading order {Id}", id);
        return await repo.FindAsync(id);
    }
}
```

In a test: `new OrderService(new FakeOrderRepository(), NullLogger<OrderService>.Instance)`. No database needed.

### Lifetimes

| Lifetime | One instance per... | Good for |
|---|---|---|
| `AddTransient` | every time it's requested | lightweight, stateless services |
| `AddScoped` | scope (one HTTP request) | `DbContext`, unit-of-work, per-request state |
| `AddSingleton` | whole application | caches, configuration, `HttpClient` handlers, clocks |

The golden rule: a service may only depend on services that live **at least as long** as it does. Singleton → scoped is a bug.

### The Generic Host

The host is the "engine" that wires everything together: DI, configuration, logging and background services.

```csharp
var builder = WebApplication.CreateBuilder(args);   // or Host.CreateApplicationBuilder(args)

builder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();
builder.Services.AddHostedService<CleanupWorker>(); // a background loop

var app = builder.Build();
app.MapGet("/orders/{id}", (int id, OrderService svc) => svc.Get(id));  // injected into the endpoint
app.Run();
```

### Background services

```csharp
public class CleanupWorker(IServiceScopeFactory scopes, ILogger<CleanupWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            using var scope = scopes.CreateScope();             // a hosted service is a singleton,
            var repo = scope.ServiceProvider.GetRequiredService<IOrderRepository>(); // so create a scope
            await repo.DeleteExpiredAsync(stop);
            await Task.Delay(TimeSpan.FromHours(1), stop);
        }
    }
}
```

### Other useful registrations

```csharp
services.AddKeyedSingleton<IStorage, S3Storage>("s3");           // several implementations by key
services.AddHttpClient<IWeatherClient, WeatherClient>();         // typed HttpClient, pooled handlers
services.TryAddSingleton<IClock, SystemClock>();                 // only if nothing is registered yet
services.AddSingleton<IRule, MaxAmountRule>();                   // several implementations
services.AddSingleton<IRule, BlockedCountryRule>();              // of the same interface
```

Inject `IEnumerable<IRule>` and you get **every** registered `IRule`, which is handy for plugin-style rules.

## Common mistakes

- **Captive dependencies:** a singleton holding a scoped `DbContext`. Create a scope or change the lifetime.
- **Service locator everywhere.** `GetService<T>()` inside business classes hides dependencies. Use constructor injection.
- **Constructors with 10+ dependencies.** The class does too much. Split it.
- **Creating `HttpClient` with `new` per call.** It exhausts sockets. Use `IHttpClientFactory` / `AddHttpClient`.
- **Doing heavy work in constructors.** Services are created often. Keep constructors cheap and do the work in methods.

<Quiz :questions="quiz" />

**Next:** [Configuration, logging & options →](/en/platform/configuration-and-logging)
