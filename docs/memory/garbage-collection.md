# Garbage collection

<div class="tldr">
<b>💡 In one sentence:</b> The <b>Garbage Collector (GC)</b> regularly finds heap objects that no variable can reach any more and frees their memory for you, so you never call <code>free</code> or <code>delete</code>.
</div>

## 🌍 Real-life analogy

<div class="analogy">

Think of a **restaurant**. Guests (your code) sit at tables (memory) and use plates (objects). Guests never clean up after themselves. Every now and then a **waiter** (the GC) walks around and asks: *"Is anyone still using this plate?"* Plates nobody is using get cleared away, and the free tables get pushed together so big groups can sit (**compaction**).

The waiter checks the **newest tables most often**, because people who just sat down for a quick coffee leave quickly. Guests who have stayed for hours will probably stay longer, so the waiter checks their tables less often. That is the idea behind **generations**.

</div>

## 🎬 Step 1: what makes an object "garbage"?

<script setup>
const code = `var a = new Person { Name = "Ann" };
var b = new Person { Name = "Bob" };
a = b;
b = null;
a = null;`

const ann = (g) => ({ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }], garbage: g })
const bob = (g) => ({ id: '#2', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }], garbage: g })
const steps = [
  { line: 1, text: '<code>a</code> points to Ann. Ann is <b>reachable</b>: you can get to it from a <b>root</b> (a local variable).', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#1' }] }], heap: [ann()] },
  { line: 2, text: '<code>b</code> points to Bob. Both objects are reachable.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#1' }, { name: 'b', ref: '#2' }] }], heap: [ann(), bob()] },
  { line: 3, text: 'Now <code>a</code> points to Bob as well. <b>Nobody points to Ann any more</b>, so Ann is garbage 🗑. Note that it is <b>not freed yet</b>. It just sits there until the next collection.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#2' }, { name: 'b', ref: '#2' }] }], heap: [ann(true), bob()] },
  { line: 4, text: '<code>b</code> lets go of Bob, but <code>a</code> still holds it, so Bob stays alive.', stack: [{ frame: 'Main', vars: [{ name: 'a', ref: '#2' }, { name: 'b', value: 'null' }] }], heap: [ann(true), bob()] },
  { line: 5, text: 'Now nothing reaches Bob either. Both objects are garbage, and the GC will free them on its next run. Remember: <b>the GC doesn\'t count references, it follows them from the roots.</b>', stack: [{ frame: 'Main', vars: [{ name: 'a', value: 'null' }, { name: 'b', value: 'null' }] }], heap: [ann(true), bob(true)] }
]

const quiz = [
  { q: 'When is an object eligible for garbage collection?', options: ['When you set it to <code>null</code>', 'When no root can reach it any more', 'When the method that created it returns', 'After 60 seconds'], answer: 1, why: 'Reachability from roots (locals, statics, CPU registers…) is all that matters.' },
  { q: 'Where are brand-new objects allocated?', options: ['Gen 2', 'Gen 1', 'Gen 0 (or the LOH if ≥ 85 KB)', 'On the stack'], answer: 2, why: 'Objects start in Gen 0, except large ones, which go to the Large Object Heap.' },
  { q: 'Two objects point to each other, but nothing else points to them. Are they collected?', options: ['No, they keep each other alive', 'Yes, because they are unreachable from the roots', 'Only if you call <code>GC.Collect()</code>', 'Only in Gen 2'], answer: 1, why: 'The .NET GC traces from roots, so unreachable cycles are collected. (Simple reference counting would leak here.)' }
]
</script>

<Stepper :code="code" :steps="steps" />

## 🎬 Step 2: generations

<GcAnim />

## 🔍 Deep dive

### Roots: where the GC starts

The GC starts from **roots** and follows every arrow. Anything it can't reach is garbage. Roots include:

- local variables and parameters on every thread's **stack** (and CPU registers)
- **static** fields
- **GC handles** (e.g. pinned objects, objects passed to native code)
- the **finalization queue**

### Mark → Sweep → Compact

1. **Mark:** start from the roots and mark every object you can reach.
2. **Sweep:** everything that isn't marked is garbage, so its memory is free.
3. **Compact:** slide the survivors together, so the free memory is one big block. New allocations then just "bump a pointer", which is as fast as the stack.

During parts of a collection your threads are **paused** (a "stop-the-world" pause). Gen 0 collections are usually under a millisecond.

### Workstation vs Server GC

| | Workstation GC | Server GC |
|---|---|---|
| Used by | desktop apps (default) | ASP.NET Core (default) |
| Heaps | one | one **per CPU core** |
| Goal | small pauses, low memory | maximum throughput |

### Should I call `GC.Collect()`?

**Almost never.** The GC tunes itself and knows much better than you when to run. Forcing a collection usually *promotes* short-lived objects to older generations, which makes things worse.

### Unmanaged resources ≠ memory

The GC frees **memory** only. Files, sockets and database connections must be released explicitly with `Dispose()`, usually through `using`:

```csharp
using var file = File.OpenRead("data.txt");
// ... file is closed automatically at the end of the scope
```

## ⚠️ Common mistakes

- Thinking `x = null` frees memory immediately. It only removes one arrow.
- **Memory leaks still happen** in .NET: an object stays alive while *something* references it, for example a static list that only grows, or an event handler that is never unsubscribed.
- Allocating lots of short-lived garbage in hot loops. It is cheap, but not free.

<Quiz :questions="quiz" />

**Next:** [LINQ: deferred execution →](/linq/deferred-execution)
