# The JIT & tiered compilation

<div class="tldr">
<b>In one sentence</b> .NET ships your code as <b>IL</b>, and the <b>JIT</b> compiler turns each method into machine code the first time it runs: quickly at first (<b>tier 0</b>), then again with full optimisations (<b>tier 1</b>) once the method proves to be hot.
</div>

C# doesn't compile straight to machine code. That extra step is why the same DLL runs on Windows, Linux and macOS, on Intel and ARM, and why .NET can optimise for the **exact CPU** and the **actual behavior** of your running program. Understanding it explains warm-up times, why benchmarks need warming up, and what Native AOT trades away.

## Real-life analogy

<div class="analogy">

Imagine a **translator at an international conference**. The speech (your IL) is written in a neutral language. The first time a phrase comes up, the translator gives a **quick, rough translation** so nobody waits. Phrases that keep coming up get a **polished, carefully worded translation** that's reused from then on. Phrases that are only said once never get the polished treatment, because that would be wasted effort.

**Native AOT** is translating the entire speech **in advance**: no delay at the start, but no chance to adapt to the audience either.

</div>

## Watch it: the life of a method

<script setup>
const stages = [
  { title: 'C# → IL', text: 'At build time, Roslyn compiles C# to <b>IL</b> (intermediate language), which is CPU-independent bytecode stored in your DLL.', sample: 'static int Add(int a, int b) => a + b;\n\n// IL\nldarg.0\nldarg.1\nadd\nret' },
  { title: 'First call: tier 0', text: 'The first call hits a stub that invokes the JIT. It compiles the method <b>fast, with few optimisations</b>, so startup is quick. (If the method is in a ReadyToRun image, precompiled code is used instead.)', sample: 'Add → JIT (tier 0) → machine code (~fast to produce)' },
  { title: 'Counting calls', text: 'The runtime counts calls (and loop iterations). After about <b>30 calls</b> the method is considered hot.', sample: 'Add called 30× → queue for tier 1' },
  { title: 'Tier 1 (with PGO)', text: 'A background thread recompiles the hot method with <b>full optimisations</b>, using profile data gathered while it ran (Dynamic PGO): inlining, devirtualising the common case, and laying out hot paths first.', sample: 'Add → JIT (tier 1, optimised) → inlined into callers' },
  { title: 'Patch and run', text: 'The method\'s entry point is swapped to the new code. Future calls run the optimised version, with no restart needed.', sample: 'calls now jump to the tier 1 code' }
]

const quiz = [
  { q: 'What is inside a compiled .NET DLL?', options: ['Machine code for x64 only', 'IL plus metadata, compiled to machine code at runtime', 'C# source code', 'JavaScript'], answer: 1, why: 'IL is platform-neutral. The JIT (or AOT) produces the CPU-specific code.' },
  { q: 'Why is the first request to a fresh ASP.NET Core app slower?', options: ['The network warms up', 'Methods are being JIT-compiled for the first time', 'The GC runs first', 'Logging is slow'], answer: 1, why: 'Every method on the path is JIT-compiled on its first call. ReadyToRun or Native AOT reduces this.' },
  { q: 'What does Dynamic PGO use to optimise tier 1 code?', options: ['Your comments', 'Data observed while the method ran, such as which types and branches are common', 'The source file size', 'Nothing'], answer: 1, why: 'Profile-guided optimisation can, for example, inline the one implementation an interface call usually hits.' },
  { q: 'What is a main trade-off of Native AOT?', options: ['Slower startup', 'No runtime code generation: reflection-heavy and dynamic code may not work, and there is no tier 1 re-optimisation', 'Bigger memory use always', 'It only runs on Windows'], answer: 1, why: 'AOT gives fast startup and small self-contained apps, but needs trimming-safe code and gives up adaptive JIT optimisations.' }
]
</script>

<FlowAnim title="From C# to optimised machine code" :stages="stages" />

## Deep dive

### What the JIT optimises

| Optimisation | What it means |
|---|---|
| **Inlining** | copy a small method's body into its caller, so there is no call overhead and further optimisations become possible |
| **Devirtualisation** | turn an interface or virtual call into a direct call when the type is known (or usually the same, with PGO) |
| **Bounds-check elimination** | drop `array[i]` range checks when the loop proves `i` is always valid |
| **Loop optimisations** | hoist invariant work out of loops, unroll, clone loops |
| **Vectorisation** | use SIMD instructions (AVX, NEON) for many values at once |
| **Constant folding** | compute `60 * 60 * 24` at compile time |
| **Struct promotion** | keep struct fields in CPU registers instead of memory |

You can help it by writing straightforward code: `sealed` classes, small methods, `for` loops over arrays and spans, and `static readonly` values (tier 1 treats them as constants).

### Tiering and on-stack replacement

A method with a long-running loop might be called only **once** but run for minutes. **OSR (on-stack replacement)** lets the runtime switch to optimised code **in the middle of the loop**, so it doesn't stay at tier 0 forever.

### Startup options

| Mode | How | Startup | Peak speed | Notes |
|---|---|---|---|---|
| JIT (default) | IL compiled at runtime | ok | best (PGO) | full flexibility |
| ReadyToRun | `<PublishReadyToRun>true</PublishReadyToRun>` | faster | best (re-JITs hot code) | bigger files |
| Native AOT | `<PublishAot>true</PublishAot>` | fastest | very good | no runtime codegen; reflection limits; single native binary |

Native AOT is ideal for CLI tools, serverless functions and containers that scale up from zero. Use the trimming and AOT analysers to find incompatible code.

### Seeing it for yourself

```bash
# print the machine code the JIT produces for a method
DOTNET_JitDisasm="Add" dotnet run -c Release

# disable tiering to compare
DOTNET_TieredCompilation=0 dotnet run -c Release
```

Sites like sharplab.io show IL and assembly for a snippet right in the browser.

### What this means for benchmarks

Because the first calls run unoptimised tier 0 code, timing a method with a `Stopwatch` straight away measures the **wrong code**. Benchmarking tools warm up first, until tier 1 kicks in. That's one of many reasons to use BenchmarkDotNet (next lesson).

## Common mistakes

- **Measuring Debug builds.** Optimisations are off, so the numbers mean nothing. Always use `-c Release`.
- **Timing the first call** and blaming the code for JIT cost.
- **Using Native AOT with heavy reflection** (some serializers, DI scanning) without checking the analyser warnings.
- **Micro-tuning for the JIT** before profiling. Clear code plus the right algorithm almost always wins.
- **Huge methods.** They are less likely to be inlined or fully optimised. Split hot paths out.

<Quiz :questions="quiz" />

**Next:** [Benchmarking →](/en/performance/benchmarking)
