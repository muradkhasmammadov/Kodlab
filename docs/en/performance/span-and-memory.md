# `Span<T>` & memory

<div class="tldr">
<b>In one sentence</b> A <code>Span&lt;T&gt;</code> is a <b>window</b> onto a piece of existing memory (part of an array, a string, a stack buffer) that lets you read and slice it <b>without copying or allocating</b>.
</div>

Lots of code chops data into pieces: parsing a CSV line, reading a header from a byte array, trimming a string. The classic way, `Substring` and `Split`, creates **new objects for every piece**, and in a hot loop those allocations keep the garbage collector busy. Spans let you work on slices of the original data instead.

## Real-life analogy

<div class="analogy">

You want to share **one paragraph** from a book with a friend. `Substring` is **photocopying** that paragraph onto a new sheet: it costs paper (memory) and time. A span is a **bookmark with a ruler**: "page 12, from line 4, 6 lines long". Nothing is copied. Your friend reads straight from the original book.

The catch: the bookmark is only valid while the book is still on the table. That's why spans have strict rules about where they can live.

</div>

## Watch it: slicing without copying

<script setup>
const code = `string line = "2026-05-17,Ada,42";

// classic: 3 new strings
string[] parts = line.Split(',');

// span: zero new strings
ReadOnlySpan<char> s = line;
int comma = s.IndexOf(',');
ReadOnlySpan<char> date = s[..comma];
int age = int.Parse(s[(s.LastIndexOf(',') + 1)..]);`

const L = { id: '#1', type: 'string', value: '"2026-05-17,Ada,42"' }
const P = [{ id: '#2', type: 'string[]', fields: [{ name: '[0]', ref: '#3' }, { name: '[1]', ref: '#4' }, { name: '[2]', ref: '#5' }] }, { id: '#3', type: 'string', value: '"2026-05-17"' }, { id: '#4', type: 'string', value: '"Ada"' }, { id: '#5', type: 'string', value: '"42"' }]
const steps = [
  { line: 1, text: 'One string on the heap.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }] }], heap: [L], output: [] },
  { line: 4, badge: '4 allocations', text: '<code>Split</code> copies every piece into a <b>new string</b>, plus a new array to hold them. That\'s fine once, but costly a million times per second.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }, { name: 'parts', ref: '#2' }] }], heap: [L, ...P], output: [] },
  { line: 7, badge: '0 allocations', text: 'A <code>ReadOnlySpan&lt;char&gt;</code> is just a <b>pointer + length</b>, stored on the stack. It points <b>into</b> the existing string.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }, { name: 'parts', ref: '#2' }, { name: 's', type: 'Span', value: '#1 [0..17]' }] }], heap: [L, ...P], output: [] },
  { line: 9, badge: '0 allocations', text: 'Slicing creates another tiny window, <code>[0..10]</code>, over the <b>same characters</b>. Nothing is copied.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }, { name: 'parts', ref: '#2' }, { name: 's', type: 'Span', value: '#1 [0..17]' }, { name: 'date', type: 'Span', value: '#1 [0..10]' }] }], heap: [L, ...P], output: [] },
  { line: 10, badge: '0 allocations', text: '<code>int.Parse</code> accepts a span directly, so the number is read straight out of the original text. The heap gained nothing.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }, { name: 'parts', ref: '#2' }, { name: 'date', type: 'Span', value: '#1 [0..10]' }, { name: 'age', type: 'int', value: '42' }] }], heap: [L, ...P], output: [] }
]

const quiz = [
  { q: 'What does <code>array.AsSpan(2, 3)</code> allocate?', options: ['A new 3-element array', 'Nothing: it is a view over the existing array', 'A copy on the stack', 'A string'], answer: 1, why: 'A span is a pointer and a length. Slicing never copies the data.' },
  { q: 'Why can\'t a <code>Span&lt;T&gt;</code> be a field of a class?', options: ['It is too big', 'It is a ref struct that must stay on the stack, so it can never outlive the memory it points to', 'Classes can\'t hold structs', 'It is a compiler bug'], answer: 1, why: 'A span may point at stack memory. Storing it on the heap could leave it pointing at freed memory. Use <code>Memory&lt;T&gt;</code> for storage.' },
  { q: 'Which type do you use across <code>await</code> or in a class field?', options: ['<code>Span&lt;T&gt;</code>', '<code>Memory&lt;T&gt;</code>', '<code>stackalloc</code>', '<code>ref T</code>'], answer: 1, why: 'Memory&lt;T&gt; is a normal struct that can live on the heap. Call <code>.Span</code> when you need to work on it synchronously.' },
  { q: 'Changing <code>span[0] = 9</code> on <code>var span = arr.AsSpan();</code> changes...', options: ['Only the span', 'The original array', 'Nothing', 'A copy'], answer: 1, why: 'The span is a window onto the array\'s memory, so writes go to the array.' }
]
</script>

<Stepper title="Split vs Span" :code="code" :steps="steps" />

## Deep dive

### Creating spans

```csharp
int[] numbers = { 1, 2, 3, 4, 5 };
Span<int> all     = numbers;                 // implicit from an array
Span<int> middle  = numbers.AsSpan(1, 3);    // { 2, 3, 4 }, a window, not a copy
middle[0] = 20;                              // numbers is now { 1, 20, 3, 4, 5 }

ReadOnlySpan<char> text = "hello world";     // strings give read-only spans
ReadOnlySpan<char> word = text[6..];         // "world"

Span<byte> buffer = stackalloc byte[256];    // memory on the stack: no GC at all
```

### Why spans are restricted: `ref struct`

`Span<T>` is a **ref struct**. It can only live on the stack, which guarantees it never outlives the memory it points to (which might itself be a `stackalloc` buffer). So a span can't:

- be a field in a class or normal struct,
- be boxed or captured in a lambda,
- be used across `await` or `yield`.

When you need any of that, use **`Memory<T>`** / **`ReadOnlyMemory<T>`**, then call `.Span` inside synchronous code.

### Span-friendly APIs everywhere

Most of the BCL accepts spans now:

```csharp
int.TryParse(span, out int n);
Encoding.UTF8.GetBytes(chars, bytes);
stream.Read(buffer);                         // Span<byte> overload
string.Create(len, state, (span, s) => { }); // build a string in place
foreach (Range r in text.Split(',')) { }     // .NET 9: allocation-free split over a span
```

### Renting buffers: `ArrayPool<T>`

For buffers that are too big for the stack, rent and return instead of allocating:

```csharp
byte[] rented = ArrayPool<byte>.Shared.Rent(64 * 1024);
try
{
    int read = await stream.ReadAsync(rented.AsMemory(0, 64 * 1024));
    Process(rented.AsSpan(0, read));
}
finally
{
    ArrayPool<byte>.Shared.Return(rented);
}
```

### Where the gain is real

Spans shine in **hot paths**: parsers, serializers, network protocols, logging, anything that runs millions of times. That's where ASP.NET Core, `System.Text.Json` and Kestrel use them heavily. For ordinary business code that runs once per request, the clearer version (`Split`, `Substring`) is usually fine. **Measure first** (see [Benchmarking](/en/performance/benchmarking)).

### Related tools

| Tool | Use |
|---|---|
| `stackalloc` | small temporary buffers (keep them under about 1 KB) |
| `ArrayPool<T>` | large temporary buffers, reused |
| `Memory<T>` | a slice you can store or use with `async` |
| `MemoryMarshal`, `Unsafe` | advanced, low-level reinterpretation (rarely needed) |
| `SearchValues<T>` | very fast "is this char in the set?" checks |

## Common mistakes

- **Returning a span over `stackalloc` memory.** The compiler blocks it, because that memory dies with the method.
- **Large `stackalloc`.** The stack is about 1 MB. A big buffer causes a `StackOverflowException`. Use `ArrayPool`.
- **Forgetting that spans write through.** Modifying a span modifies the original array.
- **Converting back with `.ToString()` / `.ToArray()` everywhere**, which brings the allocations back.
- **Optimising without measuring.** Spans add complexity. Use them where a profiler shows allocations matter.

<Quiz :questions="quiz" />

**Next:** [The JIT & tiered compilation →](/en/performance/jit-and-tiered-compilation)
