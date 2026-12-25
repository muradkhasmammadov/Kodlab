# Delegates, events & lambdas

<div class="tldr">
<b>In one sentence</b> A <b>delegate</b> is a variable that holds a <b>method</b>; a <b>lambda</b> (<code>x =&gt; x * 2</code>) is a quick way to write that method inline; an <b>event</b> is a delegate that outsiders can only subscribe to, not trigger.
</div>

Sometimes you want to pass **behavior**, not data: "sort these by price", "call me when the download finishes", "keep only the items where...". Delegates make functions into values you can store, pass and call later. LINQ, events, callbacks and ASP.NET Core's minimal APIs all rest on this one idea.

## Real-life analogy

<div class="analogy">

A delegate is like giving a restaurant your **phone number**. The restaurant doesn't know who you are or what you'll do. It just stores "a number to call when the table is ready" and calls it at the right moment.

An event is a **newsletter sign-up**: anyone can add or remove their address, but only the publisher can actually send the newsletter.

</div>

## Watch it: passing behavior around

<script setup>
const code = `int[] prices = { 5, 12, 8, 30 };

Func<int, bool> isCheap = p => p < 10;
int limit = 20;
Func<int, bool> underLimit = p => p < limit;

Console.WriteLine(Count(prices, isCheap));
limit = 100;
Console.WriteLine(Count(prices, underLimit));

static int Count(int[] xs, Func<int, bool> test)
{
    int n = 0;
    foreach (var x in xs) if (test(x)) n++;
    return n;
}`

const base = [{ name: 'prices', type: 'int[]', ref: '#1' }]
const heapA = [{ id: '#1', type: 'int[]', value: '{ 5, 12, 8, 30 }' }, { id: '#2', type: 'Func<int,bool>', fields: [{ name: 'code', value: 'p => p < 10' }] }]
const heapB = (lim) => [...heapA, { id: '#3', type: 'Closure', fields: [{ name: 'limit', value: lim }] }, { id: '#4', type: 'Func<int,bool>', fields: [{ name: 'code', value: 'p => p < limit' }, { name: 'target', ref: '#3' }] }]
const steps = [
  { line: 3, text: 'A lambda is turned into a <b>delegate object</b>. <code>isCheap</code> now holds a reference to "a method that takes an int and returns a bool".', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }] }], heap: heapA, output: [] },
  { line: 5, badge: 'closure', text: 'This lambda uses the outer variable <code>limit</code>. The compiler moves <code>limit</code> into a hidden <b>closure</b> object so the lambda can keep using it later. It captures the <b>variable</b>, not the value 20.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }, { name: 'limit', value: '→ closure' }, { name: 'underLimit', ref: '#4' }] }], heap: heapB('20'), output: [] },
  { line: 14, text: '<code>Count</code> receives the delegate as <code>test</code> and calls it for each price, without knowing what the test actually is. 5 and 8 pass.', stack: [{ frame: 'Main', vars: [...base] }, { frame: 'Count', vars: [{ name: 'xs', type: 'int[]', ref: '#1' }, { name: 'test', ref: '#2' }, { name: 'n', value: '2' }] }], heap: heapB('20'), output: [] },
  { line: 7, text: 'Prints <b>2</b>.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }, { name: 'underLimit', ref: '#4' }] }], heap: heapB('20'), output: ['2'] },
  { line: 8, text: 'Changing <code>limit</code> changes the closure\'s field, and the lambda will see it.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }, { name: 'underLimit', ref: '#4' }] }], heap: heapB('100'), output: ['2'] },
  { line: 9, text: 'Now every price is under 100, so it prints <b>4</b>, not 3. Captured variables are live, which is powerful and occasionally surprising.', stack: [{ frame: 'Main', vars: [...base, { name: 'isCheap', ref: '#2' }, { name: 'underLimit', ref: '#4' }] }], heap: heapB('100'), output: ['2', '4'] }
]

const evStages = [
  { title: 'Declare', text: 'The publisher declares an <code>event</code>. From outside, only <code>+=</code> and <code>-=</code> are allowed.', sample: 'class Downloader\n{\n    public event EventHandler<int>? Progress;\n}' },
  { title: 'Subscribe', text: 'Subscribers add handlers. The event keeps a list of delegates (a <b>multicast</b> delegate).', sample: 'dl.Progress += (s, pct) => bar.Value = pct;\ndl.Progress += (s, pct) => log.Write(pct);' },
  { title: 'Raise', text: 'Only the publisher can raise it. <code>?.Invoke</code> handles the case where nobody subscribed.', sample: 'Progress?.Invoke(this, 50);' },
  { title: 'Every handler runs', text: 'Handlers run one after another, synchronously, on the publisher\'s thread, in subscription order.', sample: '→ bar.Value = 50\n→ log.Write(50)' },
  { title: 'Unsubscribe', text: 'Remove handlers when the subscriber is done. The publisher holds a reference to each subscriber, which keeps it alive.', sample: 'dl.Progress -= handler;' }
]

const quiz = [
  { q: 'Which delegate type matches a method <code>bool IsValid(string s)</code>?', options: ['<code>Action&lt;string&gt;</code>', '<code>Func&lt;string, bool&gt;</code>', '<code>Func&lt;bool, string&gt;</code>', '<code>Predicate</code> with no type'], answer: 1, why: 'Func lists the parameter types first and the return type last. Action is for methods that return void.' },
  { q: 'What does this print? <code>var fs = new List&lt;Func&lt;int&gt;&gt;(); for (int i = 0; i &lt; 3; i++) fs.Add(() =&gt; i); Console.Write(fs[0]());</code>', options: ['0', '2', '3', 'It doesn\'t compile'], answer: 2, why: 'A <code>for</code> loop has one <code>i</code> variable shared by all the lambdas, and it is 3 when they run. (<code>foreach</code> creates a fresh variable each round, so it doesn\'t have this problem.)' },
  { q: 'What can code <b>outside</b> a class do with its <code>event</code>?', options: ['Raise it and subscribe', 'Only subscribe and unsubscribe', 'Replace all handlers with <code>=</code>', 'Nothing'], answer: 1, why: 'The <code>event</code> keyword restricts outsiders to <code>+=</code> and <code>-=</code>. Only the declaring class can invoke it or reset it.' },
  { q: 'A long-lived publisher has a short-lived subscriber that never unsubscribes. What happens?', options: ['Nothing', 'The subscriber can\'t be garbage collected: a memory leak', 'An exception is thrown', 'The handler stops being called'], answer: 1, why: 'The event holds a delegate that references the subscriber, keeping it reachable as long as the publisher lives.' }
]
</script>

<Stepper title="Lambdas, delegates and closures" :code="code" :steps="steps" />

## Events: publish and subscribe

<FlowAnim title="The life of an event" :stages="evStages" />

## Deep dive

### The built-in delegate types

You rarely declare your own delegate types. These cover almost everything:

| Type | Shape | Example |
|---|---|---|
| `Action` | no args, returns nothing | `Action log = () => Console.WriteLine("hi");` |
| `Action<T1, T2>` | args, returns nothing | `Action<string> greet = n => Console.WriteLine(n);` |
| `Func<TResult>` | no args, returns a value | `Func<DateTime> now = () => DateTime.UtcNow;` |
| `Func<T1, TResult>` | args, returns a value | `Func<int, int> square = x => x * x;` |
| `Predicate<T>` | one arg, returns bool | `Predicate<int> isEven = x => x % 2 == 0;` |

### Lambda syntax

```csharp
x => x * 2                         // one parameter, expression body
(a, b) => a + b                    // several parameters
() => Console.WriteLine("hi")      // no parameters
(int x, int y) => { var s = x + y; return s; }   // explicit types, block body
static x => x * 2                  // 'static': refuses to capture anything by accident
```

A method group works too: `names.ForEach(Console.WriteLine);`

### Delegates power LINQ

```csharp
var expensive = products
    .Where(p => p.Price > 100)         // Func<Product, bool>
    .OrderBy(p => p.Name)              // Func<Product, string>
    .Select(p => p.Name);              // Func<Product, string>
```

Each lambda is a little function that LINQ calls for every item. See [Collections & LINQ](/en/linq/deferred-execution).

### Closures, precisely

When a lambda uses a local variable from outside itself, the compiler:

1. creates a hidden class with that variable as a field,
2. makes the method and the lambda both use the field,
3. stores a reference to that object in the delegate.

That's why captured variables are **shared and live**, and why capturing allocates. In hot paths, `static` lambdas guarantee no capture.

### Writing your own event

```csharp
public class Thermostat
{
    public event EventHandler<double>? TooHot;

    public void Report(double temp)
    {
        if (temp > 30) TooHot?.Invoke(this, temp);
    }
}

var t = new Thermostat();
t.TooHot += (sender, temp) => Console.WriteLine($"Alert: {temp}°C");
t.Report(35);
```

The convention is `EventHandler<TArgs>`: a `sender` plus event data.

## Common mistakes

- **Forgetting to unsubscribe** from long-lived publishers: a classic .NET memory leak.
- **Capturing a loop variable in a `for` loop.** Copy it into a local first (`int copy = i;`).
- **Raising an event without a null check.** `Progress(this, 5)` throws when nobody subscribed. Use `Progress?.Invoke(...)`.
- **Async lambdas passed to `Action`.** `async () => await ...` as an `Action` becomes `async void`: exceptions crash the process. Use `Func<Task>`.
- **Long lambdas.** If it's more than a couple of lines, give it a name as a proper method.

<Quiz :questions="quiz" />

**Next:** [Pattern matching →](/en/data/pattern-matching)
