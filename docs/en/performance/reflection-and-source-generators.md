# Reflection, attributes & source generators

<div class="tldr">
<b>In one sentence</b> <b>Attributes</b> attach extra information to your code; <b>reflection</b> reads that information (and any type's members) <b>at runtime</b>; <b>source generators</b> read it <b>at compile time</b> and write the code for you, which is faster and works with Native AOT.
</div>

How does a JSON serializer know your property names? How does ASP.NET Core find your controllers, or xUnit find methods marked `[Fact]`? They inspect your code as data, either while the program runs (reflection) or while it compiles (source generators). This is the machinery behind most .NET frameworks.

## Real-life analogy

<div class="analogy">

Attributes are **sticky labels** on boxes in a warehouse: "fragile", "this side up", "keep cold".

**Reflection** is a worker who walks the warehouse **during the working day**, reading every label and deciding what to do. It's flexible, but slow, and it holds everything up.

A **source generator** reads all the labels **the night before** and prints exact instructions for every box. In the morning, work just follows the printed plan: fast, with no searching.

</div>

## Watch it: reflection vs a source generator

<script setup>
const stages = [
  { title: 'Attribute', text: 'You put metadata on your code. An attribute is just a class, and on its own it <b>does nothing</b>. Something has to read it.', sample: 'public class User\n{\n    [JsonPropertyName("user_name")]\n    public string Name { get; set; } = "";\n}' },
  { title: 'Reflection (runtime)', text: 'At runtime, the serializer asks the type system: "what properties does <code>User</code> have, and what attributes are on them?" Then it reads values through slow, dynamic calls.', sample: 'foreach (var p in typeof(User).GetProperties())\n{\n    var attr = p.GetCustomAttribute<JsonPropertyNameAttribute>();\n    var value = p.GetValue(user);   // dynamic and slow\n}' },
  { title: 'Cost', text: 'Discovering types and members takes time at startup, every <code>GetValue</code> is much slower than a direct property access, and the trimmer can\'t tell which members are used, which breaks Native AOT.', sample: 'startup: scan types\nper call: dynamic lookups\nAOT: members may be trimmed away' },
  { title: 'Source generator (compile time)', text: 'A generator runs <b>inside the compiler</b>, reads the same attributes from your syntax, and emits ordinary C# that is compiled along with your code.', sample: '[JsonSerializable(typeof(User))]\npartial class AppJsonContext : JsonSerializerContext { }' },
  { title: 'Generated code', text: 'The output is plain, direct code, with no lookups at runtime. It\'s fast, trimming-safe and AOT-friendly, and you can open and read it in your IDE.', sample: '// generated\nwriter.WriteString("user_name", value.Name);' }
]

// Memory animation
const memTitle = 'Reflection and boxing'
const memCode = `var order = new Order { Total = 99.5m };

PropertyInfo prop = typeof(Order).GetProperty("Total")!;
object? value = prop.GetValue(order);
decimal total = (decimal)value!;

prop.SetValue(order, 120m);`
const yO = (t) => ({ id: '#1', type: 'Order', fields: [{ name: 'Total', value: t }] })
const yP = { id: '#2', type: 'PropertyInfo', fields: [{ name: 'Name', value: '"Total"' }, { name: 'PropertyType', value: 'decimal' }] }
const yBox = (id, v, g) => ({ id, type: 'boxed decimal', value: v, garbage: g })
const yOrder = { name: 'order', type: 'Order', ref: '#1' }
const yProp = { name: 'prop', type: 'PropertyInfo', ref: '#2' }
const yS = (...vars) => [{ frame: 'Main', vars }]
const memSteps = [
  { line: 1, text: 'An ordinary object: the decimal <code>Total</code> is stored inside it.', stack: yS(yOrder), heap: [yO('99.5')] },
  { line: 3, text: 'Reflection hands out information about a type as <b>objects</b> too: <code>PropertyInfo</code> lives on the heap. .NET caches it, but the first lookup does real work.', stack: yS(yOrder, yProp), heap: [yO('99.5'), yP] },
  { line: 4, badge: 'boxing', text: '<code>GetValue</code> cannot know the property type at compile time, so it returns <code>object</code>: the decimal is <b>boxed</b> into a new object.', stack: yS(yOrder, yProp, { name: 'value', type: 'object', ref: '#3' }), heap: [yO('99.5'), yP, yBox('#3', '99.5')] },
  { line: 5, badge: 'unboxing', text: 'The cast (unboxing) copies the value onto the stack. The box is no longer needed.', stack: yS(yOrder, yProp, { name: 'total', type: 'decimal', value: '99.5' }), heap: [yO('99.5'), yP, yBox('#3', '99.5', true)] },
  { line: 7, badge: 'boxing', text: '<code>SetValue</code> also takes the value as <code>object</code>, so 120m is boxed again. A direct <code>order.Total = 120m</code> would allocate nothing. Source generators turn this kind of code into plain, typed code at compile time.', stack: yS(yOrder, yProp, { name: 'total', type: 'decimal', value: '99.5' }), heap: [yO('120'), yP, yBox('#3', '99.5', true), yBox('#4', '120', true)] }
]

const quiz = [
  { q: 'What does an attribute like <code>[Obsolete]</code> do on its own?', options: ['Changes how the method runs', 'Nothing, until a tool (the compiler, a framework or reflection) reads it', 'Deletes the method', 'Makes it private'], answer: 1, why: 'Attributes are metadata. The compiler reads <code>[Obsolete]</code> and emits a warning; other attributes are read by frameworks.' },
  { q: 'Why is reflection a problem for Native AOT and trimming?', options: ['It isn\'t', 'Members accessed only by name at runtime look unused, so the trimmer may remove them', 'Reflection needs the internet', 'AOT has no types'], answer: 1, why: 'The trimmer analyses static references. Strings like <code>"Name"</code> passed to <code>GetProperty</code> are invisible to it.' },
  { q: 'When does a source generator run?', options: ['At runtime, on the first call', 'During compilation, adding new C# to your project', 'Only in tests', 'When the app is deployed'], answer: 1, why: 'Generators are compiler plugins. Their output is compiled like code you wrote yourself.' },
  { q: 'Which is a good use of reflection today?', options: ['Reading a property in a hot loop', 'Tooling, plugins and one-off startup discovery where flexibility matters more than speed', 'Replacing all interfaces', 'Serialising every request in an AOT app'], answer: 1, why: 'Reflection is fine where speed doesn\'t matter. In hot paths or AOT apps, prefer generated code.' }
]
</script>

<FlowAnim title="Two ways to read your code as data" :stages="stages" />

## What happens in memory

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Deep dive

### Attributes

```csharp
[Obsolete("Use PlaceOrderAsync instead")]          // the compiler warns callers
public void PlaceOrder() { }

public class CreateUser
{
    [Required, EmailAddress] public string Email { get; set; } = "";   // read by validation
    [Range(18, 120)] public int Age { get; set; }
}

[Fact]                                               // read by the xUnit test runner
public void Test() { }
```

Writing your own is simple:

```csharp
[AttributeUsage(AttributeTargets.Property)]
public sealed class SensitiveAttribute : Attribute { }

public class Customer
{
    public string Name { get; set; } = "";
    [Sensitive] public string TaxId { get; set; } = "";
}
```

### Reflection

```csharp
Type t = typeof(Customer);            // or obj.GetType()
Console.WriteLine(t.FullName);

foreach (PropertyInfo p in t.GetProperties())
{
    bool hidden = p.IsDefined(typeof(SensitiveAttribute));
    Console.WriteLine($"{p.Name}: {(hidden ? "***" : p.GetValue(customer))}");
}

object? instance = Activator.CreateInstance(t);          // create without 'new'
MethodInfo? m = t.GetMethod("ToString");
m?.Invoke(instance, null);                               // call by name
```

Reflection can do almost anything, including reaching private members. That's why it powers ORMs, serializers, DI containers and test frameworks. Its costs:

- **slow**: dynamic lookups and invocations, boxing of arguments,
- **fragile**: renaming a property doesn't update the strings that refer to it,
- **AOT- and trimming-unfriendly**.

If you must use it in a loop, look members up **once** and cache them, or compile them to delegates.

### `nameof`: no reflection needed

```csharp
throw new ArgumentNullException(nameof(customer));   // "customer", checked by the compiler
```

### Source generators

A source generator is a compiler plugin (an `IIncrementalGenerator` in a separate project) that inspects your code and **adds** new source files. You use far more of them than you write:

```csharp
// System.Text.Json: serializer code generated at compile time
[JsonSerializable(typeof(Order))]
internal partial class ShopJsonContext : JsonSerializerContext { }
var json = JsonSerializer.Serialize(order, ShopJsonContext.Default.Order);

// Regex compiled to C# at build time
[GeneratedRegex(@"^\d{3}-\d{4}$")]
private static partial Regex PhoneRegex();

// High-performance logging
[LoggerMessage(Level = LogLevel.Warning, Message = "Retry {Attempt} for {Url}")]
static partial void LogRetry(ILogger logger, int attempt, string url);
```

The pattern is always the same: you write a **`partial`** declaration with an attribute, and the generator fills in the other half. Generated files appear under **Dependencies → Analyzers** in your IDE, and you can step into them while debugging.

### Choosing

| Need | Use |
|---|---|
| Metadata a framework should act on | attributes |
| Plugins discovered at runtime, tooling, rare one-off inspection | reflection |
| Repetitive code driven by your types (serialisers, mappers, regexes, logging) | source generators |
| Native AOT or trimmed apps | source generators, and avoid reflection |

## Common mistakes

- **Reflection in hot paths.** Cache the `PropertyInfo`, compile delegates, or switch to a generator.
- **Member names as strings.** `GetProperty("Name")` breaks silently on rename. Use `nameof`.
- **Using reflection to get around encapsulation** (reading private fields) in production code.
- **Forgetting `partial`** on the class or method a generator needs to complete.
- **Enabling AOT and ignoring the trimming warnings.** They're telling you which reflection will fail at runtime.

<Quiz :questions="quiz" />

**Next:** [Module quiz: Performance & internals →](/en/quiz/performance)
