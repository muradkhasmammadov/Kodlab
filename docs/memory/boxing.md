# Boxing & unboxing

<div class="tldr">
<b>💡 In one sentence:</b> <b>Boxing</b> wraps a value type (like an <code>int</code>) inside a new object on the heap so it can be treated as an <code>object</code>; <b>unboxing</b> copies the value back out.
</div>

## 🌍 Real-life analogy

<div class="analogy">

You want to send a single **coin** 🪙 by post, but the post office only accepts **parcels** 📦. So you put the coin in a box, write a label on it ("contains: int") and send it. That's **boxing**. The person who receives it opens the box, checks the label, and takes the coin out. That's **unboxing**. If the label says "int" and they expect a "long", they refuse it, and you get an `InvalidCastException`.

</div>

Boxing a coin works fine, but boxing **millions** of coins wastes time and cardboard. In C#, the time is the allocation and the cardboard is garbage that the GC must clean up.

## 🎬 Watch it

<script setup>
const code = `int n = 42;
object o = n;      // boxing
n = 7;
int m = (int)o;    // unboxing
long x = (long)o;  // 💥 InvalidCastException`

const f = (vars) => [{ frame: 'Main', vars }]
const box = { id: '#1', type: 'Int32 (boxed)', value: '42' }
const steps = [
  { line: 1, text: 'A plain <code>int</code>: 4 bytes, right in the variable on the stack. No heap involved.', stack: f([{ name: 'n', type: 'int', value: '42' }]), heap: [] },
  { line: 2, text: '📦 <b>Boxing!</b> <code>object</code> is a reference type, so it needs an arrow to something on the heap. The runtime <b>allocates a new object</b>, <b>copies</b> 42 into it, and gives <code>o</code> the arrow. This happens <b>silently</b>: you don\'t see any <code>new</code>.', stack: f([{ name: 'n', type: 'int', value: '42' }, { name: 'o', type: 'object', ref: '#1' }]), heap: [box] },
  { line: 3, text: 'Changing <code>n</code> does <b>not</b> change the box. The box holds a <b>copy</b>.', stack: f([{ name: 'n', type: 'int', value: '7' }, { name: 'o', type: 'object', ref: '#1' }]), heap: [box] },
  { line: 4, text: '📭 <b>Unboxing:</b> the runtime checks the label ("is this really a boxed <code>int</code>?") and then <b>copies</b> the value back out into <code>m</code>.', stack: f([{ name: 'n', type: 'int', value: '7' }, { name: 'o', type: 'object', ref: '#1' }, { name: 'm', type: 'int', value: '42' }]), heap: [box] },
  { line: 5, text: '💥 You must unbox to the <b>exact</b> type that was boxed. The box says <code>Int32</code>, not <code>Int64</code>, so this throws <code>InvalidCastException</code>. (The fix is <code>(long)(int)o</code>.)', stack: f([{ name: 'n', type: 'int', value: '7' }, { name: 'o', type: 'object', ref: '#1' }, { name: 'm', type: 'int', value: '42' }]), heap: [box] }
]

const quiz = [
  { q: 'Which line causes boxing?', options: ['<code>int a = 5;</code>', '<code>object o = 5;</code>', '<code>int b = a + 1;</code>', '<code>var c = 5;</code>'], answer: 1, why: 'Storing a value type in an <code>object</code> variable requires a heap object, so it gets boxed.' },
  { q: 'Why is <code>List&lt;int&gt;</code> faster than the old <code>ArrayList</code>?', options: ['It uses less code', 'It stores ints directly, with no boxing', 'It is sorted', 'It runs on the GPU'], answer: 1, why: '<code>ArrayList</code> stores <code>object</code>, so every <code>int</code> gets boxed. The generic <code>List&lt;int&gt;</code> stores real ints.' },
  { q: '<code>object o = 1; double d = (double)o;</code>. What happens?', options: ['d = 1.0', 'Compile error', 'InvalidCastException at run time', 'd = 0'], answer: 2, why: 'The box contains an <code>Int32</code>, and you can only unbox to exactly that type.' }
]
</script>

<Stepper :code="code" :steps="steps" />

## 🔍 Deep dive

### Why does boxing exist?

In .NET **everything derives from `object`**, including `int`. This **unified type system** means you can write a method that accepts *anything*:

```csharp
void Print(object value) => Console.WriteLine(value.ToString());
Print(42);      // the int is boxed to fit an object parameter
Print("hi");    // no boxing, because string is already a reference type
```

### What a boxed object looks like in memory

Every object on the heap carries a small header, so a boxed `int` takes ~24 bytes instead of 4 (on 64-bit):

```
┌──────────────────┐
│ object header    │  8 bytes  (used for locking, hash code…)
│ method table ptr │  8 bytes  (the "label": which type is inside)
│ 42               │  4 bytes  (+ padding)
└──────────────────┘
```

### Hidden boxing: where it sneaks in

```csharp
ArrayList list = new(); list.Add(1);        // boxed ❌, use List<int>
string s = string.Format("{0}", 5);         // boxed (an object param)
IComparable c = 5;                          // boxed: casting a struct to an interface
Enum.HasFlag(...)                           // used to box (fixed in newer .NET)
```

Modern C# avoids most of these: **generics** (`List<int>`) and **string interpolation** (`$"{n}"`, which uses special handlers) don't box.

### Seeing it in IL

On [sharplab.io](https://sharplab.io), boxing shows up as an explicit IL instruction:

```
ldc.i4.s 42
box [System.Runtime]System.Int32     // ← here it is
```

## ⚠️ Common mistakes

- Using non-generic collections (`ArrayList`, `Hashtable`). Use `List<T>` and `Dictionary<TKey,TValue>`.
- Unboxing to the wrong type (`(long)o` when an `int` was boxed).
- Expecting that changing the original variable changes the boxed copy.

<Quiz :questions="quiz" />

**Next:** [Garbage collection →](/memory/garbage-collection)
