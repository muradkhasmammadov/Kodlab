# Records, structs & enums

<div class="tldr">
<b>In one sentence</b> Use a <b>record</b> for data that is equal when its contents are equal, a <b>struct</b> for small values copied around like numbers, and an <b>enum</b> for a fixed set of named options.
</div>

Classes are the default, but C# has three other kinds of types, each built for a specific job. Picking the right one makes your intent obvious and removes a lot of hand-written code.

## Real-life analogy

<div class="analogy">

- A **record** is like a **banknote's value**: two €10 notes are "the same" for every practical purpose, even though they are separate pieces of paper.
- A **struct** is like a **number written on a sticky note**: handing it to someone means handing them a copy.
- An **enum** is a **traffic light**: it can only ever be Red, Yellow or Green, never "Purple" or 42.

</div>

## Watch it: class vs record equality

<script setup>
const code = `class PointC { public int X, Y; }
record PointR(int X, int Y);

var c1 = new PointC { X = 1, Y = 2 };
var c2 = new PointC { X = 1, Y = 2 };
Console.WriteLine(c1 == c2);

var r1 = new PointR(1, 2);
var r2 = new PointR(1, 2);
Console.WriteLine(r1 == r2);

var r3 = r1 with { Y = 9 };
Console.WriteLine(r3);`

const pc = (id) => ({ id, type: 'PointC', fields: [{ name: 'X', value: '1' }, { name: 'Y', value: '2' }] })
const pr = (id, y = '2') => ({ id, type: 'PointR', fields: [{ name: 'X', value: '1' }, { name: 'Y', value: y }] })
const v = (...xs) => [{ frame: 'Main', vars: xs }]
const C = [{ name: 'c1', type: 'PointC', ref: '#1' }, { name: 'c2', type: 'PointC', ref: '#2' }]
const R = [{ name: 'r1', type: 'PointR', ref: '#3' }, { name: 'r2', type: 'PointR', ref: '#4' }]
const steps = [
  { line: 5, text: 'Two <b>class</b> objects with identical data. They are two separate objects on the heap.', stack: v(...C), heap: [pc('#1'), pc('#2')], output: [] },
  { line: 6, badge: 'reference equality', text: 'For a class, <code>==</code> asks "is this the <b>same object</b>?" #1 and #2 are different, so: <b>False</b>.', stack: v(...C), heap: [pc('#1'), pc('#2')], output: ['False'] },
  { line: 9, text: 'Two <b>record</b> objects with identical data. Still two objects on the heap.', stack: v(...C, ...R), heap: [pc('#1'), pc('#2'), pr('#3'), pr('#4')], output: ['False'] },
  { line: 10, badge: 'value equality', text: 'For a record, the compiler generated an <code>==</code> that compares <b>every property</b>. X and Y match, so: <b>True</b>.', stack: v(...C, ...R), heap: [pc('#1'), pc('#2'), pr('#3'), pr('#4')], output: ['False', 'True'] },
  { line: 12, badge: 'non-destructive copy', text: '<code>with</code> creates a <b>copy</b> of r1 with Y changed. r1 itself is untouched: records are immutable by default.', stack: v(...C, ...R, { name: 'r3', type: 'PointR', ref: '#5' }), heap: [pc('#1'), pc('#2'), pr('#3'), pr('#4'), pr('#5', '9')], output: ['False', 'True'] },
  { line: 13, text: 'Records also get a readable <code>ToString()</code> for free.', stack: v(...C, ...R, { name: 'r3', type: 'PointR', ref: '#5' }), heap: [pc('#1'), pc('#2'), pr('#3'), pr('#4'), pr('#5', '9')], output: ['False', 'True', 'PointR { X = 1, Y = 9 }'] }
]

const quiz = [
  { q: '<code>record Money(decimal Amount, string Currency);</code> Is <code>new Money(5, "EUR") == new Money(5, "EUR")</code>?', options: ['True', 'False', 'Compile error', 'Depends on the runtime'], answer: 0, why: 'Records compare by value: same type and equal properties means equal.' },
  { q: 'What does <code>var b = a with { Name = "Bo" };</code> do to <code>a</code>?', options: ['Changes its Name', 'Nothing: it makes a modified copy', 'Deletes it', 'Makes a and b the same object'], answer: 1, why: '<code>with</code> is non-destructive. It copies all properties and then applies your changes to the copy.' },
  { q: 'Which is the best fit for a <code>struct</code>?', options: ['A Customer with 20 properties', 'A small, immutable value like a 2D point or a temperature', 'Anything that needs inheritance', 'A service class'], answer: 1, why: 'Structs are copied on every assignment, so they suit small values (roughly 16 bytes or less) that behave like numbers.' },
  { q: '<code>enum Color { Red, Green, Blue }</code>. What is <code>(int)Color.Blue</code>?', options: ['0', '1', '2', '3'], answer: 2, why: 'Enum members are numbered from 0 unless you give values yourself.' }
]
</script>

<Stepper title="Class equality vs record equality" :code="code" :steps="steps" />

## Deep dive

### Records

```csharp
public record Person(string Name, int Age);          // positional record (a class)

var p = new Person("Ada", 36);
var (name, age) = p;                                  // deconstruction for free
var older = p with { Age = 37 };
```

One line gives you: a constructor, `init`-only properties, value-based `Equals`/`==`/`GetHashCode`, `ToString`, deconstruction and `with`. Records are perfect for **DTOs, API messages, events and value objects**.

You can still add members, and use `record struct` when you want a value-type record:

```csharp
public record Order(int Id, IReadOnlyList<Line> Lines)
{
    public decimal Total => Lines.Sum(l => l.Price);
}
public readonly record struct Coordinate(double Lat, double Lng);
```

### Structs

```csharp
public readonly struct Temperature(double celsius)
{
    public double Celsius { get; } = celsius;
    public double Fahrenheit => Celsius * 9 / 5 + 32;
}
```

- **Value type:** the data lives directly in the variable (on the stack, or inline inside the containing object). Assigning **copies** it. See [Stack, heap & references](/en/memory/value-vs-reference).
- **No inheritance** (but they can implement interfaces).
- Always have a default value where every field is zero, `default(Temperature)`.
- Mark them `readonly` so nobody can mutate a copy by accident.

Choose a struct when the type is **small** (about 16 bytes or less), **immutable**, and logically a **single value**. `int`, `DateTime`, `Guid` and `decimal` are all structs.

### Enums

```csharp
public enum OrderStatus { Pending, Paid, Shipped, Cancelled }

var s = OrderStatus.Paid;
if (s == OrderStatus.Shipped) { }
string text = s.ToString();                       // "Paid"
var parsed = Enum.Parse<OrderStatus>("Shipped");
```

An enum is just a **named integer**, so it costs nothing at runtime and stops typos like `"shiped"`.

For combinations, use **flags** with powers of two:

```csharp
[Flags]
public enum Permission { None = 0, Read = 1, Write = 2, Delete = 4 }

var p = Permission.Read | Permission.Write;
bool canWrite = p.HasFlag(Permission.Write);    // true
```

### Quick chooser

| You want... | Use |
|---|---|
| An entity with identity and behavior (Customer, Order) | `class` |
| Immutable data compared by value (DTO, event, Money) | `record` |
| A tiny value copied like a number (Point, Temperature) | `readonly struct` or `readonly record struct` |
| One of a fixed set of options | `enum` |

## Common mistakes

- **Big or mutable structs.** Large structs are slow to copy, and mutating one often changes a **copy** instead of the original (`list[0].X = 5` won't even compile for that reason).
- **Records with mutable collections.** `record Cart(List<Item> Items)` is still mutable inside, and equality compares the list **reference**, not its contents.
- **Using records for entities.** Two customers with the same name are not the same customer. Entities have identity, so use a class.
- **Trusting enum values blindly.** `(OrderStatus)42` compiles. Validate with `Enum.IsDefined` when values come from outside.
- **Storing enum names in a database and renaming the member later.** Renaming breaks old data. Store the number, or never rename.

<Quiz :questions="quiz" />

**Next:** [Static members & extension methods →](/en/oop/static-and-extension-methods)
