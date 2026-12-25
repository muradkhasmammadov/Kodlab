# Pattern matching

<div class="tldr">
<b>In one sentence</b> Pattern matching lets you test a value's <b>type, shape and contents</b> in one readable expression, and pull out the parts you need at the same time.
</div>

Old-style code checks a type, casts it, then checks properties one by one in nested `if`s. Patterns let you describe **what the data should look like**, and C# does the checking, casting and extracting for you. Combined with switch expressions, it turns long decision code into something that reads like a table.

## Real-life analogy

<div class="analogy">

Think of a **coin-sorting machine**. Each coin rolls down a ramp past a series of holes of different sizes. The coin drops through the **first hole it fits** and lands in the right bucket. You don't measure each coin by hand: the shapes do the sorting.

A switch expression is that ramp. Each arm is a hole, the first matching pattern wins, and `_` is the bucket at the end for anything else.

</div>

## Watch it: a switch expression, arm by arm

<script setup>
const code = `object[] items = { 0, 42, -3, "hi", null };

foreach (var x in items)
    Console.WriteLine(Describe(x));

static string Describe(object? x) => x switch
{
    null           => "nothing",
    0              => "zero",
    int n when n > 0 => $"positive {n}",
    int n          => $"negative {n}",
    string { Length: < 5 } s => $"short text '{s}'",
    _              => "something else"
};`

// Memory: the ints inside object[] are boxed, each one a small object on the heap.
const R = { '0': '#2', '42': '#3', '-3': '#4', '"hi"': '#5' }
const xv = (x) => (R[x] ? { name: 'x', type: 'object', ref: R[x] } : { name: 'x', type: 'object', value: x })
const D = (x, extra = []) => [{ frame: 'Main', vars: [{ name: 'items', type: 'object[]', ref: '#1' }, xv(x)] }, { frame: 'Describe', vars: [xv(x), ...extra] }]
const H = [{ id: '#1', type: 'object[]', fields: [{ name: '[0]', ref: '#2' }, { name: '[1]', ref: '#3' }, { name: '[2]', ref: '#4' }, { name: '[3]', ref: '#5' }, { name: '[4]', value: 'null' }] }, { id: '#2', type: 'boxed int', value: '0' }, { id: '#3', type: 'boxed int', value: '42' }, { id: '#4', type: 'boxed int', value: '-3' }, { id: '#5', type: 'string', value: '"hi"' }]
const steps = [
  { line: 9, badge: 'x = 0', text: '<code>null</code>? No. Is it the constant <code>0</code>? <b>Yes</b>, so the first matching arm wins: "zero".', stack: D('0'), heap: H, output: ['zero'] },
  { line: 10, badge: 'x = 42', text: 'Not null, not 0. <code>int n when n &gt; 0</code>: it <b>is</b> an int, so it is copied into <code>n</code>, and the <code>when</code> guard 42 &gt; 0 holds. Look at the heap: every int in the <code>object[]</code> is <b>boxed</b>, a small object of its own. The <code>int n</code> pattern copies the value back onto the stack (unboxing).', stack: D('42', [{ name: 'n', type: 'int', value: '42' }]), heap: H, output: ['zero', 'positive 42'] },
  { line: 11, badge: 'x = -3', text: 'It is an int, but the guard fails (-3 is not &gt; 0), so that arm is skipped. The next arm, <code>int n</code>, matches any int.', stack: D('-3', [{ name: 'n', type: 'int', value: '-3' }]), heap: H, output: ['zero', 'positive 42', 'negative -3'] },
  { line: 12, badge: 'x = "hi"', text: 'A <b>property pattern</b>: is it a string <i>whose Length is less than 5</i>? Yes, and it is bound to <code>s</code> as a <code>string</code>. No cast needed.', stack: D('"hi"', [{ name: 's', type: 'string', ref: '#5' }]), heap: H, output: ['zero', 'positive 42', 'negative -3', "short text 'hi'"] },
  { line: 8, badge: 'x = null', text: 'The very first arm catches null. Order matters: specific patterns go first, the catch-all <code>_</code> last. The compiler warns if an arm can never be reached. <code>null</code> points to no object, so there is nothing for it on the heap.', stack: D('null'), heap: H, output: ['zero', 'positive 42', 'negative -3', "short text 'hi'", 'nothing'] }
]

const quiz = [
  { q: 'What does <code>if (shape is Circle c)</code> do?', options: ['Creates a new Circle', 'Checks the type and, if it matches, gives you a typed variable <code>c</code>', 'Casts and throws if it fails', 'Compares references'], answer: 1, why: 'A declaration pattern checks and casts in one step. <code>c</code> is only definitely assigned where the test succeeded.' },
  { q: 'In a switch expression, what is <code>_</code>?', options: ['An error', 'The discard pattern: matches anything', 'Matches only null', 'The previous value'], answer: 1, why: '<code>_</code> is the catch-all arm. Without it, an unmatched value throws <code>SwitchExpressionException</code>.' },
  { q: 'Which pattern checks that an order has status Paid and a total over 100?', options: ['<code>order is Paid and > 100</code>', '<code>order is { Status: Status.Paid, Total: > 100 }</code>', '<code>order == { Paid, 100 }</code>', '<code>order switch Paid</code>'], answer: 1, why: 'Property patterns nest: each property gets its own sub-pattern.' },
  { q: 'Why prefer <code>x is null</code> over <code>x == null</code>?', options: ['It is shorter', 'It can\'t be changed by an overloaded == operator', 'It works on ints', 'There is no difference at all'], answer: 1, why: '<code>is null</code> always means a real null check, even if the type overloads <code>==</code>.' }
]
</script>

<Stepper title="The first matching arm wins" :code="code" :steps="steps" />

## Deep dive

### The pattern toolbox

| Pattern | Example | Matches when... |
|---|---|---|
| constant | `0`, `"yes"`, `null` | the value equals the constant |
| type / declaration | `int n`, `Circle c` | the value is that type (and binds it) |
| relational | `> 100`, `<= 0` | the comparison holds |
| logical | `>= 1 and <= 9`, `not null`, `"a" or "b"` | combined patterns hold |
| property | `{ Length: > 0 }` | the properties match their sub-patterns |
| positional | `(0, 0)` | the deconstructed parts match |
| list | `[1, 2, ..]`, `[var first, .., var last]` | the elements match (C# 11) |
| var | `var x` | always, and binds the value |
| discard | `_` | always |

### `is` patterns in `if`

```csharp
if (input is string { Length: > 0 } text)
    Console.WriteLine(text.Trim());

if (age is >= 13 and <= 19) Console.WriteLine("teen");

if (user is not null) { }
```

### Switch expressions for business rules

```csharp
decimal Shipping(Order o) => o switch
{
    { Total: >= 100 }                    => 0m,
    { Country: "AZ", Express: true }     => 15m,
    { Country: "AZ" }                    => 5m,
    { Express: true }                    => 30m,
    _                                    => 12m
};
```

That's a pricing table written as code. It's easy to read, easy to review, and the compiler checks every arm.

### Tuples and positional patterns

```csharp
string Winner(Move a, Move b) => (a, b) switch
{
    (Move.Rock, Move.Scissors) or (Move.Paper, Move.Rock) or (Move.Scissors, Move.Paper) => "A",
    var (x, y) when x == y => "draw",
    _ => "B"
};
```

### List patterns

```csharp
string Describe(int[] xs) => xs switch
{
    []                  => "empty",
    [var only]          => $"one item: {only}",
    [var first, .., var last] => $"{first} ... {last}"
};
```

### Exhaustiveness

The compiler warns when a switch expression doesn't cover every possible input (for example a missing `null` arm, or an enum value you forgot). Treat that warning as an error: it's the compiler telling you about a bug before it happens.

## Common mistakes

- **Wrong arm order.** `int n => ...` before `int n when n > 0 => ...` makes the second arm unreachable. Put specific arms first.
- **No catch-all.** An unmatched value throws `SwitchExpressionException` at runtime. Add `_` (or cover every case).
- **Patterns as a replacement for polymorphism.** A switch over 12 subclasses that grows with every new type is a sign the behavior should be a virtual method instead.
- **Over-nested patterns.** If a single pattern needs three levels of braces, split it or give the condition a named method.
- **`and` vs `&&`.** Inside patterns you combine with `and`/`or`/`not`. `&&` and `||` are for ordinary boolean expressions.

<Quiz :questions="quiz" />

**Next:** [Iterators & yield →](/en/data/iterators-and-yield)
