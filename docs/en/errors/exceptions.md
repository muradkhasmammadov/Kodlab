# Exceptions & error handling

<div class="tldr">
<b>In one sentence</b> When something goes wrong, code <b>throws</b> an exception; .NET then <b>unwinds the call stack</b>, frame by frame, until it finds a matching <code>catch</code>, running every <code>finally</code> on the way.
</div>

Errors are part of every real program: files go missing, networks drop, users type nonsense. Exceptions separate the **normal path** of your code from the **error path**, and make sure an error can't be silently ignored. Knowing how they travel through the stack tells you where to catch them, and where not to.

## Real-life analogy

<div class="analogy">

Imagine a problem at a **factory workstation**. The worker can't fix it, so they pull the **alarm cord**. The alarm travels up the chain: team lead, floor manager, plant manager. The first person **qualified to handle** this kind of problem deals with it. Everyone the alarm passes on the way **tidies up their own station** first (that's `finally`). If it reaches the top and nobody handles it, the whole factory shuts down: the program crashes.

</div>

## Watch it: an exception unwinding the stack

<script setup>
const code = `static void Main()
{
    try
    {
        Console.WriteLine(LoadAge("abc"));
    }
    catch (FormatException ex)
    {
        Console.WriteLine($"Bad input: {ex.Message}");
    }
}

static int LoadAge(string text)
{
    try
    {
        return Parse(text);
    }
    finally
    {
        Console.WriteLine("cleanup");
    }
}

static int Parse(string s) => int.Parse(s);`

// Memory: "abc" is a string object; the exception is an ordinary object created at the throw.
const STR = { id: '#1', type: 'string', value: '"abc"' }
const EXC = { id: '#2', type: 'FormatException', fields: [{ name: 'Message', value: '"The input string \'abc\' was not in a correct format."' }, { name: 'StackTrace', value: 'Parse ← LoadAge ← Main' }] }

const steps = [
  { line: 5, text: '<code>Main</code> enters a <code>try</code> block and calls <code>LoadAge</code>.', stack: [{ frame: 'Main', vars: [] }], heap: [STR], output: [] },
  { line: 17, text: '<code>LoadAge</code> has its own <code>try</code>, with a <code>finally</code>, and calls <code>Parse</code>.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', type: 'string', ref: '#1' }] }], heap: [STR], output: [] },
  { line: 25, badge: 'throw', text: '<code>int.Parse("abc")</code> can\'t succeed, so it <b>throws</b> a <code>FormatException</code>. Normal execution stops right here. The exception is an ordinary object: it is created on the heap at the <code>throw</code> and carries the message and the stack trace.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', type: 'string', ref: '#1' }] }, { frame: 'Parse', vars: [{ name: 's', type: 'string', ref: '#1' }] }], heap: [STR, EXC], output: [] },
  { line: 25, badge: 'search for a catch', text: '.NET looks for a matching <code>catch</code>. <code>Parse</code> has none, so its frame is <b>popped</b>.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', type: 'string', ref: '#1' }] }], heap: [STR, EXC], output: [] },
  { line: 21, badge: 'finally runs', text: '<code>LoadAge</code> has no <code>catch</code> either, but it has a <code>finally</code>, which <b>always</b> runs, even now. "cleanup" is printed. Then this frame is popped too, and the <code>return</code> never happens.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', type: 'string', ref: '#1' }] }], heap: [STR, EXC], output: ['cleanup'] },
  { line: 7, badge: 'caught', text: '<code>Main</code> has <code>catch (FormatException ex)</code>, which matches. The exception object is handed to <code>ex</code>. <code>ex</code> is just a reference to that exception object on the heap.', stack: [{ frame: 'Main', vars: [{ name: 'ex', type: 'FormatException', ref: '#2' }] }], heap: [STR, EXC], output: ['cleanup'] },
  { line: 9, text: 'The handler runs and the program carries on normally after the <code>catch</code>. Nothing crashed.', stack: [{ frame: 'Main', vars: [{ name: 'ex', type: 'FormatException', ref: '#2' }] }], heap: [STR, EXC], output: ['cleanup', "Bad input: The input string 'abc' was not in a correct format."] }
]

const quiz = [
  { q: 'When does a <code>finally</code> block run?', options: ['Only if no exception occurred', 'Only if an exception occurred', 'Always, whether the try succeeded, threw, or returned', 'Only in Debug builds'], answer: 2, why: 'finally runs on every exit path, which is what makes it right for cleanup. (The only exceptions are a process crash or <code>Environment.FailFast</code>.)' },
  { q: 'What is wrong with <code>catch (Exception ex) { throw ex; }</code>?', options: ['Nothing', 'It resets the stack trace, hiding where the error came from', 'It doesn\'t compile', 'It swallows the exception'], answer: 1, why: 'Use plain <code>throw;</code> to rethrow and keep the original stack trace.' },
  { q: 'In which order should catch blocks be written?', options: ['General to specific', 'Specific to general', 'Alphabetically', 'It doesn\'t matter'], answer: 1, why: 'The first matching catch wins. <code>catch (Exception)</code> first would catch everything, and the compiler rejects more specific catches after it.' },
  { q: 'A user types "abc" into an age box. What is the better approach?', options: ['<code>int.Parse</code> inside try/catch', '<code>int.TryParse</code> and show a message if it returns false', 'Let it crash', 'Catch Exception at the top'], answer: 1, why: 'Invalid user input is expected, not exceptional. TryParse handles it without the cost and noise of an exception.' }
]
</script>

<Stepper title="Unwinding to the nearest catch" :code="code" :steps="steps" />

## Deep dive

### try / catch / finally

```csharp
try
{
    var text = File.ReadAllText(path);
}
catch (FileNotFoundException)
{
    Console.WriteLine("No such file");
}
catch (IOException ex) when (ex.HResult == 32)   // exception filter
{
    Console.WriteLine("File is in use");
}
finally
{
    Console.WriteLine("Runs no matter what");
}
```

- Catch the **most specific** types first.
- `when` filters decide whether to catch **without** unwinding first, which is nicer for debugging and logging.

### `using`: finally, made easy

Anything that holds a resource (a file, connection or lock) implements `IDisposable`. `using` guarantees `Dispose()` runs, even when an exception is thrown:

```csharp
using var stream = File.OpenRead(path);   // disposed at the end of the scope
```

The compiler turns this into a `try/finally`. See [Garbage collection & disposal](/en/memory/garbage-collection).

### Throwing

```csharp
public void Withdraw(decimal amount)
{
    ArgumentOutOfRangeException.ThrowIfNegativeOrZero(amount);
    if (amount > Balance)
        throw new InvalidOperationException("Insufficient funds.");
}
```

Pick a type that describes the problem:

| Exception | When |
|---|---|
| `ArgumentException` / `ArgumentNullException` / `ArgumentOutOfRangeException` | the caller passed a bad argument |
| `InvalidOperationException` | the object isn't in a state where this is allowed |
| `NotSupportedException` | this operation will never work here |
| `KeyNotFoundException`, `FileNotFoundException` ... | a specific thing is missing |
| your own `class OrderLockedException : Exception` | a domain error callers will want to catch specifically |

### Rethrowing and wrapping

```csharp
catch (SqlException ex)
{
    logger.LogError(ex, "Saving order {Id} failed", id);
    throw;                                       // same exception, original stack trace
}

catch (HttpRequestException ex)
{
    throw new PaymentFailedException("Gateway unavailable", ex);   // keep the cause as InnerException
}
```

### Where to catch

Catch an exception only where you can **do something useful**: retry, use a fallback, show a friendly message, or add context. Everywhere else, let it travel up. Applications should have **one global handler** at the top (ASP.NET Core's exception middleware, for example) that logs the error and returns a clean response.

### Exceptions vs expected failures

Exceptions are relatively **expensive** (capturing the stack trace) and should mean "something unexpected happened". For failures you expect regularly (validation, "not found", parsing user input), prefer return values: `TryParse`, `TryGetValue`, `null`, or a result type.

## Common mistakes

- **Swallowing exceptions.** `catch { }` hides bugs. At the very least, log them.
- **`throw ex;`** loses the stack trace. Use `throw;`.
- **Catching `Exception` everywhere.** You end up "handling" bugs like `NullReferenceException` that should be fixed instead.
- **Exceptions for control flow.** Using try/catch to check if a key exists is slow and noisy. Use `TryGetValue`.
- **Unobserved async exceptions.** An exception in an un-awaited `Task`, or in `async void`, can be lost or crash the process. Always `await` your tasks.

<Quiz :questions="quiz" />

**Next:** [Threads, locks & thread safety →](/en/concurrency/threads-and-locks)
