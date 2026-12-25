# Benchmarking

<div class="tldr">
<b>In one sentence</b> Don't guess what's fast: <b>measure</b> it with <b>BenchmarkDotNet</b>, which handles warm-up, the JIT, statistics and memory allocation for you, so you compare real numbers instead of hunches.
</div>

Performance intuition is often wrong. The "obviously faster" version can be slower once the JIT and CPU caches get involved, and many "optimisations" make code harder to read for no measurable gain. A good benchmark turns opinions into data.

## Real-life analogy

<div class="analogy">

Timing a car with a **stopwatch from the moment you turn the key**, once, on a cold engine, and declaring its top speed: that's `Stopwatch` around one call.

A real test track lets the engine **warm up**, does **many runs**, ignores the one where a bird flew past, and reports the **average and the spread**. BenchmarkDotNet is the test track.

</div>

## Watch it: what BenchmarkDotNet does

<script setup>
const stages = [
  { title: 'Build in Release', text: 'Your benchmark project is compiled and run in a <b>separate process</b>, with optimisations on and no debugger attached.', sample: 'dotnet run -c Release' },
  { title: 'Pilot', text: 'It works out how many times to call your method per iteration, so each measurement is long enough to time accurately, even for nanosecond operations.', sample: 'Pilot: 1,048,576 ops per iteration' },
  { title: 'Warm-up', text: 'Runs the code until the JIT has produced the optimised tier 1 version and caches are warm. These runs are thrown away.', sample: 'WorkloadWarmup  1..6' },
  { title: 'Measure', text: 'Many measured iterations, with outliers detected and removed, and the overhead of the benchmark harness itself subtracted.', sample: 'WorkloadActual  1..15' },
  { title: 'Report', text: 'Mean, error, standard deviation, and with <code>[MemoryDiagnoser]</code> the bytes allocated and GC counts per operation.', sample: '| Method  | N    | Mean       | Allocated |\n| Concat  | 1000 | 377,532 ns | 2840456 B |\n| Builder | 1000 |   6,526 ns |   14712 B |' }
]

// Memory animation
const memTitle = 'What [MemoryDiagnoser] counts'
const memCode = `[MemoryDiagnoser]
public class JoinBench
{
    string[] words = { "a", "b", "c" };

    [Benchmark]
    public string Concat()
    {
        string s = ">";
        foreach (var w in words) s += w;
        return s;
    }

    [Benchmark]
    public string Builder()
    {
        var sb = new StringBuilder(">");
        foreach (var w in words) sb.Append(w);
        return sb.ToString();
    }
}`
const yWords = { id: '#1', type: 'string[]', value: '{ "a", "b", "c" }' }
const yLit = { id: '#2', type: 'string', value: '">" (literal)' }
const yStr = (id, v, g) => ({ id, type: 'string', value: v, garbage: g })
const yC = (s, w) => [{ frame: 'Concat', vars: [{ name: 's', type: 'string', ref: s }, ...(w ? [{ name: 'w', value: w }] : [])] }]
const yB = (len, buf, res) => [{ frame: 'Builder', vars: [{ name: 'sb', ref: '#6' }] }]
const ySb = (len, buf) => [{ id: '#6', type: 'StringBuilder', fields: [{ name: 'chunk', ref: '#7' }, { name: 'Length', value: len }] }, { id: '#7', type: 'char[16]', value: buf }]
const memSteps = [
  { line: 9, badge: 'Concat', text: '<code>s</code> points to a literal. Literals are created once and the measurement does not count them.', stack: yC('#2'), heap: [yWords, yLit] },
  { line: 10, badge: 'w = "a"', text: 'Strings are immutable, so <code>s += w</code> does not change the old text: it allocates a <b>new</b> string and copies every character into it.', stack: yC('#3', '"a"'), heap: [yWords, yLit, yStr('#3', '">a"')] },
  { line: 10, badge: 'w = "b"', text: 'Another new, longer string. The previous one is garbage now.', stack: yC('#4', '"b"'), heap: [yWords, yLit, yStr('#3', '">a"', true), yStr('#4', '">ab"')] },
  { line: 11, badge: 'w = "c"', text: 'Three words, three new strings. As the word count grows, each step also copies longer and longer text.', stack: yC('#5'), heap: [yWords, yLit, yStr('#3', '">a"', true), yStr('#4', '">ab"', true), yStr('#5', '">abc"')] },
  { line: 17, badge: 'Builder', text: 'The second benchmark runs on its own. A <code>StringBuilder</code> is one object that keeps the characters in a <b>mutable buffer</b> (a char array).', stack: yB(), heap: [yWords, ...ySb('1', '">"')] },
  { line: 18, text: '<code>Append</code> writes the characters into that same buffer: no new objects. Only when the buffer fills does it allocate a bigger chunk, not on every step.', stack: yB(), heap: [yWords, ...ySb('4', '">abc"')] },
  { line: 19, text: '<code>ToString()</code> creates one string at the end. Here both methods made 3 objects. The difference shows when the word count grows, and <code>[MemoryDiagnoser]</code> reports it in the <b>Allocated</b> column.', stack: yB(), heap: [yWords, ...ySb('4', '">abc"'), yStr('#8', '">abc"')] }
]

const quiz = [
  { q: 'Why is <code>Stopwatch</code> around a single call a bad benchmark?', options: ['Stopwatch is inaccurate', 'It includes JIT time, runs unoptimised tier 0 code, and has no statistics', 'It only measures memory', 'It needs admin rights'], answer: 1, why: 'One cold run measures JIT compilation and noise, not the steady-state speed of your code.' },
  { q: 'What does <code>[MemoryDiagnoser]</code> add?', options: ['Faster runs', 'Allocated bytes and GC collection counts per operation', 'A memory leak detector', 'Debug symbols'], answer: 1, why: 'Allocations often matter more than raw speed, because they create GC pressure under load.' },
  { q: 'A benchmark computes a value and never uses it. What can happen?', options: ['Nothing', 'The JIT may optimise the work away entirely, giving impossibly fast results', 'It throws', 'It runs twice'], answer: 1, why: 'Return the result from the benchmark method so BenchmarkDotNet consumes it, preventing dead-code elimination.' },
  { q: 'Version A has a Mean of 100 ns ± 40 ns, version B 110 ns ± 45 ns. Conclusion?', options: ['A is clearly faster', 'The difference is within the noise; it is not meaningful', 'B is faster', 'Both are broken'], answer: 1, why: 'Look at the error and standard deviation. Overlapping ranges mean you can\'t claim a winner.' }
]
</script>

<FlowAnim title="Inside a BenchmarkDotNet run" :stages="stages" />

## What happens in memory

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Deep dive

### Your first benchmark

```bash
dotnet new console -o Bench
cd Bench
dotnet add package BenchmarkDotNet
```

```csharp
using System.Text;
using BenchmarkDotNet.Attributes;
using BenchmarkDotNet.Running;

BenchmarkRunner.Run<StringBuilding>();

[MemoryDiagnoser]
public class StringBuilding
{
    [Params(10, 1000)]
    public int N;

    [Benchmark(Baseline = true)]
    public string Concat()
    {
        var s = "";
        for (int i = 0; i < N; i++) s += i;
        return s;                            // return the result so it isn't optimised away
    }

    [Benchmark]
    public string Builder()
    {
        var sb = new StringBuilder();
        for (int i = 0; i < N; i++) sb.Append(i);
        return sb.ToString();
    }
}
```

```bash
dotnet run -c Release
```

### Reading the results

This is the real output of the benchmark above (BenchmarkDotNet 0.15, .NET 8, a 4-core Intel Xeon cloud machine). Your numbers will be different, but the shape will be the same:

```text
| Method  | N    | Mean          | Error        | StdDev        | Ratio | Gen0    | Allocated |
|-------- |----- |--------------:|-------------:|--------------:|------:|--------:|----------:|
| Concat  | 10   |     149.69 ns |     6.849 ns |     20.196 ns |  1.02 |  0.0024 |     336 B |
| Builder | 10   |      62.87 ns |     1.555 ns |      4.435 ns |  0.43 |  0.0011 |     152 B |
| Concat  | 1000 | 377,532.14 ns | 8,624.948 ns | 25,159.381 ns |  1.00 | 20.5078 | 2840456 B |
| Builder | 1000 |   6,526.15 ns |   449.656 ns |  1,325.821 ns |  0.02 |  0.1068 |   14712 B |
```

- **Mean**: average time per operation.
- **Error / StdDev**: how much the runs varied. A big spread means a noisy result.
- **Ratio**: compared to the `Baseline` (`Concat`).
- **Gen0**: Gen 0 collections per 1,000 operations. **Allocated**: managed memory per operation.

Notice the story it tells. At N = 10 the builder is about **2× faster**, which is a few dozen nanoseconds and rarely matters. At N = 1000, `+=` takes about **58× longer** (378 µs vs 6.5 µs) and allocates **2.8 MB** per call instead of **14 KB**, about 190× more garbage. The cost of `+=` grows with the square of the length, which is exactly what the string lesson predicted.

### Useful attributes

| Attribute | Purpose |
|---|---|
| `[Params(...)]` | run with several input sizes |
| `[GlobalSetup]` | prepare data once, outside the measurement |
| `[Arguments(...)]` | pass arguments to one benchmark method |
| `[SimpleJob(RuntimeMoniker.Net90)]` / `Net10_0` | compare .NET versions |
| `[DisassemblyDiagnoser]` | show the JIT's machine code |

### Micro vs macro

BenchmarkDotNet measures **micro** performance: one method in isolation. For the whole application, use:

- **profilers** (`dotnet-trace`, Visual Studio, Rider, PerfView) to find **where** time is spent,
- **load testing** (k6, NBomber, Bombardier) for requests per second and latency under load,
- **production metrics** (p50/p95/p99 latency), the numbers users actually feel.

The workflow: **profile** to find the hot spot, **benchmark** the alternatives, **change** the code, then **verify** in the real app.

## Common mistakes

- **Running in Debug** or with the debugger attached. BenchmarkDotNet warns you, so listen to it.
- **Setup inside the benchmark.** Creating test data in the measured method measures the setup. Use `[GlobalSetup]`.
- **Dead-code elimination.** Always return or consume the result.
- **Optimising code that isn't hot.** Saving 50 ns in code that runs once per request doesn't matter next to a 20 ms database call.
- **Ignoring allocations.** A version that's 5% faster but allocates 10× more can be slower under real load.

<Quiz :questions="quiz" />

**Next:** [Reflection, attributes & source generators →](/en/performance/reflection-and-source-generators)
