# ASP.NET Core pipeline

<div class="tldr">
<b>In one sentence</b> Every HTTP request passes through a <b>chain of middleware</b>, each of which can act on the request, pass it on with <code>next()</code>, and act on the response on its way back, until an <b>endpoint</b> produces the response.
</div>

When a request hits an ASP.NET Core app, a lot happens before your code runs: HTTPS redirection, static files, routing, authentication, authorization. Each of those is a **middleware** component, and their **order** decides how your app behaves. Once you see the pipeline, things like "why is my user always anonymous?" become easy to answer.

## Real-life analogy

<div class="analogy">

Think of **airport security**. A passenger (the request) goes through a series of checkpoints in a fixed order: ticket check, passport control, security scan, the gate. Any checkpoint can **stop** you (no passport: you're turned back, a short-circuit). If you pass, you're sent to the next one. On the way back (the response), you go through some of them again in **reverse order**: customs, baggage claim.

Put the gate before passport control and anyone can board. Middleware order matters in exactly the same way.

</div>

## Watch it: a request through the pipeline

<script setup>
const code = `var app = builder.Build();

app.Use(async (ctx, next) =>
{
    var sw = Stopwatch.StartNew();
    await next();                       // pass to the rest of the pipeline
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
  { line: 1, text: 'At startup the middleware is assembled into one chain, <b>in the order you call</b> <code>Use...</code>. A request <code>GET /orders/7</code> arrives. Kestrel creates one <b>HttpContext</b> object on the heap for this request: request, user and response data all collect there.', stack: P('Kestrel'), heap: [C()], output: [] },
  { line: 5, badge: '→ timing', text: 'The first middleware starts a stopwatch, then calls <code>next()</code>. Its code is now <b>paused</b>, waiting for everything after it.', stack: P('Kestrel', 'Timing'), heap: [C(), SW], output: [] },
  { line: 10, badge: '→ exception handler', text: 'The exception handler wraps the rest in a try/catch. If anything below throws, it turns the error into a clean 500 response.', stack: P('Kestrel', 'Timing', 'ExceptionHandler'), heap: [C(), SW], output: [] },
  { line: 11, badge: '→ authentication', text: 'Authentication reads the cookie or bearer token and fills <code>HttpContext.User</code>. It answers "<b>who</b> are you?" but doesn\'t block anyone. A <code>ClaimsPrincipal</code> is created on the heap and <code>ctx.User</code> points to it.', stack: P('Kestrel', 'Timing', 'ExceptionHandler', 'Authentication'), heap: [C(true), SW, USER], output: [] },
  { line: 12, badge: '→ authorization', text: 'Authorization checks the endpoint\'s policy: "<b>are you allowed?</b>" An anonymous user would be <b>short-circuited</b> here with a 401, and the endpoint would never run.', stack: P('Kestrel', 'Timing', 'ExceptionHandler', 'Authentication', 'Authorization'), heap: [C(true), SW, USER], output: [] },
  { line: 14, badge: 'endpoint', text: 'Routing matched <code>/orders/{id}</code>, binding <code>id = 7</code>. The endpoint runs and writes JSON to the response. The anonymous object the endpoint returns lives on the heap too. Every middleware sees the same <code>ctx</code> (#1): that object is how they pass data along.', stack: P('Kestrel', 'Timing', 'ExceptionHandler', 'Authentication', 'Authorization', 'Endpoint'), heap: [C(true, '200 · JSON'), SW, USER, RES], output: [] },
  { line: 7, badge: '← back out', text: 'The response travels back <b>out</b> through the same middleware in reverse order. The timing middleware resumes after <code>await next()</code> and logs the duration.', stack: P('Kestrel', 'Timing'), heap: [C(true, '200 · JSON'), SW, USER], output: ['/orders/7 took 3 ms'] },
  { line: 16, text: 'Kestrel sends <code>200 OK</code> with <code>{"id":7,"total":99}</code> to the client.', stack: P('Kestrel'), heap: [C(true, '200 · JSON'), USER], output: ['/orders/7 took 3 ms', 'HTTP 200 {"id":7,"total":99}'] }
]

const quiz = [
  { q: 'Why must <code>UseAuthentication()</code> come before <code>UseAuthorization()</code>?', options: ['Alphabetical order', 'Authorization needs to know who the user is, and authentication sets that up', 'It doesn\'t matter', 'For performance only'], answer: 1, why: 'If authorization runs first, the user is still anonymous, so every protected endpoint returns 401.' },
  { q: 'What does it mean when a middleware does not call <code>next()</code>?', options: ['A bug', 'It short-circuits: the rest of the pipeline and the endpoint don\'t run', 'next is called automatically', 'The request is retried'], answer: 1, why: 'That is how static files, CORS preflight responses and authorization failures end a request early.' },
  { q: 'Where should the exception handler middleware go?', options: ['At the very end', 'Near the start, so it wraps everything after it', 'After the endpoints', 'Anywhere'], answer: 1, why: 'Middleware can only catch exceptions thrown by components that come after it in the pipeline.' },
  { q: 'Code placed after <code>await next()</code> in a middleware runs...', options: ['Before the endpoint', 'After the rest of the pipeline has produced the response', 'Never', 'On a different request'], answer: 1, why: 'Middleware wraps the rest of the pipeline. Code before next() sees the request, code after it sees the response.' }
]
</script>

<Stepper title="GET /orders/7, in and out" :code="code" :steps="steps" />

## Deep dive

### The minimal `Program.cs`

```csharp
var builder = WebApplication.CreateBuilder(args);

// 1. register services (DI)
builder.Services.AddAuthentication().AddJwtBearer();
builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();

var app = builder.Build();

// 2. build the pipeline (order matters!)
app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

// 3. map endpoints
app.MapGet("/", () => "Hello");
app.Run();
```

**Services first, then the pipeline, then the endpoints.** That's the shape of almost every ASP.NET Core app.

### Writing your own middleware

Inline, with `app.Use`, as above, or as a class:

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

### Endpoints: minimal APIs and controllers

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

Parameters are **bound automatically**: route values (`id`), JSON bodies (`CreateOrder`), query strings, headers, and services from DI (`IOrderRepository`). Controllers (`[ApiController]` classes) do the same thing with attributes, and they sit at the end of the same pipeline.

### A typical middleware order

1. Exception handling / HSTS
2. HTTPS redirection
3. Static files (short-circuits for `.css`, `.js` and images)
4. Routing (implicit in minimal APIs)
5. CORS
6. Authentication
7. Authorization
8. Rate limiting, output caching
9. Endpoints

### `HttpContext`

Every request gets one `HttpContext`, which holds the `Request` (path, headers, body), the `Response`, the `User`, `RequestServices` (the request's DI scope) and `RequestAborted` (a cancellation token for when the client disconnects). Pass `CancellationToken` into your endpoints and async calls so abandoned requests stop doing work.

## Common mistakes

- **Wrong order:** authorization before authentication, or the exception handler at the end.
- **Writing to the response after `next()`** when the response has already started sending. It throws "headers are read-only".
- **Blocking calls in endpoints** (`.Result`, `Thread.Sleep`) starve the thread pool under load. Stay async all the way.
- **Fat endpoints.** Business logic belongs in services, so the endpoint should just bind, call and return.
- **Ignoring `CancellationToken`**, so the server keeps working on requests the client has already given up on.

<Quiz :questions="quiz" />

**Next:** [Entity Framework Core →](/en/platform/ef-core)
