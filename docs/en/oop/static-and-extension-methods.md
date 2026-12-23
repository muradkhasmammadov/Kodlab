# Static members & extension methods

<div class="tldr">
<b>In one sentence</b> A <b>static</b> member belongs to the <b>type itself</b>, shared by everyone, instead of to one object; an <b>extension method</b> is a static method you can call <i>as if</i> it were an instance method on a type you don't own.
</div>

Not everything belongs to a particular object. `Math.Sqrt` doesn't need "a Math". A counter of how many orders were created is shared, not per-order. That's what `static` is for. Extension methods then build on `static` to let you add helpers like `"hello".Shout()`, and they're the trick that makes LINQ work.

## Real-life analogy

<div class="analogy">

In an office, each employee has their **own desk** (instance fields): their own stapler, their own notes. The office also has **one shared printer** in the hallway (a static member). Nobody owns it, everyone uses the same one, and if someone runs it out of paper, it's out for everybody.

An extension method is a **clip-on accessory**: you can't rebuild your phone, but you can clip on a lens and use it as if the phone always had it.

</div>

## Watch it: instance vs static data

<script setup>
const code = `class Ticket
{
    public static int Issued;      // one for the whole type
    public int Number;             // one per object

    public Ticket()
    {
        Issued++;
        Number = Issued;
    }
}

var a = new Ticket();
var b = new Ticket();
Console.WriteLine($"{a.Number} {b.Number} {Ticket.Issued}");`

const S = (n) => ({ id: 'static', type: 'Ticket (statics)', fields: [{ name: 'Issued', value: n }] })
const T = (id, n) => ({ id, type: 'Ticket', fields: [{ name: 'Number', value: n }] })
const steps = [
  { line: 3, text: 'Static fields live <b>once per type</b>, in a special area set up the first time the type is used. <code>Issued</code> starts at 0.', stack: [{ frame: 'Main', vars: [] }], heap: [S('0')], output: [] },
  { line: 8, text: 'The first Ticket is created. Its constructor increments the <b>shared</b> counter: 0 → 1.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Ticket', vars: [{ name: 'this', ref: '#1' }] }], heap: [S('1'), T('#1', '0')], output: [] },
  { line: 9, text: 'It copies the counter into <b>its own</b> <code>Number</code> field.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }] }], heap: [S('1'), T('#1', '1')], output: [] },
  { line: 13, text: 'The second Ticket bumps the <b>same</b> counter to 2 and stores 2 in its own Number.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }, { name: 'b', type: 'Ticket', ref: '#2' }] }], heap: [S('2'), T('#1', '1'), T('#2', '2')], output: [] },
  { line: 14, text: 'Instance data is reached through an object (<code>a.Number</code>), static data through the type name (<code>Ticket.Issued</code>).', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Ticket', ref: '#1' }, { name: 'b', type: 'Ticket', ref: '#2' }] }], heap: [S('2'), T('#1', '1'), T('#2', '2')], output: ['1 2 2'] }
]

const extStages = [
  { title: 'You write', text: 'A <b>static</b> method in a <b>static class</b>, whose first parameter has <code>this</code> in front of it.', sample: 'public static class StringExtensions\n{\n    public static string Shout(this string s)\n        => s.ToUpper() + "!";\n}' },
  { title: 'You call', text: 'Once the namespace is imported, it looks like <code>string</code> always had a <code>Shout</code> method.', sample: 'string msg = "hello".Shout();   // "HELLO!"' },
  { title: 'Compiler rewrites', text: 'The compiler simply turns the call into an ordinary static call. Nothing is added to <code>string</code> and no private data is reachable.', sample: 'string msg = StringExtensions.Shout("hello");' },
  { title: 'LINQ', text: '<code>Where</code>, <code>Select</code>, <code>OrderBy</code> and friends are all extension methods on <code>IEnumerable&lt;T&gt;</code>. That is how every collection "gets" them.', sample: 'numbers.Where(n => n > 2)\n// is really\nEnumerable.Where(numbers, n => n > 2)' }
]

const quiz = [
  { q: 'Inside a <code>static</code> method, can you use an instance field directly?', options: ['Yes', 'No: there is no <code>this</code> object', 'Only if it is public', 'Only in a struct'], answer: 1, why: 'A static method is called on the type, not on an object, so there is no instance whose fields it could read.' },
  { q: 'Where must an extension method be declared?', options: ['In the type it extends', 'In a non-generic static class', 'In any class', 'In an interface'], answer: 1, why: 'Extension methods are static methods in a static, non-nested, non-generic class, with <code>this</code> on the first parameter.' },
  { q: 'Can an extension method read a private field of the type it extends?', options: ['Yes', 'No: it is just an outside static method', 'Only with <code>ref</code>', 'Only for strings'], answer: 1, why: 'It is compiled to a normal static call, with the same access as any outside code.' },
  { q: 'Why is mutable static state risky?', options: ['It is slow', 'It is shared by all code and all threads, causing hidden coupling and race conditions', 'It is not garbage collected', 'It can\'t be strings'], answer: 1, why: 'Any code can change it at any time, tests affect each other, and two threads can update it at once.' }
]
</script>

<Stepper title="One counter, many tickets" :code="code" :steps="steps" />

## How extension methods work

<FlowAnim title="Extension methods are a compiler trick" :stages="extStages" />

## Deep dive

### Static members and static classes

```csharp
public static class Temperature          // a static class: only static members, can't be created
{
    public const double AbsoluteZero = -273.15;      // compile-time constant
    public static double ToFahrenheit(double c) => c * 9 / 5 + 32;
}

double f = Temperature.ToFahrenheit(20);
```

Static classes are good for **stateless helpers**: `Math`, `File`, `Path`, `Convert`.

### `const` vs `static readonly`

```csharp
public const int MaxItems = 100;                          // baked into callers at compile time
public static readonly DateTime StartedAt = DateTime.UtcNow;  // set once at runtime
```

Use `const` only for values that are truly universal (`Pi`, `DaysPerWeek`). If a `const` in a library changes, callers keep the **old** value until they recompile.

### Static constructors

```csharp
class Config
{
    public static readonly string Env;
    static Config() => Env = Environment.GetEnvironmentVariable("APP_ENV") ?? "dev";
}
```

It runs **once**, automatically, before the type is first used. It's thread-safe, but if it throws, the type is unusable for the rest of the program.

### `using static`

```csharp
using static System.Math;
double r = Sqrt(Pow(3, 2) + Pow(4, 2));   // no "Math." prefix
```

### Extension methods in practice

```csharp
public static class EnumerableExtensions
{
    public static bool IsEmpty<T>(this IEnumerable<T> source) => !source.Any();
}

if (orders.IsEmpty()) { }
```

They are great for small, readable helpers over types you don't own (`string`, `IEnumerable<T>`, `DateTime`). An instance method with the same signature **always wins** over an extension.

C# 14 adds **extension members**, which also allow extension properties:

```csharp
public static class StringExtensions
{
    extension(string s)
    {
        public bool IsBlank => string.IsNullOrWhiteSpace(s);
    }
}
```

## Common mistakes

- **Static mutable state as a shortcut.** A `static List<User>` "cache" is shared across requests and threads and makes testing painful. Use dependency injection with a proper lifetime instead.
- **Making everything static.** Static methods can't be swapped out in tests or overridden. Keep business logic in instances behind interfaces.
- **Extension methods that hide surprises.** `obj.SaveToDatabase()` as an extension looks like a harmless instance method but does I/O.
- **Forgetting the `using`.** The extension method "doesn't exist" until its namespace is imported.
- **Extending `object`.** An extension on `object` shows up on everything in IntelliSense. Keep the target type narrow.

<Quiz :questions="quiz" />

**Next:** [Module quiz: Object-oriented C# →](/en/quiz/oop)
