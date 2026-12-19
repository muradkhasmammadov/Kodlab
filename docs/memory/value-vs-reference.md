# Value vs reference types

<div class="tldr">
<b>💡 In one sentence:</b> A <b>value type</b> variable holds the <b>data itself</b>; a <b>reference type</b> variable holds only an <b>address (arrow)</b> pointing to an object somewhere else, on the heap.
</div>

This is one of the **most important ideas in C#**. Once it clicks, a lot of "weird" bugs suddenly make sense.

## 🌍 Real-life analogy

<div class="compare">
<div>

### 📄 Value type = a photocopy
You give a friend a **photocopy** of your notes. They scribble on it. **Your notes don't change**, because each of you has your own copy.

`int`, `double`, `bool`, `char`, `DateTime`, every `struct`, every `enum`

</div>
<div>

### 🏠 Reference type = a house address
You give a friend your **home address** on a piece of paper. They go there and paint the door red. **Your door is red now**, because you both had the address of the *same house*.

`class`, `string`, arrays, `List<T>`, delegates, `object`

</div>
</div>

## 🎬 Watch it: copying a value type

<script setup>
const code1 = `struct Point { public int X; }

var a = new Point { X = 1 };
var b = a;        // copy!
b.X = 99;
Console.WriteLine(a.X);`

const steps1 = [
  { line: 1, text: '<code>Point</code> is a <b>struct</b>, so it is a <b>value type</b>.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 3, text: '<code>a</code> is created. Its data (<code>X = 1</code>) lives <b>right inside the variable</b>, on the stack. There is no arrow, and nothing goes on the heap.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }] }], heap: [], output: [] },
  { line: 4, text: '<code>b = a</code> <b>copies all the data</b>. Now there are two completely separate Points. 📄📄', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }, { name: 'b', type: 'Point', value: '{ X = 1 }' }] }], heap: [], output: [] },
  { line: 5, text: 'We change <code>b</code>. Only <code>b</code>\'s copy changes.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }, { name: 'b', type: 'Point', value: '{ X = 99 }' }] }], heap: [], output: [] },
  { line: 6, text: '<code>a.X</code> is still <b>1</b>. ✅ Copies are independent.', stack: [{ frame: 'Main', vars: [{ name: 'a', type: 'Point', value: '{ X = 1 }' }, { name: 'b', type: 'Point', value: '{ X = 99 }' }] }], heap: [], output: ['1'] }
]

const code2 = `class Person { public string Name; }

var p1 = new Person { Name = "Ann" };
var p2 = p1;      // copies the ARROW
p2.Name = "Bob";
Console.WriteLine(p1.Name);
p1 = new Person { Name = "Cat" };`

const pv = (a, b) => [{ frame: 'Main', vars: [a, b].filter(Boolean) }]
const steps2 = [
  { line: 1, text: '<code>Person</code> is a <b>class</b>, so it is a <b>reference type</b>.', stack: pv(), heap: [], output: [] },
  { line: 3, text: '<code>new Person</code> creates the object on the <b>heap</b> (🏠 #1). The variable <code>p1</code> on the stack only holds an <b>arrow</b> to it (same colour = same object).', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 4, text: '<code>p2 = p1</code> copies <b>only the arrow</b>, not the object. Both variables now point to the <b>same house</b> 🏠.', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 5, text: 'We follow <code>p2</code>\'s arrow and change the object…', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }], output: [] },
  { line: 6, text: '…so <code>p1.Name</code> is <b>"Bob"</b> too! 😮 There was only ever <b>one</b> Person.', stack: pv({ name: 'p1', type: 'Person', ref: '#1' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }], output: ['Bob'] },
  { line: 7, text: 'Assigning a <b>new</b> object to <code>p1</code> only re-points <code>p1</code>\'s arrow. <code>p2</code> still points to #1, unchanged.', stack: pv({ name: 'p1', type: 'Person', ref: '#2' }, { name: 'p2', type: 'Person', ref: '#1' }), heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Bob"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: '"Cat"' }] }], output: ['Bob'] }
]

const code3 = `void Rename(Person p)
{
    p.Name = "Zed";       // changes the object
    p = new Person();     // only changes local copy of arrow
}

var me = new Person { Name = "Ann" };
Rename(me);
Console.WriteLine(me.Name);`

const steps3 = [
  { line: 7, text: 'We create a Person and point <code>me</code> at it.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 8, text: 'Calling <code>Rename</code> pushes a <b>new stack frame</b>. The parameter <code>p</code> receives a <b>copy of the arrow</b>. (C# always passes arguments <b>by value</b>; for a reference type, "the value" <i>is</i> the arrow.)', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Ann"' }] }], output: [] },
  { line: 3, text: 'Following the arrow changes the <b>shared object</b>, and the caller will see this.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }], output: [] },
  { line: 4, text: 'Re-pointing <code>p</code> only changes the <b>local copy</b> of the arrow. <code>me</code> is not affected.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }, { frame: 'Rename', vars: [{ name: 'p', type: 'Person', ref: '#2' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }] }], output: [] },
  { line: 5, text: 'The method ends and its <b>stack frame is thrown away</b>. Nobody points to #2 any more, so it is now <b>garbage</b>. The Garbage Collector will clean it up later.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }], garbage: true }], output: [] },
  { line: 9, text: 'Prints <b>"Zed"</b>: the change through the arrow stuck, but the re-pointing did not.', stack: [{ frame: 'Main', vars: [{ name: 'me', type: 'Person', ref: '#1' }] }], heap: [{ id: '#1', type: 'Person', fields: [{ name: 'Name', value: '"Zed"' }] }, { id: '#2', type: 'Person', fields: [{ name: 'Name', value: 'null' }], garbage: true }], output: ['Zed'] }
]

const quiz = [
  { q: '<code>int a = 5; int b = a; b = 10;</code>: what is <code>a</code>?', options: ['5', '10', '0', 'Compile error'], answer: 0, why: '<code>int</code> is a value type, so <code>b</code> got its own copy.' },
  { q: '<code>var l1 = new List&lt;int&gt;(); var l2 = l1; l2.Add(1);</code>: what is <code>l1.Count</code>?', options: ['0', '1', '2', 'It throws'], answer: 1, why: '<code>List</code> is a class. Both variables point to the same list.' },
  { q: 'Is it true that "value types always live on the stack"?', options: ['Yes, always', 'No: they live wherever their container lives (e.g. inside an object on the heap)', 'No: they always live on the heap', 'Only in Release mode'], answer: 1, why: 'A value-type <b>field</b> of a class lives inside that object on the heap. "Value" means <i>copied by value</i>, not <i>stored on the stack</i>.' },
  { q: 'Which of these is a reference type?', options: ['<code>DateTime</code>', '<code>int</code>', '<code>string</code>', '<code>bool</code>'], answer: 2, why: '<code>string</code> is a class. It behaves a bit like a value because it is <b>immutable</b>: you can never change a string object, only point to a new one.' }
]
</script>

<Stepper title="struct: copying copies the data" :code="code1" :steps="steps1" />

## 🎬 Watch it: copying a reference type

<Stepper title="class: copying copies the arrow" :code="code2" :steps="steps2" />

## 🎬 Passing to a method

This one surprises many developers:

<Stepper title="Changing the object vs re-pointing the arrow" :code="code3" :steps="steps3" />

## 🔍 Deep dive

### The stack and the heap

| | **Stack** | **Heap** |
|---|---|---|
| What lives there | Method frames: local variables, parameters, return addresses | Objects created with `new` (for classes), arrays, strings |
| Speed | Extremely fast: just move a pointer | Fast to allocate, but must be **garbage collected** |
| Lifetime | Freed automatically when the method returns | Lives until nothing references it, then the GC frees it |
| Size | Small (≈1 MB per thread) | Large (limited by memory) |

### "Value types live on the stack" is only half true ⚠️

The rule is: **a value type lives wherever its container lives.**

```csharp
class Order
{
    public int Quantity;     // int (value type)… but it lives ON THE HEAP,
}                            // inside the Order object
```

- A local `int` → on the stack (inside the method's frame).
- An `int` field of a class → inside that object, **on the heap**.
- An `int` captured by a lambda or used in an `async` method → moved to the heap.

The real difference is **copy semantics**. Value types are copied **by value**; reference types are copied **by reference (arrow)**.

### What a reference really is

A reference is basically a **memory address** (8 bytes on 64-bit). Unlike C/C++ pointers, you can't do arithmetic with it. The GC is also allowed to **move objects** and quietly update every reference to them. This is how it compacts memory.

### `null`

A reference variable can hold `null`, which means **"no arrow, I point nowhere."** Following a null arrow (`p.Name` when `p` is null) throws the famous `NullReferenceException`. Plain value types can't be null, but `int?` (`Nullable<int>`) can.

### When to make a `struct`

Make a type a `struct` when it is **small** (around 16 bytes or less), **immutable**, and represents **a single value**: `Point`, `Money`, `Color`, `DateTime`. Everything else should be a `class`. Big structs are slow, because every assignment copies every byte.

## ⚠️ Common mistakes

- Expecting `b = a` to make a copy of a **class** object. It doesn't, so both variables see each other's changes.
- Making a **mutable struct** and wondering why changes "disappear" (you changed a copy).
- Saying "structs are on the stack, classes are on the heap". Say "structs are copied, classes are shared" instead.

<Quiz :questions="quiz" />

**Next:** [Boxing & unboxing →](/memory/boxing)
