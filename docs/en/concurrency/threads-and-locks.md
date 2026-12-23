# Threads, locks & thread safety

<div class="tldr">
<b>In one sentence</b> When several threads touch the <b>same data</b> at the same time, their steps can interleave and corrupt it (a <b>race condition</b>); locks, atomic operations and immutable data are how you prevent that.
</div>

Modern CPUs have many cores, and .NET happily runs code on several threads at once: parallel loops, ASP.NET Core handling many requests, background tasks. That's great for speed, but it introduces the hardest bugs in programming. They only appear sometimes, often only in production, and vanish when you add a breakpoint.

## Real-life analogy

<div class="analogy">

Two people share **one bank account** and both use different ATMs at the same moment. Both machines read the balance (€100), both add their €50 deposit **in their own head**, and both write back €150. One deposit has vanished. Each step was correct on its own. The problem is that the steps **interleaved**.

A **lock** is the bathroom key at a café: only whoever holds the key can go in, and everyone else waits in line until it is handed back.

</div>

## Watch it: a lost update

<script setup>
const code = `int count = 0;

// Thread A and Thread B both run:
count++;

// count++ is really three steps:
//   1. read count into a register
//   2. add 1
//   3. write it back`

const H = (v) => [{ id: 'shared', type: 'count (shared)', value: v }]
const steps = [
  { line: 1, text: 'One shared variable, <code>count = 0</code>. Two threads are each going to add 1, so we expect <b>2</b>.', stack: [{ frame: 'Thread A', vars: [] }, { frame: 'Thread B', vars: [] }], heap: H('0'), output: [] },
  { line: 7, badge: 'A: read', text: '<b>Thread A</b> reads <code>count</code> (0) into its CPU register.', stack: [{ frame: 'Thread A', vars: [{ name: 'register', value: '0' }] }, { frame: 'Thread B', vars: [] }], heap: H('0'), output: [] },
  { line: 7, badge: 'B: read', text: 'Before A writes anything, the OS switches to <b>Thread B</b> (or B runs on another core at the same instant). B reads <code>count</code>, which is still 0.', stack: [{ frame: 'Thread A', vars: [{ name: 'register', value: '0' }] }, { frame: 'Thread B', vars: [{ name: 'register', value: '0' }] }], heap: H('0'), output: [] },
  { line: 8, badge: 'both: add 1', text: 'Each thread adds 1 to <b>its own copy</b>. Both now hold 1.', stack: [{ frame: 'Thread A', vars: [{ name: 'register', value: '1' }] }, { frame: 'Thread B', vars: [{ name: 'register', value: '1' }] }], heap: H('0'), output: [] },
  { line: 9, badge: 'A: write', text: 'A writes 1 back.', stack: [{ frame: 'Thread A', vars: [] }, { frame: 'Thread B', vars: [{ name: 'register', value: '1' }] }], heap: H('1'), output: [] },
  { line: 9, badge: 'B: write', text: 'B writes 1 back too, <b>overwriting</b> A\'s work. Two increments ran, but <code>count</code> is <b>1</b>. This is a <b>race condition</b>, and it only happens when the timing is unlucky.', stack: [{ frame: 'Thread A', vars: [] }, { frame: 'Thread B', vars: [] }], heap: H('1'), output: ['count = 1  (expected 2)'] }
]

const lockStages = [
  { title: 'A takes the lock', text: 'Thread A enters <code>lock (_gate)</code>. Nobody else holds it, so A goes straight in.', sample: 'lock (_gate)\n{\n    count++;   // A is here\n}' },
  { title: 'B must wait', text: 'Thread B reaches the same <code>lock</code> and finds it taken. B <b>blocks</b> and waits.', sample: 'lock (_gate)   // B waits here\n{\n    count++;\n}' },
  { title: 'A finishes', text: 'A completes all three steps (read, add, write) without interruption: count = 1. Leaving the block releases the lock, even if an exception is thrown.', sample: 'count: 0 → 1' },
  { title: 'B goes in', text: 'B now enters, reads 1, and writes 2. The steps can no longer interleave.', sample: 'count: 1 → 2' }
]

const quiz = [
  { q: 'Why can <code>count++</code> lose updates when two threads run it?', options: ['It is a compiler bug', 'It is a read, an add and a write, and those steps can interleave', 'ints are not thread-safe types', 'The GC moves the variable'], answer: 1, why: 'Another thread can read the old value between your read and your write.' },
  { q: 'What is the simplest correct fix for a shared counter?', options: ['Make it <code>volatile</code>', '<code>Interlocked.Increment(ref count)</code>', 'Add <code>Thread.Sleep</code>', 'Use a <code>long</code>'], answer: 1, why: 'Interlocked performs the read-add-write as one atomic CPU instruction. <code>volatile</code> only affects visibility, not atomicity.' },
  { q: 'Thread 1 locks A then B, while Thread 2 locks B then A. What can happen?', options: ['Nothing bad', 'A deadlock: each waits forever for the other', 'An exception', 'The locks merge'], answer: 1, why: 'Each holds one lock and waits for the other. Always acquire locks in the same order.' },
  { q: 'Why can\'t you <code>await</code> inside a <code>lock</code> block?', options: ['It is just a style rule', 'The code after await may resume on another thread, but a lock must be released by the thread that took it', 'Locks are too slow', 'await only works in Main'], answer: 1, why: 'Use <code>SemaphoreSlim.WaitAsync()</code> when you need mutual exclusion around async code.' }
]
</script>

<Stepper title="Two threads, one counter" :code="code" :steps="steps" />

## The fix: a lock

<FlowAnim title="lock lets one thread in at a time" :stages="lockStages" />

## Deep dive

### Threads, the thread pool and Tasks

```csharp
var t = new Thread(() => Console.WriteLine("hi"));   // a raw OS thread (rarely needed)
t.Start();

Task.Run(() => Crunch());                            // borrow a thread-pool thread (usual)

Parallel.For(0, 1000, i => Process(i));              // spread work across cores
```

Creating threads is expensive (each gets about 1 MB of stack), so .NET keeps a **thread pool** of reusable workers. `Task.Run`, `Parallel` and async continuations all use it. For **waiting** (I/O), use `async/await`, which uses no thread at all while waiting. See [async/await & Tasks](/en/async/async-await).

### `lock`

```csharp
private readonly object _gate = new();   // or: private readonly Lock _gate = new(); (.NET 9)
private int _count;

public void Add()
{
    lock (_gate)
    {
        _count++;
    }
}
```

- Lock on a **private** object that only you can see, never on `this`, a `Type` or a string.
- Keep the locked section **short**, and don't call unknown code (events, callbacks) while holding a lock.
- **Every** read and write of the shared data must take the same lock.

### Atomic operations: `Interlocked`

For single numbers, `Interlocked` is faster than a lock:

```csharp
Interlocked.Increment(ref _count);
Interlocked.Add(ref _total, amount);
Interlocked.CompareExchange(ref _state, newValue, expected);
```

### Thread-safe collections

`List<T>` and `Dictionary<TKey, TValue>` are **not** safe for concurrent writes. Use:

| Type | For |
|---|---|
| `ConcurrentDictionary<TKey, TValue>` | shared caches and lookups (`GetOrAdd`, `AddOrUpdate`) |
| `ConcurrentQueue<T>` / `ConcurrentBag<T>` | many producers and consumers |
| `Channel<T>` | async producer/consumer pipelines |
| `ImmutableList<T>` / `FrozenDictionary<TKey, TValue>` | data that is built once and then only read |

### Async-friendly locking

```csharp
private readonly SemaphoreSlim _sem = new(1, 1);

public async Task SaveAsync()
{
    await _sem.WaitAsync();
    try { await WriteFileAsync(); }
    finally { _sem.Release(); }
}
```

`SemaphoreSlim(3, 3)` would let up to **three** callers in at once, which is handy for limiting concurrent HTTP calls.

### The best lock is no lock

The safest shared data is data that **never changes**. Immutable objects (records, `readonly` fields, immutable collections) can be read by any number of threads with no locking at all. Prefer giving each thread its own data and combining the results at the end, over sharing mutable state.

### Deadlocks

A deadlock happens when threads wait for each other in a circle. Avoid it by:

- always taking multiple locks in the **same order**,
- never blocking on async code (`.Result`, `.Wait()`) in contexts with a synchronization context,
- using timeouts (`Monitor.TryEnter`, `WaitAsync(timeout)`) where appropriate.

## Common mistakes

- **Locking only the writes.** Readers can see half-updated state. Readers need the lock too, or the data must be immutable.
- **Using `List<T>` from `Parallel.ForEach`.** Random exceptions and lost items. Use a concurrent collection, or collect results per thread.
- **`lock (this)`** lets outside code take your lock and deadlock you.
- **`.Result` or `.Wait()` on tasks.** Blocks a thread and can deadlock. `await` instead.
- **Thinking `volatile` makes `++` safe.** It doesn't. Use `Interlocked` or a lock.

<Quiz :questions="quiz" />

**Next:** [Module quiz: Memory & concurrency →](/en/quiz/memory-concurrency)
