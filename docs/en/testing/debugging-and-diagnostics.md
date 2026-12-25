# Debugging & diagnostics

<div class="tldr">
<b>In one sentence</b> Debugging is a <b>method, not luck</b>: reproduce the problem, read the evidence (stack traces, logs, the debugger), form a hypothesis, test it, and only then change the code. In production, metrics, traces and dumps take the debugger's place.
</div>

Every developer spends a large part of their time finding out why something doesn't work. The fastest debuggers aren't the ones who guess best. They have a **process** and know their tools: breakpoints, the call stack window, stack traces, and the `dotnet` diagnostic tools for problems that only happen in production.

## Real-life analogy

<div class="analogy">

Debugging is **detective work**. A good detective doesn't arrest the first suspect who looks guilty. They **secure the scene** (reproduce the bug), **collect evidence** (logs, the stack trace, variable values), form a **theory**, and look for proof that confirms or rules it out. The debugger is the detective's ability to **freeze time** and walk around the crime scene.

</div>

## Watch it: the debugging loop

<script setup>
const stages = [
  { title: 'Reproduce', text: 'Find reliable steps that trigger the bug. If you can\'t reproduce it, you can\'t prove you fixed it. Turn the steps into a <b>failing test</b> if you can.', sample: 'POST /orders with an empty cart → 500\n(happens every time)' },
  { title: 'Read the evidence', text: 'Read the <b>whole</b> exception: type, message, and the stack trace from the top. The top frame in <b>your</b> code is usually where to look.', sample: 'System.InvalidOperationException: Sequence contains no elements\n   at System.Linq.Enumerable.First[T](...)\n   at Shop.Orders.OrderService.CalculateTotal(Cart cart) in OrderService.cs:line 42' },
  { title: 'Hypothesis', text: 'Make a specific, testable guess. "Line 42 calls <code>First()</code> on an empty list of items."', sample: 'var cheapest = cart.Items.OrderBy(i => i.Price).First();' },
  { title: 'Test it', text: 'Set a breakpoint on line 42, reproduce, and inspect <code>cart.Items</code> in the debugger. Count = 0. Hypothesis confirmed.', sample: 'cart.Items   Count = 0' },
  { title: 'Fix and prove', text: 'Fix the cause, not the symptom, then run the failing test (now green) and the whole suite.', sample: 'if (cart.Items.Count == 0)\n    return Results.BadRequest("Cart is empty");' }
]

// Memory animation
const memTitle = 'A memory leak: a static event keeps objects alive'
const memCode = `static class Clock
{
    public static event Action? Tick;
}

class Widget
{
    public Widget() => Clock.Tick += OnTick;
    void OnTick() { }
}

for (int i = 0; i < 3; i++)
{
    var w = new Widget();
}
GC.Collect();`
const yS = (i, w) => [{ frame: 'Main', vars: [...(i ? [{ name: 'i', type: 'int', value: i }] : []), ...(w ? [{ name: 'w', type: 'Widget', ref: w }] : [])] }]
const yW = (id) => ({ id, type: 'Widget', value: 'subscribed' })
const yD = (...ids) => ({ id: '#1', type: 'Tick (static event)', fields: ids.map((r, k) => ({ name: 'handler ' + (k + 1), ref: r })) })
const memSteps = [
  { line: 12, text: 'Static fields and events live for the whole process. The GC treats them as <b>roots</b>: anything reachable from them stays alive too.', stack: yS('0'), heap: [] },
  { line: 8, badge: 'subscribe', text: 'The constructor subscribes the widget to the static <code>Tick</code> event. The event\'s delegate (#1) now holds a reference to the widget.', stack: yS('0', '#2'), heap: [yD('#2'), yW('#2')] },
  { line: 14, badge: 'i = 2', text: 'Each pass creates a new widget, which subscribes too. <code>w</code> points to the newest one, but the event still holds the old ones.', stack: yS('2', '#4'), heap: [yD('#2', '#3', '#4'), yW('#2'), yW('#3'), yW('#4')] },
  { line: 16, badge: 'GC.Collect()', text: 'The loop is over and <code>w</code> is gone. Yet the GC cannot collect any of them: the static event still references all three. None is garbage. This is a classic <b>memory leak</b>.', stack: yS(), heap: [yD('#2', '#3', '#4'), yW('#2'), yW('#3'), yW('#4')] },
  { line: 16, badge: 'diagnosis', text: 'In <code>dotnet-counters</code> this shows up as a heap size that keeps growing. <code>dotnet-gcdump</code> shows which root is holding the objects. The fix: <code>Clock.Tick -= OnTick</code> when a widget is done.', stack: yS(), heap: [yD('#2', '#3', '#4'), yW('#2'), yW('#3'), yW('#4')] }
]

const quiz = [
  { q: 'In a stack trace, which line usually points to the problem first?', options: ['The last line', 'The top-most line that is in your own code', 'Any line from System.Linq', 'The line count'], answer: 1, why: 'The top shows where the exception was thrown. Framework frames above your code tell you which call failed, and your frame tells you why it was called that way.' },
  { q: 'What does a <b>conditional breakpoint</b> do?', options: ['Breaks only when an expression is true, e.g. <code>order.Id == 42</code>', 'Breaks on every line', 'Breaks only in Release builds', 'Deletes itself'], answer: 0, why: 'Ideal for loops with thousands of iterations where only one item misbehaves.' },
  { q: 'An app in production slowly uses more and more memory. Which tool helps most?', options: ['A breakpoint', '<code>dotnet-counters</code> to watch the heap, then <code>dotnet-gcdump</code> to see what is holding memory', 'Console.WriteLine', 'Restarting it daily'], answer: 1, why: 'Counters confirm the trend; a GC dump shows which types and references keep objects alive.' },
  { q: 'Step Over (F10) vs Step Into (F11)?', options: ['Same thing', 'Over runs the whole call on the line; Into enters the called method', 'Into skips the line', 'Over restarts the program'], answer: 1, why: 'Step Into when you suspect the called method, Step Over when you trust it.' }
]
</script>

<FlowAnim title="Debugging is a loop, not a guess" :stages="stages" />

## What happens in memory

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Deep dive

### Debugger essentials

| Action | VS / Rider / VS Code | Use it to |
|---|---|---|
| Breakpoint | F9 | pause at a line |
| Continue | F5 | run to the next breakpoint |
| Step Over | F10 | run the current line |
| Step Into | F11 | go into the method being called |
| Step Out | Shift+F11 | finish the current method and return |
| Locals / Watch | window | see and evaluate variables |
| Call Stack | window | see **how** you got here; click a frame to inspect it |
| Immediate | window | run expressions while paused |

More powerful breakpoints:

- **Conditional:** `order.Total < 0`
- **Hit count:** break on the 500th time
- **Tracepoint / logpoint:** print a message without stopping, like a `Console.WriteLine` you don't have to remove
- **Exception settings:** break when an exception is **thrown**, before any `catch` swallows it

### Reading an exception properly

```text
System.NullReferenceException: Object reference not set to an instance of an object.
   at Shop.Billing.InvoiceBuilder.AddCustomer(Order order) in InvoiceBuilder.cs:line 18
   at Shop.Billing.InvoiceBuilder.Build(Order order) in InvoiceBuilder.cs:line 9
   at Shop.Api.InvoiceEndpoints.<>c.<Map>b__0_0(...) in InvoiceEndpoints.cs:line 14
```

1. **Type:** a null was dereferenced.
2. **Top frame:** `InvoiceBuilder.cs`, line 18.
3. **Read upward to find the path:** endpoint → `Build` → `AddCustomer`.
4. Check `InnerException` too. The real cause is often wrapped one level down.

### Diagnostics without a debugger

In production you can't pause the process. Use the `dotnet` diagnostic tools instead:

```bash
dotnet tool install -g dotnet-counters dotnet-trace dotnet-dump dotnet-gcdump

dotnet-counters monitor -n Shop.Api      # live CPU, GC, heap size, exceptions/sec, thread pool
dotnet-trace collect -n Shop.Api         # CPU profile: where is the time going?
dotnet-gcdump collect -n Shop.Api        # what is on the heap (memory leaks)
dotnet-dump collect -n Shop.Api          # full snapshot to analyse later (hangs, deadlocks)
dotnet-dump analyze core_123             # then: clrstack, dumpheap -stat, gcroot
```

| Symptom | Start with |
|---|---|
| High CPU | `dotnet-trace`, then a flame graph |
| Memory keeps growing | `dotnet-counters`, then `dotnet-gcdump` |
| App hangs / requests stuck | `dotnet-dump` and `clrstack -all` (look for `.Result` and `lock`) |
| Slow requests | distributed tracing (OpenTelemetry) |

### Observability: logs, metrics, traces

- **Logs:** what happened (see [Configuration, logging & options](/en/platform/configuration-and-logging)).
- **Metrics:** numbers over time: requests/sec, error rate, latency, GC pauses.
- **Traces:** one request's journey across services, with timings for each step.

**OpenTelemetry** collects all three in a standard format, and you can view them in dashboards such as Grafana, Jaeger, Application Insights or the .NET Aspire dashboard.

### Habits that prevent debugging

- Turn on **nullable reference types** and treat warnings as errors.
- **Validate inputs** at boundaries and fail fast with clear messages.
- Log with **context** (IDs, not just "error").
- Write a **regression test** for every bug you fix, so it can never come back unnoticed.

## Common mistakes

- **Changing code at random until it works.** You might hide the bug instead of fixing it.
- **Reading only the exception message**, not the stack trace and inner exception.
- **Debugging Release builds** without knowing that the optimiser has removed or reordered variables.
- **Leaving debug `Console.WriteLine`s** in committed code. Use logging or tracepoints.
- **"It works on my machine."** Compare configuration, data and versions between environments first.

<Quiz :questions="quiz" />

**Next:** [Module quiz: Testing & quality →](/en/quiz/testing)
