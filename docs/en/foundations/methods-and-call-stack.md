# Methods & the call stack

<div class="tldr">
<b>In one sentence</b> A method is a <b>named, reusable block of code</b>. Every time you call one, .NET pushes a fresh <b>frame</b> onto the call stack for its parameters and local variables, and pops it off when the method returns.
</div>

Methods let you give a piece of logic a name, write it once and use it everywhere. Knowing **what happens in memory when you call one** explains a lot of things that otherwise feel like magic: why local variables "forget" their values, why a changed parameter doesn't change the caller's variable, and where a `StackOverflowException` comes from.

## Real-life analogy

<div class="analogy">

Picture a stack of **sticky notes** on your desk. You're working on a task (Main) when you need to work something out first, so you put a **new note on top** and work on that. If that sub-task needs its own sub-task, another note goes on top. You only ever work on the **top note**. When it's done, you write the answer down, **throw that note away** and carry on with the one underneath, right where you left off.

Each note is a **stack frame**. Throwing it away is why a method's local variables disappear when it returns.

</div>

## Watch it: frames pushed and popped

<script setup>
const callCode = `static int Square(int x)
{
    int result = x * x;
    return result;
}

static int SumOfSquares(int a, int b)
{
    int total = Square(a) + Square(b);
    return total;
}

static void Main()
{
    int answer = SumOfSquares(2, 3);
    Console.WriteLine(answer);
}`

const M = (answer) => ({ frame: 'Main', vars: [{ name: 'answer', type: 'int', value: answer }] })
const S = (total, first) => ({ frame: 'SumOfSquares', vars: [{ name: 'a', type: 'int', value: '2' }, { name: 'b', type: 'int', value: '3' }, ...(first !== undefined ? [{ name: 'Square(a)', value: first }] : []), { name: 'total', type: 'int', value: total }] })
const Q = (x, r) => ({ frame: 'Square', vars: [{ name: 'x', type: 'int', value: x }, { name: 'result', type: 'int', value: r }] })

const callSteps = [
  { line: 15, badge: 'depth 1', text: 'The program starts in <code>Main</code>. Its frame holds <code>answer</code>, which has no value yet.', stack: [M('?')], output: [] },
  { line: 7, badge: 'push', text: 'Calling <code>SumOfSquares(2, 3)</code> <b>pushes a new frame</b>. The arguments 2 and 3 are <b>copied</b> into the parameters <code>a</code> and <code>b</code>. <code>Main</code> is paused and waits underneath.', stack: [M('?'), S('?')], output: [] },
  { line: 9, badge: 'push', text: 'To work out <code>total</code>, the method first needs <code>Square(a)</code>. Another frame goes on top, with <code>x = 2</code>.', stack: [M('?'), S('?'), Q('2', '?')], output: [] },
  { line: 3, badge: 'depth 3', text: '<code>Square</code> computes 2 × 2 = <b>4</b>. Only the <b>top</b> frame is running. The two below it are frozen mid-line. The heap is empty: these frames hold nothing but <code>int</code>s.', stack: [M('?'), S('?'), Q('2', '4')], output: [] },
  { line: 4, badge: 'pop', text: '<code>return result;</code> hands <b>4</b> back to the caller, and the whole <code>Square</code> frame is <b>thrown away</b>. <code>x</code> and <code>result</code> no longer exist.', stack: [M('?'), S('?', '4')], output: [] },
  { line: 9, badge: 'push', text: 'Back in <code>SumOfSquares</code>, it is now time for <code>Square(b)</code>. A <b>brand-new</b> <code>Square</code> frame is pushed, with <code>x = 3</code>. Nothing is left over from the previous call.', stack: [M('?'), S('?', '4'), Q('3', '?')], output: [] },
  { line: 4, badge: 'pop', text: '3 × 3 = <b>9</b> is returned and the frame pops off.', stack: [M('?'), S('?', '4')], output: [] },
  { line: 10, text: '4 + 9 = <b>13</b> is stored in <code>total</code>.', stack: [M('?'), S('13')], output: [] },
  { line: 15, badge: 'pop', text: '<code>SumOfSquares</code> returns 13 and its frame pops. <code>Main</code> wakes up exactly where it paused and stores the value in <code>answer</code>.', stack: [M('13')], output: [] },
  { line: 16, text: 'Prints <b>13</b>. When <code>Main</code> ends, its frame pops too and the program is finished.', stack: [M('13')], output: ['13'] }
]

const refCode = `static void AddTen(int n)
{
    n += 10;
}

static void AddTenRef(ref int n)
{
    n += 10;
}

static void Main()
{
    int score = 5;
    AddTen(score);
    AddTenRef(ref score);
    Console.WriteLine(score);
}`

const sc = (v) => ({ frame: 'Main', vars: [{ name: 'score', type: 'int', value: v }] })
const refSteps = [
  { line: 13, text: '<code>score</code> is 5.', stack: [sc('5')], output: [] },
  { line: 1, badge: 'copy', text: '<code>AddTen(score)</code> <b>copies</b> the value 5 into a new variable <code>n</code> inside the new frame. The two variables have nothing to do with each other after this.', stack: [sc('5'), { frame: 'AddTen', vars: [{ name: 'n', type: 'int', value: '5' }] }], output: [] },
  { line: 3, text: '<code>n</code> becomes 15, but only the <b>copy</b> changed. <code>score</code> is still 5.', stack: [sc('5'), { frame: 'AddTen', vars: [{ name: 'n', type: 'int', value: '15' }] }], output: [] },
  { line: 14, badge: 'pop', text: 'The frame pops and the 15 is lost with it. <code>score</code> is still <b>5</b>.', stack: [sc('5')], output: [] },
  { line: 6, badge: 'alias', text: 'With <code>ref</code>, no copy is made. <code>n</code> is just <b>another name for <code>score</code></b>, which lives in Main\'s frame. Nothing goes to the heap: <code>ref</code> creates no object, it just points at an existing variable on the stack.', stack: [sc('5'), { frame: 'AddTenRef', vars: [{ name: 'n', type: 'ref int', value: '→ score' }] }], output: [] },
  { line: 8, text: 'Adding 10 to <code>n</code> really changes <code>score</code>, so it becomes <b>15</b>.', stack: [sc('15'), { frame: 'AddTenRef', vars: [{ name: 'n', type: 'ref int', value: '→ score' }] }], output: [] },
  { line: 16, badge: 'pop', text: 'The frame pops, but the change stays because it was made to <code>score</code> itself. The program prints <b>15</b>.', stack: [sc('15')], output: ['15'] }
]

const quiz = [
  { q: 'When does a method\'s local variable stop existing?', options: ['When the program ends', 'When the method returns and its frame is popped', 'When the garbage collector runs', 'Never'], answer: 1, why: 'Locals live in the method\'s stack frame. Returning pops the frame, and the variables go with it. No garbage collector is involved.' },
  { q: '<code>static void Reset(int x) { x = 0; }</code> is called as <code>Reset(count)</code> with <code>count = 7</code>. What is <code>count</code> afterwards?', options: ['0', '7', 'It doesn\'t compile', 'null'], answer: 1, why: 'Arguments are passed <b>by value</b> by default. <code>x</code> is a copy, so changing it doesn\'t touch <code>count</code>. You would need <code>ref</code>.' },
  { q: 'What usually causes a <code>StackOverflowException</code>?', options: ['Too many objects on the heap', 'Recursion that never reaches its base case', 'A very large array', 'Dividing by zero'], answer: 1, why: 'Every call pushes a frame. Endless recursion keeps pushing until the stack (about 1 MB per thread) is full, and the process crashes.' },
  { q: 'What is special about an <code>out</code> parameter?', options: ['The caller must initialise it', 'The method <b>must</b> assign it before returning', 'It is read-only', 'It can only be a string'], answer: 1, why: '<code>out</code> is a way to return extra values, so the compiler forces the method to give it a value. <code>in</code> is the read-only one.' }
]
</script>

<Stepper title="Three methods, one stack" :code="callCode" :steps="callSteps" />

Notice that `Square` was called **twice**, and each call got its **own, fresh frame**. A method keeps no memory between calls unless you store something outside it, such as in a field.

## Anatomy of a method

```csharp
//  access   static?  return type  name         parameters
    public   static   int          Add          (int a, int b)
    {
        return a + b;     // the value handed back to the caller
    }
```

- **Return type.** What comes back: `int`, `string`, any type, or `void` for "nothing".
- **Parameters.** The inputs, each with a type and a name.
- **`return`.** Ends the method immediately and hands a value back.

For a one-line method you can use an **expression body**:

```csharp
static int Add(int a, int b) => a + b;
```

## Deep dive

### Pass by value (the default)

By default C# **copies** each argument into its parameter. Watch what that means, and how `ref` changes it:

<Stepper title="Copy vs ref" :code="refCode" :steps="refSteps" />

::: tip Reference types are still copied
When you pass an object, such as a `List<int>`, the **reference** is copied, not the object. Both variables point to the **same object on the heap**, so changes to the object are visible to the caller. Assigning a new object to the parameter is not. See [Stack, heap & references](/en/memory/value-vs-reference).
:::

### `ref`, `out` and `in`

| Modifier | Caller must initialise? | Method may change it? | Typical use |
|---|---|---|---|
| *(none)* | yes | only its own copy | most parameters |
| `ref` | yes | yes, and the caller sees it | change the caller's variable |
| `out` | no | **must** assign it | return extra values |
| `in` | yes | no (read-only) | pass large structs without copying |

The best-known `out` example is the `TryParse` pattern:

```csharp
if (int.TryParse("42", out int number))
    Console.WriteLine(number + 1);   // 43
```

### Optional and named arguments

```csharp
static void Greet(string name, string greeting = "Hello")
    => Console.WriteLine($"{greeting}, {name}!");

Greet("Ada");                       // Hello, Ada!
Greet("Ada", "Hi");                 // Hi, Ada!
Greet(greeting: "Hey", name: "Ada"); // named arguments, in any order
```

### Overloading

Several methods can share a name as long as their **parameter lists** differ. The compiler picks the one that fits:

```csharp
static int    Area(int side)              => side * side;
static int    Area(int width, int height) => width * height;
static double Area(double radius)         => Math.PI * radius * radius;
```

The return type alone isn't enough to tell overloads apart.

### Recursion

A method may call **itself**. Each call gets its own frame, just like the `Square` calls above:

```csharp
static int Factorial(int n)
{
    if (n <= 1) return 1;          // base case: stops the recursion
    return n * Factorial(n - 1);   // Factorial(4) → 4 * Factorial(3) → ...
}
```

`Factorial(4)` builds a stack four frames deep, then the frames pop one by one as the answers multiply back up: 1 → 2 → 6 → 24. Without the base case the frames never stop piling up, and the stack (about **1 MB** per thread) runs out. The result is a `StackOverflowException`, which **cannot be caught**: the process simply dies.

### Local functions

You can declare a helper method **inside** another method when nothing else needs it:

```csharp
static int SumOfSquares(int a, int b)
{
    return Sq(a) + Sq(b);

    static int Sq(int x) => x * x;   // only visible inside SumOfSquares
}
```

## Common mistakes

- **Expecting a parameter change to reach the caller.** Without `ref` or `out` you're changing a copy. Better still, **return** the new value instead.
- **Code paths that don't return.** If a non-`void` method can reach its closing `}` without a `return`, you get compile error CS0161. Every branch needs one.
- **Recursion without a base case**, or a base case that is never reached (for example, counting **up** towards a stop condition that only checks for values going down).
- **Methods that do too much.** If you need "and" to describe a method, split it. Small methods are easier to name, test and reuse.
- **Too many `ref` and `out` parameters.** Returning a tuple, `(int min, int max)`, or a small record usually reads better.

<Quiz :questions="quiz" />

**Next:** [Strings & text →](/en/foundations/strings)
