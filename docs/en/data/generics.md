# Generics

<div class="tldr">
<b>In one sentence</b> Generics let you write a class or method <b>once</b> with a placeholder type <code>T</code>, and the compiler produces a <b>type-safe</b> version for every type you use it with: <code>List&lt;int&gt;</code>, <code>List&lt;string&gt;</code>, <code>List&lt;Order&gt;</code>.
</div>

Before generics, a reusable list stored everything as `object`. You could put a string into a list of numbers by accident, and every read needed a cast that might crash. Generics give you reuse **and** safety, and for value types they avoid boxing too.

## Real-life analogy

<div class="analogy">

A generic type is a **labelled storage box design**: "Box of ___". When you actually build one you fill in the blank: a "Box of Screws", a "Box of Photos". Each box only accepts what's on its label, so nobody can throw a sandwich into the box of screws, and you never have to check what you're pulling out.

</div>

## Watch it: one method, many types

<script setup>
const code = `static T Largest<T>(T a, T b) where T : IComparable<T>
    => a.CompareTo(b) >= 0 ? a : b;

int n = Largest(3, 8);
string s = Largest("pear", "apple");
Console.WriteLine($"{n} {s}");
// Largest(3, "apple");   // compile error`

const strs = [{ id: '#1', type: 'string', value: '"pear"' }, { id: '#2', type: 'string', value: '"apple"' }]
const steps = [
  { line: 1, text: '<code>T</code> is a <b>type parameter</b>, a placeholder. The <code>where</code> clause promises that whatever <code>T</code> is, it can be compared, so <code>CompareTo</code> is allowed.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 4, badge: 'T = int', text: 'The compiler <b>infers</b> <code>T = int</code> from the arguments. For value types the JIT generates specialised machine code just for <code>int</code>, so there is no boxing. The heap stays empty: the <code>int</code> values sit right on the stack.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Largest<int>', vars: [{ name: 'a', type: 'int', value: '3' }, { name: 'b', type: 'int', value: '8' }] }], heap: [], output: [] },
  { line: 2, text: '3 compared to 8 is negative, so it returns <code>b</code>: <b>8</b>, typed as an <code>int</code>. No cast is needed.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }] }], heap: [], output: [] },
  { line: 5, badge: 'T = string', text: 'Same method, now <code>T = string</code>. "pear" comes after "apple" alphabetically, so it wins. <code>string</code> is a reference type: the text lives in heap objects and the stack holds only references to them.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }] }, { frame: 'Largest<string>', vars: [{ name: 'a', type: 'string', ref: '#1' }, { name: 'b', type: 'string', ref: '#2' }] }], heap: strs, output: [] },
  { line: 6, text: 'One method served two unrelated types, each fully type-checked.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }, { name: 's', type: 'string', ref: '#1' }] }], heap: strs, output: ['8 pear'] },
  { line: 7, badge: 'caught at compile time', text: 'Mixing types can\'t produce a single <code>T</code>, so the compiler refuses. The mistake never reaches runtime.', stack: [{ frame: 'Main', vars: [{ name: 'n', type: 'int', value: '8' }, { name: 's', type: 'string', ref: '#1' }] }], heap: strs, output: ['8 pear'] }
]

const quiz = [
  { q: 'What does <code>where T : class</code> mean?', options: ['T must be a class named T', 'T must be a reference type', 'T must have a constructor', 'T must be sealed'], answer: 1, why: 'The <code>class</code> constraint restricts T to reference types. <code>struct</code> restricts it to non-nullable value types.' },
  { q: 'Why is <code>List&lt;int&gt;</code> faster than the old <code>ArrayList</code> for numbers?', options: ['It uses less code', 'It stores ints directly, without boxing each one into an object', 'It is sorted', 'It uses the GPU'], answer: 1, why: 'ArrayList stored <code>object</code>, so every int was boxed onto the heap. List&lt;int&gt; keeps a plain int array.' },
  { q: 'Which constraint lets you write <code>new T()</code>?', options: ['<code>where T : class</code>', '<code>where T : new()</code>', '<code>where T : struct</code>', 'None is needed'], answer: 1, why: '<code>new()</code> requires a public parameterless constructor, so the compiler knows <code>new T()</code> is valid.' },
  { q: 'Can you pass a <code>List&lt;Dog&gt;</code> where an <code>IEnumerable&lt;Animal&gt;</code> is expected?', options: ['Yes, because IEnumerable&lt;out T&gt; is covariant', 'No, never', 'Only with a cast', 'Only if Dog is a struct'], answer: 0, why: 'IEnumerable only gives items out, so a sequence of Dogs is safely a sequence of Animals. <code>List&lt;Animal&gt;</code> would not accept it, because you could then add a Cat.' }
]
</script>

<Stepper title="One method, many types" :code="code" :steps="steps" />

## Deep dive

### Generic classes

```csharp
public class Box<T>
{
    private readonly List<T> _items = new();
    public void Put(T item) => _items.Add(item);
    public T Take(int i) => _items[i];
}

var screws = new Box<int>();
screws.Put(5);
// screws.Put("five");   // compile error
int first = screws.Take(0);   // no cast
```

You can have several type parameters: `Dictionary<TKey, TValue>`, `Func<T, TResult>`.

### The generic collections you'll use constantly

| Type | Use it for |
|---|---|
| `List<T>` | an ordered, growable list |
| `Dictionary<TKey, TValue>` | fast lookup by key |
| `HashSet<T>` | unique items, fast "contains" |
| `Queue<T>` / `Stack<T>` | first-in-first-out / last-in-first-out |
| `IEnumerable<T>` | "something I can loop over" |
| `IReadOnlyList<T>` | a list callers can read but not change |

### Constraints

Without constraints, all you can do with a `T` is what works for **every** type (pass it around, call `ToString`). Constraints unlock more:

```csharp
where T : class            // reference type
where T : struct           // non-nullable value type
where T : notnull          // any non-nullable type
where T : new()            // has a public parameterless constructor
where T : Animal           // is Animal or derives from it
where T : IComparable<T>   // implements an interface
where T : INumber<T>       // generic math (.NET 7+)
```

Generic math lets one method work for every number type:

```csharp
static T Sum<T>(IEnumerable<T> xs) where T : INumber<T>
{
    T total = T.Zero;
    foreach (var x in xs) total += x;
    return total;
}
```

### How .NET runs generics

Generic types stay generic all the way into the compiled IL. At runtime the JIT creates **one shared copy** of the machine code for all reference types (they're all just pointers) and **a separate, specialised copy for each value type** (`List<int>`, `List<double>`). That's why generics with structs are as fast as hand-written code.

### Variance: `in` and `out`

```csharp
IEnumerable<Dog> dogs = new List<Dog>();
IEnumerable<Animal> animals = dogs;          // OK: covariant (out T)

Action<Animal> feedAny = a => {};
Action<Dog> feedDog = feedAny;               // OK: contravariant (in T)
```

`out T` means the type only **produces** T, so a more specific T is safe. `in T` means it only **consumes** T, so a more general T is safe. Variance only works on interfaces and delegates, never on classes like `List<T>`.

### `default(T)`

When you need "nothing" of an unknown type, use `default`: `null` for reference types, `0`/`false` for value types.

## Common mistakes

- **Using `object` or `ArrayList` instead of generics.** You lose type safety and box every value.
- **Over-generic code.** `Processor<TInput, TOutput, TContext, TOptions>` that's only ever used with one set of types is harder to read for no gain.
- **Expecting `List<Dog>` to be a `List<Animal>`.** Lists aren't variant. Use `IEnumerable<Animal>` or `IReadOnlyList<Animal>`.
- **Forgetting a constraint**, then trying to call a method on `T`, or compare it with `<`. Add the right interface constraint.
- **Static fields in generic classes.** Each closed type (`Cache<int>`, `Cache<string>`) gets **its own** copy of the static field.

<Quiz :questions="quiz" />

**Next:** [Delegates, events & lambdas →](/en/data/delegates-events-lambdas)
