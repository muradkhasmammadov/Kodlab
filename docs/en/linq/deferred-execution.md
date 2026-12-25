# Collections & LINQ

<div class="tldr">
<b>In one sentence</b> Writing a LINQ query does <b>not</b> run it. It only builds a <b>recipe</b>. The work happens later, <b>one item at a time</b>, when someone loops over the result (<code>foreach</code>, <code>ToList()</code>, <code>Count()</code>…).
</div>

## Real-life analogy

<div class="analogy">

A LINQ query is like a **factory conveyor belt** that is switched **off**. `Where` is a worker who throws away bad items, and `Select` is a worker who paints each item. Setting up the belt costs nothing. When you finally **pull** an item off the end (`foreach`), the belt moves just enough to deliver **one** item: it passes the filter, gets painted, and comes to you. Then the belt stops again until you ask for the next one.

</div>

## Watch the items flow, one at a time

Keep an eye on the **Console** panel. Notice the order of the lines.

<script setup>
const code = `var numbers = new[] { 1, 2, 3, 4 };

var query = numbers
    .Where(n => { Log($"Where {n}"); return n % 2 == 0; })
    .Select(n => { Log($"Select {n}"); return n * 10; });

Log("Query created");

foreach (var x in query)
    Log($"  → got {x}");`

// Memory: the query is only two small iterator objects; no list of results is ever built.
const arr = { id: '#1', type: 'int[]', value: '{ 1, 2, 3, 4 }' }
const W = (idx, cur) => ({ id: '#2', type: 'Where iterator', fields: [{ name: 'source', ref: '#1' }, { name: 'filter', value: 'n % 2 == 0' }, { name: 'index', value: idx }, { name: 'current', value: cur }] })
const S = (cur) => ({ id: '#3', type: 'Select iterator', fields: [{ name: 'source', ref: '#2' }, { name: 'map', value: 'n * 10' }, { name: 'current', value: cur }] })
const mem = (x, w, s) => ({ stack: [{ frame: 'Main', vars: [{ name: 'numbers', type: 'int[]', ref: '#1' }, { name: 'query', ref: '#3' }, ...(x ? [{ name: 'x', type: 'int', value: x }] : [])] }], heap: [arr, W(...w), S(s)] })
const mem0 = { stack: [{ frame: 'Main', vars: [{ name: 'numbers', type: 'int[]', ref: '#1' }] }], heap: [arr] }

const steps = [
  { ...mem0, line: 1, text: 'An array of 4 numbers.', output: [] },
  { ...mem('', ['-', '-'], '-'), line: 3, text: 'We build the query… and <b>nothing is printed</b>! <code>Where</code> and <code>Select</code> only <b>wrap</b> the source in objects that remember what to do. This is <b>deferred execution</b>. Look at the heap: only two small iterator objects were created. There is <b>no</b> list of results.', output: [] },
  { ...mem('', ['-', '-'], '-'), line: 7, text: 'Proof: "Query created" is the very <b>first</b> line in the console. No lambda has run yet.', output: ['Query created'] },
  { ...mem('?', ['0', '1 ✗'], '-'), line: 9, text: '<code>foreach</code> asks the query: <i>"give me your first item"</i>. <code>Select</code> asks <code>Where</code>, which asks the array → <b>1</b>. Is 1 even? No, so it\'s dropped. <code>Select</code> never even sees it.', output: ['Query created', 'Where 1'] },
  { ...mem('?', ['1', '2 ✓'], '-'), line: 9, text: '<code>Where</code> pulls the next item → <b>2</b>. It\'s even, so it is passed up to <code>Select</code>…', output: ['Query created', 'Where 1', 'Where 2'] },
  { ...mem('?', ['1', '2'], '20'), line: 9, text: '…<code>Select</code> turns 2 into <b>20</b> and hands it to the loop.', output: ['Query created', 'Where 1', 'Where 2', 'Select 2'] },
  { ...mem('20', ['1', '2'], '20'), line: 10, text: 'The loop body runs <b>before</b> 3 or 4 are even looked at! Each item travels through the <b>whole pipeline</b> before the next one starts.', output: ['Query created', 'Where 1', 'Where 2', 'Select 2', '  → got 20'] },
  { ...mem('20', ['3', '4 ✓'], '40'), line: 9, text: 'Next pull: 3 is odd, so it is dropped. Then 4 is even, so it goes to Select.', output: ['Query created', 'Where 1', 'Where 2', 'Select 2', '  → got 20', 'Where 3', 'Where 4', 'Select 4'] },
  { ...mem('40', ['3', '4'], '40'), line: 10, text: 'The loop gets <b>40</b>. The source is now empty, so the loop ends. Notice the zig-zag order: it is <b>not</b> "all Where, then all Select". No list of results was ever allocated: each iterator held just one <code>current</code> value at a time.', output: ['Query created', 'Where 1', 'Where 2', 'Select 2', '  → got 20', 'Where 3', 'Where 4', 'Select 4', '  → got 40'] }
]

const listTitle = 'A full List<T> allocates a new array'
const listCode = `var list = new List<int>();
list.Add(10);
list.Add(20);
list.Add(30);
list.Add(40);
list.Add(50);   // 5th item
Console.WriteLine($"{list.Count} / {list.Capacity}");`
const L = (items, size) => ({ id: '#1', type: 'List<int>', fields: [{ name: '_items', ref: items }, { name: '_size', value: size }] })
const LS = [{ frame: 'Main', vars: [{ name: 'list', ref: '#1' }] }]
const a4 = (v, g) => ({ id: '#2', type: 'int[4]', value: v, garbage: g })
const a8 = (v) => ({ id: '#3', type: 'int[8]', value: v })
const listSteps = [
  { line: 1, text: '<code>new List&lt;int&gt;()</code> creates a <b>List object</b> on the heap. The items are not stored in it directly: the List holds an <b>array</b> called <code>_items</code>. For now that array is empty, so Capacity is 0.', stack: LS, heap: [L('#0', '0'), { id: '#0', type: 'int[0]', value: '{ } (empty)' }], output: [] },
  { line: 2, badge: 'new allocation', text: 'First <code>Add</code>: there is no room, so the List allocates a <b>new array with 4 slots</b> and writes 10 into it. <code>_size</code> becomes 1.', stack: LS, heap: [L('#2', '1'), a4('{ 10, _, _, _ }')], output: [] },
  { line: 4, text: '20 and 30 go into free slots. No new allocation: the next slot of the same array is simply filled in.', stack: LS, heap: [L('#2', '3'), a4('{ 10, 20, 30, _ }')], output: [] },
  { line: 5, text: '40 takes the last free slot. The array is now <b>full</b>: Count 4, Capacity 4.', stack: LS, heap: [L('#2', '4'), a4('{ 10, 20, 30, 40 }')], output: [] },
  { line: 6, badge: 'new allocation', text: 'Fifth <code>Add</code>: no room left. The List allocates a new array <b>twice as big</b> (8 slots) and <b>copies</b> the 4 old items into it. Nothing references the old array any more, so it becomes garbage.', stack: LS, heap: [L('#3', '4'), a4('{ 10, 20, 30, 40 }', true), a8('{ 10, 20, 30, 40, _, _, _, _ }')], output: [] },
  { line: 6, text: '50 goes into slot 5 of the new array. The 3 remaining slots are spare room for future <code>Add</code> calls.', stack: LS, heap: [L('#3', '5'), a4('{ 10, 20, 30, 40 }', true), a8('{ 10, 20, 30, 40, 50, _, _, _ }')], output: [] },
  { line: 7, text: '<b>5 / 8</b> is printed. If you know how many items there will be, write <code>new List&lt;int&gt;(100)</code>: the array is allocated once and nothing is copied.', stack: LS, heap: [L('#3', '5'), a8('{ 10, 20, 30, 40, 50, _, _, _ }')], output: ['5 / 8'] }
]

const quiz = [
  { q: 'When does <code>numbers.Where(n =&gt; n &gt; 5)</code> actually check the numbers?', options: ['Immediately', 'When the result is enumerated (foreach, ToList, Count…)', 'Never', 'On a background thread'], answer: 1, why: 'Deferred execution: the query is a recipe until something pulls items from it.' },
  { q: 'You enumerate the same query twice. How many times does the filtering run?', options: ['Once, because it is cached', 'Twice', 'Zero', 'It throws'], answer: 1, why: 'Each enumeration runs the recipe again. Call <code>.ToList()</code> once if you need the results several times.' },
  { q: 'Which of these runs the query <b>immediately</b>?', options: ['<code>.Where()</code>', '<code>.Select()</code>', '<code>.OrderBy()</code>', '<code>.ToList()</code>'], answer: 3, why: '<code>ToList</code>, <code>ToArray</code>, <code>Count</code>, <code>First</code>, <code>Sum</code>… are "terminal" operators: they pull every item they need right away.' }
]
</script>

<Stepper :code="code" :steps="steps" />

## How a `List<T>` grows in memory

<Stepper :title="listTitle" :code="listCode" :steps="listSteps" />

## Deep dive

### How is this possible? `IEnumerable` + `yield return`

`Where` is (simplified) just this:

```csharp
public static IEnumerable<T> Where<T>(this IEnumerable<T> source, Func<T, bool> predicate)
{
    foreach (var item in source)
        if (predicate(item))
            yield return item;   // hand ONE item out, then pause right here
}
```

`yield return` turns the method into a **state machine**. Calling `Where(...)` runs **none** of its body. It just returns an object. Each time the consumer calls `MoveNext()`, the method resumes where it paused, runs until the next `yield return`, and pauses again.

### `foreach` is really this

```csharp
using var e = query.GetEnumerator();
while (e.MoveNext())          // ← "pull the next item"
{
    var x = e.Current;
    Console.WriteLine(x);
}
```

### Immediate vs deferred operators

| Deferred (lazy) | Immediate (eager) |
|---|---|
| `Where`, `Select`, `SelectMany`, `Take`, `Skip`, `Concat`, `Distinct` | `ToList`, `ToArray`, `ToDictionary`, `Count`, `Sum`, `Max`, `First`, `Any`, `Single` |

`OrderBy` and `GroupBy` are deferred **too**, but when they start they must read the **entire** source, because you can't know the smallest item until you've seen them all.

### Why is this good?

- **Efficiency:** `bigList.Where(...).First()` stops at the first match and never looks at the rest.
- **Infinite sequences** become possible.
- **Composability:** you can build a query in steps (`if (x) q = q.Where(...)`) at no cost.
- **Databases:** with EF Core (`IQueryable`), the whole recipe is translated into **one SQL query**.

## Common mistakes

- **Multiple enumeration:** calling `query.Count()` and then `foreach (var x in query)` runs everything twice. With a database query, that's two round-trips.
- **The source changes after the query is created.** The query sees the *new* data, because it reads the source only when it runs.
- **Exceptions appear later than expected.** A bug inside `Select` only throws when you enumerate, not on the line where you wrote it.

<Quiz :questions="quiz" />

**Next:** [Generics →](/en/data/generics)
