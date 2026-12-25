# Control flow

<div class="tldr">
<b>In one sentence</b> Control flow decides <b>which lines run, how many times, and in what order</b>: <code>if</code> and <code>switch</code> choose a path, and loops repeat one.
</div>

Without control flow, a program would run every line once, top to bottom, and then stop. Every useful program needs to make decisions ("is the password correct?") and repeat work ("send this email to every customer"). C# gives you two kinds of tools for that: **branches** and **loops**.

## Real-life analogy

<div class="analogy">

Think of driving with a **GPS**. At each junction it asks a yes/no question ("is the road ahead closed?") and picks **one** way to go. That's a **branch** (`if`, `switch`). At a **roundabout** you keep going around until you reach your exit. That's a **loop** (`for`, `while`): you repeat the same thing until a condition tells you to stop.

</div>

## Watch it: `if` chooses one path

<script setup>
const ifCode = `int temp = 24;

if (temp > 30)
    Console.WriteLine("Hot");
else if (temp > 20)
    Console.WriteLine("Warm");
else
    Console.WriteLine("Cold");

Console.WriteLine("Done");`

const t = (v) => [{ frame: 'Main', vars: [{ name: 'temp', type: 'int', value: v }] }]
const ifSteps = [
  { line: 1, text: 'We store <b>24</b> in <code>temp</code>. Look at the heap: it is empty. Small values like <code>int</code> are stored right on the stack.', stack: t('24'), output: [] },
  { line: 3, badge: 'temp > 30 → false', text: 'The program asks the first question. Is 24 greater than 30? <b>No</b>, so the line under this <code>if</code> is <b>skipped</b>.', stack: t('24'), output: [] },
  { line: 5, badge: 'temp > 20 → true', text: 'Because the first question failed, C# tries the <code>else if</code>. Is 24 greater than 20? <b>Yes.</b>', stack: t('24'), output: [] },
  { line: 6, text: 'Its line runs and prints <b>Warm</b>.', stack: t('24'), output: ['Warm'] },
  { line: 10, text: 'Once one branch has run, <b>all the remaining branches are skipped</b>, including the final <code>else</code>. The program jumps to the first line after the whole <code>if</code> chain.', stack: t('24'), output: ['Warm', 'Done'] }
]

const loopStages = [
  { title: 'Start', text: '<code>int i = 1</code> runs <b>once</b>, before the loop begins. It creates the counter.', sample: 'for (int i = 1; ...; ...)' },
  { title: 'Check', text: 'Before every round, the condition <code>i &lt;= 3</code> is checked. If it is <b>true</b>, the body runs. If it is <b>false</b>, the loop ends and the program continues after it.', sample: 'for (...; i <= 3; ...)' },
  { title: 'Body', text: 'The code inside <code>{ }</code> runs. This is the work you want to repeat.', sample: '{\n    sum += i;\n}' },
  { title: 'Step', text: '<code>i++</code> adds 1 to the counter at the <b>end</b> of every round. Then the loop goes back to <b>step 2</b> and checks again.', sample: 'for (...; ...; i++)' }
]

const loopCode = `int sum = 0;

for (int i = 1; i <= 3; i++)
{
    sum += i;
}

Console.WriteLine(sum);`

const s = (sum, i) => [{ frame: 'Main', vars: i === undefined ? [{ name: 'sum', type: 'int', value: sum }] : [{ name: 'sum', type: 'int', value: sum }, { name: 'i', type: 'int', value: i }] }]
const loopSteps = [
  { line: 1, text: 'Start with <code>sum = 0</code>.', stack: s('0'), output: [] },
  { line: 3, badge: 'start', text: 'The loop creates its counter: <code>i = 1</code>.', stack: s('0', '1'), output: [] },
  { line: 3, badge: '1 <= 3 → true', text: 'Check: is 1 ≤ 3? Yes, so the body runs.', stack: s('0', '1'), output: [] },
  { line: 5, badge: 'round 1', text: '<code>sum += i</code> means <code>sum = sum + i</code>, so 0 + 1 = <b>1</b>.', stack: s('1', '1'), output: [] },
  { line: 3, badge: 'i++ → 2 · 2 <= 3 → true', text: 'Step: <code>i</code> becomes 2. Check again: 2 ≤ 3, so we go around once more.', stack: s('1', '2'), output: [] },
  { line: 5, badge: 'round 2', text: '1 + 2 = <b>3</b>.', stack: s('3', '2'), output: [] },
  { line: 3, badge: 'i++ → 3 · 3 <= 3 → true', text: '<code>i</code> becomes 3. Is 3 ≤ 3? Yes, so there is one more round.', stack: s('3', '3'), output: [] },
  { line: 5, badge: 'round 3', text: '3 + 3 = <b>6</b>.', stack: s('6', '3'), output: [] },
  { line: 3, badge: 'i++ → 4 · 4 <= 3 → false', text: '<code>i</code> becomes 4. Is 4 ≤ 3? <b>No</b>, so the loop ends. <code>i</code> only existed inside the loop, so it disappears.', stack: s('6'), output: [] },
  { line: 8, text: 'The program continues after the loop and prints <b>6</b>. The body ran exactly <b>3</b> times. The heap stayed empty for the whole loop: <code>sum</code> and <code>i</code> lived on the stack and nothing was allocated.', stack: s('6'), output: ['6'] }
]

const quiz = [
  { q: 'With <code>int x = 15;</code>, what does this print?<br><code>if (x > 10) Console.Write("A"); else if (x > 5) Console.Write("B"); else Console.Write("C");</code>', options: ['A', 'B', 'AB', 'C'], answer: 0, why: '15 > 10 is true, so "A" prints and every other branch is skipped, even though 15 > 5 is also true.' },
  { q: 'How many times does the body of <code>for (int i = 0; i &lt; 5; i++)</code> run?', options: ['4', '5', '6', 'Forever'], answer: 1, why: 'i takes the values 0, 1, 2, 3, 4. When i becomes 5, <code>5 &lt; 5</code> is false and the loop stops.' },
  { q: 'Which loop always runs its body <b>at least once</b>?', options: ['<code>for</code>', '<code>while</code>', '<code>do … while</code>', '<code>foreach</code>'], answer: 2, why: '<code>do … while</code> checks its condition at the <b>end</b> of each round, so the first round always happens.' },
  { q: 'What does <code>break</code> do inside a loop?', options: ['Skips to the next round', 'Leaves the loop immediately', 'Restarts the loop', 'Ends the program'], answer: 1, why: '<code>break</code> exits the loop. <code>continue</code> is the one that skips to the next round.' }
]
</script>

<Stepper title="if / else if / else" :code="ifCode" :steps="ifSteps" />

Only **one** branch of an `if … else if … else` chain ever runs: the **first** one whose condition is true. Order matters. If you checked `temp > 20` first, a temperature of 35 would print "Warm".

## The four parts of a `for` loop

<FlowAnim title="Anatomy of a for loop" :stages="loopStages" />

## Watch it: a loop, round by round

<Stepper title="Adding 1 + 2 + 3 with a for loop" :code="loopCode" :steps="loopSteps" />

## Deep dive

### Conditions are always `bool`

Whatever goes inside `if ( … )` or `while ( … )` must be a `bool`, either `true` or `false`. You build conditions with:

| Operator | Meaning | Example |
|---|---|---|
| `==` `!=` | equal / not equal | `name == "Ada"` |
| `<` `>` `<=` `>=` | comparisons | `age >= 18` |
| `&&` | AND: both must be true | `age >= 18 && hasTicket` |
| `\|\|` | OR: at least one is true | `isAdmin \|\| isOwner` |
| `!` | NOT: flips true/false | `!isEmpty` |

`&&` and `||` are **short-circuit** operators. They stop as soon as the answer is known:

```csharp
if (user != null && user.IsActive)  // if user is null, user.IsActive is never read
```

This is why the null check goes **first**.

### `switch`: many choices for one value

When you compare one value against many options, `switch` is easier to read than a long `else if` chain:

```csharp
switch (day)
{
    case "Sat":
    case "Sun":
        Console.WriteLine("Weekend");
        break;                 // leave the switch
    default:
        Console.WriteLine("Weekday");
        break;
}
```

Modern C# also has the **switch expression**, which *produces a value*:

```csharp
string kind = day switch
{
    "Sat" or "Sun" => "Weekend",
    _              => "Weekday"   // _ means "anything else"
};
```

### The four loops

```csharp
for (int i = 0; i < 3; i++) { }        // you know how many times
while (!done) { }                       // repeat while a condition holds; may run 0 times
do { } while (!done);                   // runs at least once, checks at the end
foreach (var name in names) { }         // visit every item of a collection
```

Use `foreach` whenever you just want "every item". It can't go out of bounds, so there are no off-by-one mistakes.

### `break` and `continue`

```csharp
foreach (var n in numbers)
{
    if (n < 0) continue;   // skip this one, go to the next round
    if (n > 100) break;    // stop the whole loop
    Console.WriteLine(n);
}
```

### The ternary operator

For a simple either/or **value**, use `condition ? valueIfTrue : valueIfFalse`:

```csharp
string label = count == 1 ? "item" : "items";
```

## Common mistakes

- **Off-by-one errors.** `for (int i = 0; i <= list.Count; i++)` runs one time too many and crashes on the last round. Use `<` with zero-based indexes, or use `foreach`.
- **Infinite loops.** `while (x < 10) { Console.WriteLine(x); }` never changes `x`, so it never stops. Make sure every loop moves toward its exit.
- **Leaving out braces.** Without `{ }`, only the **first** line belongs to the `if`. Indentation doesn't count in C#:
  ```csharp
  if (isAdmin)
      Grant();
      Log();      // runs ALWAYS, despite the indentation
  ```
- **Changing a list inside its own `foreach`.** Adding or removing items while looping over a `List<T>` throws `InvalidOperationException`. Loop over a copy, or collect the changes and apply them afterwards.
- **Wrong order of `else if` checks.** Put the most specific condition first.

<Quiz :questions="quiz" />

**Next:** [Methods & the call stack →](/en/foundations/methods-and-call-stack)
