# How C# runs

<div class="tldr">
<b>In one sentence</b> Your C# code is first compiled into a universal in-between language called <b>IL</b>, and then, while the program runs, the <b>.NET runtime</b> turns that IL into real machine instructions for your exact computer.
</div>

## Real-life analogy

<div class="analogy">

Imagine you write a recipe in **English** (C#). Before you share it, a translator turns it into a **universal picture-recipe** (IL) that anyone in the world can follow. When a cook in Japan picks it up, a **local helper** (the JIT compiler) reads the picture-recipe and explains each step in **Japanese** (machine code for that CPU), right when the cook needs it.

</div>

You write the recipe once, and it works in every kitchen. That's why the same `.dll` can run on Windows, Linux and macOS.

## Watch the journey

Press **Play**, or click any stage.

<script setup>
const stages = [
  {
    icon: '', title: 'C# source code',
    text: 'You write human-readable code in <code>.cs</code> files. Computers cannot run this directly.',
    sample: 'int Add(int a, int b)\n{\n    return a + b;\n}'
  },
  {
    icon: '', title: 'Roslyn compiler',
    text: 'When you run <code>dotnet build</code>, the C# compiler (called <b>Roslyn</b>) checks your code for errors (wrong types, missing semicolons…) and translates it. This happens <b>once, on your machine</b>.'
  },
  {
    icon: '', title: 'IL in a .dll',
    text: 'The result is <b>IL (Intermediate Language)</b> stored in a <code>.dll</code> file (an <b>assembly</b>). IL is like assembly language for an imaginary CPU. The .dll also holds <b>metadata</b>: a description of every type and method.',
    sample: 'ldarg.1   // push a onto the evaluation stack\nldarg.2   // push b\nadd       // pop both, push a + b\nret       // return the top value'
  },
  {
    icon: '', title: 'CLR loads it',
    text: 'When you start the program, the <b>CLR (Common Language Runtime)</b> loads the assembly, checks that the IL is safe, and prepares the types. The CLR is the "engine" of .NET: it also handles memory (garbage collection), exceptions and threads.'
  },
  {
    icon: '', title: 'JIT compiler',
    text: 'The first time a method is called, the <b>JIT (Just-In-Time) compiler</b> turns its IL into <b>native machine code</b> for your CPU (x64, ARM…). The result is cached, so the second call is instant. Hot methods are later <b>re-compiled with more optimizations</b> (this is called <i>tiered compilation</i>).',
    sample: 'lea eax, [rdx+r8]   ; x64 machine code\nret'
  },
  {
    icon: '', title: 'CPU runs it',
    text: 'Now the processor executes real machine instructions. Your <code>Add(2, 3)</code> returns <b>5</b>.'
  }
]

// Memory animation
const memTitle = 'Memory while the program runs'
const memCode = `int year = 2026;
string name = "Kodlab";
var langs = new List<string> { "C#", "F#" };
Console.WriteLine($"{name} {year} {langs.Count}");`
const yS = (vars) => [{ frame: 'Main', vars }]
const yYear = { name: 'year', type: 'int', value: '2026' }
const yName = { name: 'name', type: 'string', ref: '#1' }
const yLangs = { name: 'langs', type: 'List<string>', ref: '#2' }
const yH = (g) => [{ id: '#1', type: 'string', value: '"Kodlab"', garbage: g }, { id: '#2', type: 'List<string>', fields: [{ name: '_items', ref: '#3' }, { name: '_size', value: '2' }], garbage: g }, { id: '#3', type: 'string[4]', fields: [{ name: '[0]', ref: '#4' }, { name: '[1]', ref: '#5' }, { name: '[2]', value: 'null' }, { name: '[3]', value: 'null' }], garbage: g }, { id: '#4', type: 'string', value: '"C#"', garbage: g }, { id: '#5', type: 'string', value: '"F#"', garbage: g }]
const memSteps = [
  { line: 1, text: 'When <code>Main</code> starts, its <b>frame</b> is created on the stack. An <code>int</code> is a small value and is stored right in that frame. Nothing goes to the heap.', stack: yS([yYear]), heap: [], output: [] },
  { line: 2, text: 'A <code>string</code>, though, is an object: the text lives on the heap and <code>name</code> on the stack only holds a <b>reference</b> (an address) to it.', stack: yS([yYear, yName]), heap: [yH()[0]], output: [] },
  { line: 3, badge: 'new', text: '<code>new</code> creates objects on the heap. The List is one object and its items sit in a separate <b>array</b>. Each string is its own object too; the array only holds references to them.', stack: yS([yYear, yName, yLangs]), heap: yH(), output: [] },
  { line: 4, text: 'The interpolation builds a new piece of text and prints it. <code>langs.Count</code> is 2.', stack: yS([yYear, yName, yLangs]), heap: yH(), output: ['Kodlab 2026 2'] },
  { line: 4, badge: 'Main ended', text: 'When <code>Main</code> ends, its frame is removed. Nothing references the heap objects any more, so they become <b>garbage</b> that the <b>garbage collector</b> can clean up.', stack: [], heap: yH(true), output: ['Kodlab 2026 2'] }
]

const quiz = [
  {
    q: 'What does the Roslyn compiler produce?',
    options: ['Machine code for your CPU', 'IL (Intermediate Language) inside a .dll', 'JavaScript', 'A Windows-only .exe'],
    answer: 1,
    why: 'Roslyn turns C# into IL. Machine code is produced later, by the JIT, when the program runs.'
  },
  {
    q: 'When does the JIT compile a method?',
    options: ['When you run <code>dotnet build</code>', 'The first time the method is called', 'Never: IL is interpreted', 'Only in Debug mode'],
    answer: 1,
    why: 'Just-In-Time means "right before it is needed": the first call to a method triggers its compilation.'
  },
  {
    q: 'Why can the same .dll run on Linux and Windows?',
    options: ['Because it contains machine code for both', 'Because IL is CPU-independent, and each OS has its own CLR that compiles it', 'Because of Docker', 'It can\'t'],
    answer: 1,
    why: 'IL does not depend on any CPU or OS. The local runtime turns it into native code.'
  }
]
</script>

<FlowAnim title="From C# to the CPU" :stages="stages" />

## What happens in memory

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Deep dive

### What is ".NET", exactly?

The word ".NET" covers several things. Here they are:

| Piece | What it is |
|---|---|
| **C#** | The *language*: the text you write. (F# and VB.NET also compile to IL.) |
| **Roslyn** | The *compiler*: C# → IL. |
| **IL / CIL** | The *in-between language* stored in `.dll` files. |
| **CLR** | The *runtime engine*: loads IL, JIT-compiles it, manages memory. |
| **BCL** | The *Base Class Library*: ready-made code like `List<T>`, `File`, `HttpClient`. |
| **SDK** | The *tools*: the `dotnet` command, compiler, templates. |

### Why not compile straight to machine code, like C++?

Using IL gives you a few big wins:

- **Portable:** one `.dll` runs on any OS and CPU that has a .NET runtime.
- **Safe:** the runtime can verify the code and manage memory for you.
- **Optimized for *your* machine:** the JIT knows the exact CPU it is running on and can use its special instructions.

The price is a small **startup cost**, because methods must be JIT-compiled the first time. When startup speed really matters, .NET can also compile ahead of time with **Native AOT** (covered later in the roadmap).

### See it yourself

You can look at the IL of any code:

- Online: paste code into [sharplab.io](https://sharplab.io) and choose **IL** or **JIT Asm** on the right.
- Locally: open a `.dll` with **ILSpy** or **dotPeek**.

## Common mistakes

- **"C# is interpreted."** No. IL is always **compiled** to machine code before it runs (by the JIT, or ahead of time with AOT).
- **"A .dll is machine code."** A .NET `.dll` holds **IL plus metadata**, not CPU instructions.
- **"Compiling once means it never compiles again."** Roslyn runs once, at build time. The JIT runs every time the app starts.

<Quiz :questions="quiz" />

**Next:** [Variables, types & nullability →](/en/foundations/variables-and-types)
