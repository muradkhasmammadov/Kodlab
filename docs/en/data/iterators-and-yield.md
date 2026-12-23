# Iterators & yield

<div class="tldr">
<b>In one sentence</b> A method that uses <code>yield return</code> produces a sequence <b>one item at a time, on demand</b>: it pauses after each item and resumes from the same spot when the caller asks for the next one.
</div>

`foreach` works with anything that implements `IEnumerable<T>`. With `yield return` you can write your own sequences in a few lines: an endless stream of IDs, the lines of a 10 GB file without loading it, or the steps of an algorithm. It's also exactly how LINQ operators are built.

## Real-life analogy

<div class="analogy">

A normal method that returns a `List` is a **bakery that bakes the whole day's bread before opening**: you wait for everything, and it all takes up shelf space.

An iterator is a **baker who bakes each loaf when a customer asks for one**. The first customer gets bread almost immediately, the shelves stay empty, and if the shop closes early no bread is wasted. Between customers the baker simply **waits at the oven**, remembering exactly where they were.

</div>

## Watch it: pausing and resuming

<script setup>
const code = `IEnumerable<int> Countdown(int from)
{
    Console.WriteLine("start");
    for (int i = from; i > 0; i--)
        yield return i;
    Console.WriteLine("liftoff");
}

var seq = Countdown(2);
Console.WriteLine("got sequence");
foreach (var n in seq)
    Console.WriteLine(n);`

const it = (state, i) => ({ id: '#1', type: 'Countdown iterator', fields: [{ name: 'state', value: state }, { name: 'from', value: '2' }, { name: 'i', value: i }] })
const M = (n) => [{ frame: 'Main', vars: [{ name: 'seq', ref: '#1' }, ...(n ? [{ name: 'n', value: n }] : [])] }]
const steps = [
  { line: 9, badge: 'nothing runs', text: 'Calling <code>Countdown(2)</code> runs <b>none</b> of its body. The compiler turned the method into a hidden class, and we only get an <b>iterator object</b> back. Notice that "start" is not printed.', stack: M(), heap: [it('before start', '?')], output: [] },
  { line: 10, text: 'Proof: our own line prints first.', stack: M(), heap: [it('before start', '?')], output: ['got sequence'] },
  { line: 5, badge: 'MoveNext() #1', text: '<code>foreach</code> asks for the first item (it calls <code>MoveNext()</code>). <b>Now</b> the body starts: it prints "start", enters the loop and reaches <code>yield return 2</code>. Then it <b>pauses</b>, remembering where it was.', stack: [...M(), { frame: 'MoveNext', vars: [{ name: 'this', ref: '#1' }] }], heap: [it('paused at yield', '2')], output: ['got sequence', 'start'] },
  { line: 12, text: 'The caller gets 2 and prints it. The iterator sits frozen on the heap, with its local <code>i</code> saved as a field.', stack: M('2'), heap: [it('paused at yield', '2')], output: ['got sequence', 'start', '2'] },
  { line: 5, badge: 'MoveNext() #2', text: 'Next item: execution <b>resumes right after</b> the yield, runs <code>i--</code>, checks 1 &gt; 0 and yields 1.', stack: [...M('2'), { frame: 'MoveNext', vars: [{ name: 'this', ref: '#1' }] }], heap: [it('paused at yield', '1')], output: ['got sequence', 'start', '2'] },
  { line: 12, text: 'Prints 1.', stack: M('1'), heap: [it('paused at yield', '1')], output: ['got sequence', 'start', '2', '1'] },
  { line: 6, badge: 'MoveNext() #3 → false', text: 'Resume again: <code>i</code> becomes 0, the loop ends, "liftoff" prints, and the method reaches its end. <code>MoveNext()</code> returns <b>false</b>, so <code>foreach</code> stops.', stack: M(), heap: [it('finished', '0')], output: ['got sequence', 'start', '2', '1', 'liftoff'] }
]

const quiz = [
  { q: 'When does the code inside an iterator method start running?', options: ['When you call the method', 'When the first item is requested (first MoveNext)', 'When the program starts', 'When the sequence is disposed'], answer: 1, why: 'Iterators are lazy. Calling the method only creates the iterator object.' },
  { q: 'What does <code>yield break;</code> do?', options: ['Returns null', 'Ends the sequence', 'Skips one item', 'Throws an exception'], answer: 1, why: 'It finishes the iterator, so the next MoveNext returns false.' },
  { q: 'You enumerate the same iterator-based <code>IEnumerable</code> twice with <code>foreach</code>. What happens?', options: ['The second loop is empty', 'The whole method runs again from the start', 'The results are cached', 'It throws'], answer: 1, why: 'Each foreach gets a fresh enumerator, so side effects and expensive work happen again. Use <code>.ToList()</code> if you need to reuse results.' },
  { q: 'An iterator method validates its argument with <code>throw</code> at the top. When is the exception thrown?', options: ['Immediately when called', 'Only when someone starts enumerating', 'Never', 'At compile time'], answer: 1, why: 'Even the validation is deferred. Split it into a normal method that validates and a private iterator that yields.' }
]
</script>

<Stepper title="yield return pauses the method" :code="code" :steps="steps" />

## Deep dive

### `IEnumerable<T>` and `IEnumerator<T>`

`foreach` is just a shortcut for this:

```csharp
using var e = seq.GetEnumerator();
while (e.MoveNext())
{
    var n = e.Current;
    // loop body
}
```

`IEnumerable<T>` means "you can ask me for an enumerator". The `IEnumerator<T>` is the cursor, with `MoveNext()` and `Current`. `yield return` makes the compiler write both for you, as a small **state machine**.

### Infinite and huge sequences

Because items are produced on demand, a sequence can be endless:

```csharp
IEnumerable<long> Fibonacci()
{
    long a = 0, b = 1;
    while (true)
    {
        yield return a;
        (a, b) = (b, a + b);
    }
}

var firstTen = Fibonacci().Take(10).ToList();
```

Or bigger than memory:

```csharp
IEnumerable<string> ErrorLines(string path)
{
    foreach (var line in File.ReadLines(path))   // also lazy
        if (line.Contains("ERROR"))
            yield return line;
}
```

Only one line is in memory at a time, no matter how large the file is.

### Building your own LINQ operator

```csharp
public static IEnumerable<T> EveryOther<T>(this IEnumerable<T> source)
{
    bool take = true;
    foreach (var item in source)
    {
        if (take) yield return item;
        take = !take;
    }
}
```

This is essentially how `Where` and `Select` are implemented. See [Collections & LINQ](/en/linq/deferred-execution) for what that means for deferred execution.

### `finally` and cleanup

If the consumer stops early (a `break`, or `.First()`), `foreach` disposes the enumerator, and any `finally` blocks or `using` statements inside the iterator **still run**. That's how `File.ReadLines` closes the file even if you only read the first line.

### Async streams

When producing each item involves waiting (a database page, an HTTP call), use `IAsyncEnumerable<T>`:

```csharp
async IAsyncEnumerable<Order> GetOrdersAsync()
{
    for (int page = 1; ; page++)
    {
        var batch = await api.GetPageAsync(page);
        if (batch.Count == 0) yield break;
        foreach (var o in batch) yield return o;
    }
}

await foreach (var order in GetOrdersAsync()) { }
```

## Common mistakes

- **Enumerating more than once.** Every `foreach`, `Count()` or `Any()` restarts the iterator. Materialise with `.ToList()` when you need the results several times.
- **Deferred validation.** Argument checks inside an iterator only run on the first `MoveNext`. Validate in a wrapper method.
- **Side effects inside iterators.** Logging or database writes run every time the sequence is enumerated, and not at all if it never is.
- **Returning a lazy sequence over a disposed resource.** Returning `db.Orders.Where(...)` from a method that disposes `db` fails later, when someone finally enumerates it.
- **`yield` inside `try` with `catch`.** You can't `yield return` inside a `try` block that has a `catch`. Restructure the code or collect results first.

<Quiz :questions="quiz" />

**Next:** [Module quiz: Data & functional tools →](/en/quiz/data)
