# Configuration, logging & options

<div class="tldr">
<b>In one sentence</b> .NET merges settings from <b>layered sources</b> (JSON files, environment variables, secrets, command line) into one configuration, binds sections to <b>typed options classes</b>, and records what the app does through <b>structured logging</b>.
</div>

Hard-coding a connection string or an API URL means rebuilding the app for every environment. Configuration lets the **same build** run on your laptop, in testing and in production with different settings. Logging is how you find out what happened when something goes wrong at 3 a.m.

## Real-life analogy

<div class="analogy">

Configuration works like **layers of transparent sheets** on an overhead projector. The bottom sheet has the defaults (`appsettings.json`). On top goes a sheet for this environment (`appsettings.Production.json`), then environment variables, then command-line arguments. Where sheets overlap, **the top one wins**, and what you see is the combined picture.

Logging is the **flight recorder**: it constantly writes down what is happening, so investigators can replay events after an incident.

</div>

## Watch it: which value wins?

<script setup>
const stages = [
  { title: 'appsettings.json', text: 'The base layer, committed to source control. It holds safe defaults for every environment.', sample: '{\n  "Email": { "Host": "localhost", "Port": 25 }\n}' },
  { title: 'appsettings.{Env}.json', text: 'Loaded on top for the current environment (set by <code>ASPNETCORE_ENVIRONMENT</code> or <code>DOTNET_ENVIRONMENT</code>).', sample: '// appsettings.Production.json\n{ "Email": { "Host": "smtp.mail.com" } }' },
  { title: 'User secrets', text: 'In Development only, secrets live outside the repository, in your user profile. Never commit passwords.', sample: 'dotnet user-secrets set "Email:Password" "s3cret"' },
  { title: 'Environment variables', text: 'Common in containers and cloud hosting. A double underscore <code>__</code> means a nested section.', sample: 'Email__Port=587' },
  { title: 'Command line', text: 'The last layer, so it overrides everything else. Handy for one-off runs.', sample: 'dotnet run --Email:Host=test.local' },
  { title: 'Result', text: 'Each key comes from the highest layer that sets it.', sample: 'Email:Host     = smtp.mail.com   (Production json)\nEmail:Port     = 587             (env var)\nEmail:Password = s3cret          (user secrets)' }
]

// Memory animation
const memTitle = 'What a log call allocates'
const memCode = `int orderId = 42;
decimal total = 99.5m;

logger.LogInformation("Order {Id} costs {Total}", orderId, total);

logger.LogDebug("Cache miss for {Id}", orderId);   // Debug is off`
const yS = [{ frame: 'Main', vars: [{ name: 'orderId', type: 'int', value: '42' }, { name: 'total', type: 'decimal', value: '99.5' }] }]
const yA = (g) => [{ id: '#1', type: 'object[2]', fields: [{ name: '[0]', ref: '#2' }, { name: '[1]', ref: '#3' }], garbage: g }, { id: '#2', type: 'boxed int', value: '42', garbage: g }, { id: '#3', type: 'boxed decimal', value: '99.5', garbage: g }]
const yMsg = (g) => ({ id: '#4', type: 'string', value: '"Order 42 costs 99.5"', garbage: g })
const yB = (g) => [{ id: '#5', type: 'object[1]', fields: [{ name: '[0]', ref: '#6' }], garbage: g }, { id: '#6', type: 'boxed int', value: '42', garbage: g }]
const memSteps = [
  { line: 2, text: 'Both values are value types and sit on the stack. The heap is empty.', stack: yS, heap: [], output: [] },
  { line: 4, badge: 'params object[]', text: '<code>LogInformation</code> takes its arguments as <code>params object[]</code>. So an array is created and both values are <b>boxed</b>: 3 allocations.', stack: yS, heap: yA(), output: [] },
  { line: 4, text: 'The message is formatted and written. The finished text is a new string as well.', stack: yS, heap: [...yA(), yMsg()], output: ['info: Order 42 costs 99.5'] },
  { line: 6, badge: 'Debug is off', text: 'The Debug level is off, so nothing will be written. But the array and the boxing happen <b>before the call</b>, so there are still 2 allocations. The earlier objects are garbage now.', stack: yS, heap: [...yA(true), yMsg(true), ...yB()], output: ['info: Order 42 costs 99.5'] },
  { line: 6, text: 'Nothing was logged, yet the objects became garbage straight away. In hot code the <code>[LoggerMessage]</code> source generator prevents this: it checks the level first and passes the values without boxing.', stack: yS, heap: [...yA(true), yMsg(true), ...yB(true)], output: ['info: Order 42 costs 99.5'] }
]

const quiz = [
  { q: 'Both <code>appsettings.json</code> and an environment variable set <code>Email:Port</code>. Which wins?', options: ['appsettings.json', 'The environment variable', 'Whichever is larger', 'Startup fails'], answer: 1, why: 'Sources added later override earlier ones, and environment variables come after the JSON files.' },
  { q: 'How do you write the key <code>Email:Port</code> as an environment variable?', options: ['<code>Email.Port</code>', '<code>Email__Port</code>', '<code>Email:Port</code> only', '<code>EMAIL-PORT</code>'], answer: 1, why: 'Colons aren\'t allowed in many shells, so a double underscore stands for the section separator.' },
  { q: 'Why write <code>LogInformation("Order {Id} placed", id)</code> instead of <code>$"Order {id} placed"</code>?', options: ['It is shorter', 'The Id is stored as a separate searchable field, and no string is built when the level is disabled', 'Interpolation doesn\'t work in logs', 'No reason'], answer: 1, why: 'Message templates keep structured data, so you can query "all logs where Id = 42".' },
  { q: 'Where should a production database password live?', options: ['appsettings.json in git', 'A secret store such as Key Vault, or an environment variable set by the platform', 'Hard-coded in a constant', 'In the log file'], answer: 1, why: 'Secrets must never be committed. Use the platform\'s secret store, and user-secrets locally.' }
]
</script>

<FlowAnim title="Configuration layers, bottom to top" :stages="stages" />

## What happens in memory

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Deep dive

### Reading configuration

```csharp
var builder = WebApplication.CreateBuilder(args);   // sets up all the default layers

string host = builder.Configuration["Email:Host"]!;
int port    = builder.Configuration.GetValue<int>("Email:Port");
string db   = builder.Configuration.GetConnectionString("Shop")!;   // "ConnectionStrings:Shop"
```

Reading raw strings works, but typos fail silently. That's why you use **options**.

### The options pattern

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
    .ValidateOnStart();          // a bad config fails at startup, not at the first email
```

```csharp
public class EmailSender(IOptions<EmailOptions> options)
{
    private readonly EmailOptions _o = options.Value;
}
```

| Interface | Behavior |
|---|---|
| `IOptions<T>` | read once, a singleton. Changes need a restart |
| `IOptionsSnapshot<T>` | re-read per request (scoped) |
| `IOptionsMonitor<T>` | always current, with a change notification |

### Logging basics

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

`ILogger<T>` uses the class name as the **category**, so you can filter logs by class.

### Log levels

| Level | Use for |
|---|---|
| `Trace` / `Debug` | detailed diagnostics, normally off in production |
| `Information` | normal milestones: "order placed", "app started" |
| `Warning` | something odd but handled: a retry, a slow query |
| `Error` | an operation failed |
| `Critical` | the app is in trouble: out of disk, can't reach the database |

Set minimum levels per category in configuration:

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

### Structured logging

`{OrderId}` in a message template is a **named property**, not just text. Log providers such as Serilog, Seq, Application Insights or OpenTelemetry store it as a field, so you can search `OrderId = 42` across millions of lines. For hot paths, the `[LoggerMessage]` source generator produces allocation-free logging methods:

```csharp
public static partial class Log
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Order {OrderId} placed")]
    public static partial void OrderPlaced(ILogger logger, int orderId);
}
```

## Common mistakes

- **Secrets in `appsettings.json`.** They end up in git history forever. Use user-secrets locally and a secret store in production.
- **String interpolation in log calls.** You lose structure and pay for formatting even when the level is off.
- **Logging sensitive data:** passwords, tokens, full card numbers, personal data.
- **Reading `IConfiguration` everywhere.** Bind to options classes and validate them at startup.
- **Too much at `Information`.** Logging every loop iteration buries the signal and costs money. Use `Debug` for that.

<Quiz :questions="quiz" />

**Next:** [ASP.NET Core pipeline →](/en/platform/aspnet-core-pipeline)
