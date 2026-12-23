# Variables, types & nullability

<div class="tldr">
<b>In one sentence</b> A <b>variable</b> is a named box in memory, and its <b>type</b> decides what can go in the box, how big the box is, and what you can do with it.
</div>

## Real-life analogy

<div class="analogy">

Think of a kitchen with labelled containers: an **egg carton** only holds eggs, a **bottle** only holds liquid. You can't pour milk into an egg carton. C# works the same way: a variable of type `int` only holds whole numbers, and the compiler stops you if you try to put text in it. This is called being **statically typed**.

</div>

## Watch it

<script setup>
const code = `int age = 25;
double price = 9.99;
bool isOpen = true;
char grade = 'A';
string name = "Ada";
var count = 10;      // compiler infers: int
age = age + 1;
// age = "old";      // compile error!`

const main = (vars) => [{ frame: 'Main', vars }]
const v1 = { name: 'age', type: 'int', value: '25' }
const v2 = { name: 'price', type: 'double', value: '9.99' }
const v3 = { name: 'isOpen', type: 'bool', value: 'true' }
const v4 = { name: 'grade', type: 'char', value: "'A'" }
const v5 = { name: 'name', type: 'string', ref: '#1' }
const v6 = { name: 'count', type: 'int', value: '10' }
const s1 = { id: '#1', type: 'string', value: '"Ada"' }

const steps = [
  { line: 1, text: '<code>int</code> = a whole number (32 bits = 4 bytes). The box <code>age</code> is created and <b>25</b> is stored directly inside it.', stack: main([v1]), heap: [] },
  { line: 2, text: '<code>double</code> = a number with decimals (8 bytes). Use <code>decimal</code> for money, because <code>double</code> can have tiny rounding errors.', stack: main([v1, v2]), heap: [] },
  { line: 3, text: '<code>bool</code> holds only <code>true</code> or <code>false</code>. It is perfect for yes/no questions.', stack: main([v1, v2, v3]), heap: [] },
  { line: 4, text: '<code>char</code> holds a <b>single</b> character, written in single quotes.', stack: main([v1, v2, v3, v4]), heap: [] },
  { line: 5, text: '<code>string</code> is different! The text lives on the <b>heap</b>, and the variable only holds an <b>arrow (reference)</b> to it. We explain why in <a href="../memory/value-vs-reference">Stack, heap &amp; references</a>.', stack: main([v1, v2, v3, v4, v5]), heap: [s1] },
  { line: 6, text: '<code>var</code> lets the compiler <b>figure out the type</b> from the value. <code>count</code> is still an <code>int</code>, fixed forever. <code>var</code> is <b>not</b> "any type".', stack: main([v1, v2, v3, v4, v5, v6]), heap: [s1] },
  { line: 7, text: 'Variables can change their <b>value</b>. <code>age</code> becomes 26.', stack: main([{ ...v1, value: '26' }, v2, v3, v4, v5, v6]), heap: [s1] },
  { line: 8, text: 'But they can <b>never change their type</b>. Putting a string into an <code>int</code> box fails <b>at compile time</b>, before the program even runs. This catches a huge number of bugs early.', stack: main([{ ...v1, value: '26' }, v2, v3, v4, v5, v6]), heap: [s1] }
]

const quiz = [
  { q: 'What is the type of <code>x</code> in <code>var x = 3.5;</code>?', options: ['<code>var</code>', '<code>int</code>', '<code>double</code>', 'It can change later'], answer: 2, why: '<code>3.5</code> is a <code>double</code> literal, so the compiler makes <code>x</code> a <code>double</code>, permanently.' },
  { q: 'Which type should you use for money?', options: ['<code>float</code>', '<code>double</code>', '<code>decimal</code>', '<code>int</code>'], answer: 2, why: '<code>decimal</code> stores base-10 digits exactly, so 0.1 + 0.2 really equals 0.3.' },
  { q: 'When is <code>int n = "hello";</code> caught?', options: ['At compile time', 'When the line runs', 'Never', 'Only in Release builds'], answer: 0, why: 'C# is statically typed: the compiler checks types before the program runs.' },
  { q: 'With <code>string? name = null;</code>, what is <code>name?.Length ?? 0</code>?', options: ['<code>null</code>', '<code>0</code>', 'It throws <code>NullReferenceException</code>', 'It doesn\'t compile'], answer: 1, why: '<code>?.</code> stops at the null and gives <code>null</code>, and then <code>??</code> replaces that with 0. Nothing throws.' }
]
</script>

<Stepper :code="code" :steps="steps" />

## Deep dive

### The built-in types you'll use most

| C# keyword | .NET type | Size | Example | Notes |
|---|---|---|---|---|
| `int` | `System.Int32` | 4 bytes | `42` | ≈ ±2.1 billion |
| `long` | `System.Int64` | 8 bytes | `42L` | very large whole numbers |
| `double` | `System.Double` | 8 bytes | `3.14` | fast, but tiny rounding errors |
| `decimal` | `System.Decimal` | 16 bytes | `9.99m` | exact, use for money |
| `bool` | `System.Boolean` | 1 byte | `true` | |
| `char` | `System.Char` | 2 bytes | `'A'` | one UTF-16 character |
| `string` | `System.String` | varies | `"hi"` | reference type, immutable |

`int` is just a **nickname** (alias) for `System.Int32`. They are exactly the same thing.

### Why `0.1 + 0.2 != 0.3` with `double`

```csharp
Console.WriteLine(0.1 + 0.2 == 0.3);     // False 
Console.WriteLine(0.1m + 0.2m == 0.3m);  // True 
```

A `double` stores numbers in **binary**. Just as 1/3 can't be written exactly in decimal (0.3333…), 0.1 can't be stored exactly in binary. `decimal` stores **base-10 digits**, so it is exact for money.

### Overflow: when the box is too small

```csharp
int big = int.MaxValue;   // 2,147,483,647
big = big + 1;            // -2,147,483,648 (it wraps around!)

checked { big = int.MaxValue + 1; } // throws OverflowException instead
```

### Default values

Fields that you don't set get a **default value**: `0`, `false`, `'\0'`, or `null` for references. **Local** variables, though, must be assigned before you use them. The compiler enforces this.

## Nullability: "no value at all"

`null` means **"this variable points at nothing"**. It is the most common source of crashes in .NET: calling a member on `null` throws a `NullReferenceException`. C# gives you tools to say **up front** whether something may be missing, and to handle it safely.

### Nullable value types: `int?`

A plain `int` always holds a number. Add `?` and it can also be `null`, which is handy for "not answered yet":

```csharp
int? age = null;              // Nullable<int>
if (age.HasValue)
    Console.WriteLine(age.Value);
int years = age ?? 0;         // use 0 when age is null
```

### Nullable reference types: `string?`

In modern projects (`<Nullable>enable</Nullable>`, on by default since .NET 6), the compiler tracks nulls for you:

```csharp
string  name     = "Ada";     // promised never to be null
string? nickname = null;      // allowed to be null

Console.WriteLine(nickname.Length);   // warning: may be null
```

This is a **compile-time check only**. At runtime `string` and `string?` are the same type, so take the warnings seriously instead of silencing them with `!`.

### The null operators

| Operator | Name | Meaning | Example |
|---|---|---|---|
| `?.` | null-conditional | stop and give `null` if the left side is null | `user?.Address?.City` |
| `??` | null-coalescing | use the right side if the left is null | `name ?? "guest"` |
| `??=` | null-coalescing assignment | assign only if currently null | `cache ??= Load();` |
| `is null` | null check | the safest way to test for null | `if (user is null) return;` |
| `!` | null-forgiving | "trust me, it's not null" (silences the warning) | `nickname!.Length` |

They combine nicely:

```csharp
int length = nickname?.Length ?? 0;   // 0 when nickname is null
```

## Common mistakes

- Thinking `var` means "dynamic". It doesn't: the type is fixed at compile time.
- Using `double` or `float` for money. Use `decimal`.
- Forgetting the suffix: `decimal d = 9.99;` fails. You need `9.99m`.
- Dividing integers: `5 / 2` is `2`, not `2.5`. Use `5 / 2.0`.
- Silencing nullable warnings with `!` instead of handling the `null` case. The warning was right, and the crash will come at runtime.

<Quiz :questions="quiz" />

**Next:** [Control flow →](/en/foundations/control-flow)
