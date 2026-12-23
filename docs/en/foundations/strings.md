# Strings & text

<div class="tldr">
<b>In one sentence</b> A <code>string</code> is an <b>immutable</b> sequence of characters: every "change" builds a <b>brand-new string</b>, so for many changes in a loop you use a <code>StringBuilder</code>.
</div>

Almost every program works with text: names, messages, file paths, JSON. C# strings are easy to use, but one detail, **immutability**, explains both their safety and the most common performance trap.

## Real-life analogy

<div class="analogy">

A string is like a **printed label**. You can read it, copy it, or cut pieces out of it, but you can't erase a letter on it. To "fix" a typo you print a **new label** and throw the old one away.

A `StringBuilder` is a **whiteboard**: you keep writing, erasing and adding on the same board, and only print the final label once you're done.

</div>

## Watch it: "changing" a string

<script setup>
const code = `string s = "Hi";
string t = s;
s += "!";
Console.WriteLine(t);
Console.WriteLine(s);`

const steps = [
  { line: 1, text: 'The text <b>"Hi"</b> is an object on the <b>heap</b>. <code>s</code> holds a reference to it. (<code>string</code> is a reference type.)', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }], output: [] },
  { line: 2, text: '<code>t = s</code> copies the <b>reference</b>. Both variables point to the same string.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#1' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }], output: [] },
  { line: 3, badge: 'new object', text: '<code>s += "!"</code> does <b>not</b> touch "Hi". Strings can never change, so C# builds a <b>new</b> string "Hi!" and points <code>s</code> at it.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: [] },
  { line: 4, text: '<code>t</code> still points to the original, so it prints <b>Hi</b>. Strings behave like values even though they are reference types, because nobody can change them under your feet.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: ['Hi'] },
  { line: 5, text: '<code>s</code> prints <b>Hi!</b>.', stack: [{ frame: 'Main', vars: [{ name: 's', type: 'string', ref: '#2' }, { name: 't', type: 'string', ref: '#1' }] }], heap: [{ id: '#1', type: 'string', value: '"Hi"' }, { id: '#2', type: 'string', value: '"Hi!"' }], output: ['Hi', 'Hi!'] }
]

const sbStages = [
  { title: 'Loop with +=', text: 'Each <code>+=</code> copies <b>everything so far</b> into a new, slightly longer string. With 10,000 rounds that is about 50 million characters copied, and 10,000 objects of garbage.', sample: 'string s = "";\nfor (int i = 0; i < 10_000; i++)\n    s += i;   // new string every round' },
  { title: 'StringBuilder', text: 'A <code>StringBuilder</code> keeps a growable <b>buffer</b>. <code>Append</code> writes into free space, and only grows the buffer (doubling) when it is full.', sample: 'var sb = new StringBuilder();\nfor (int i = 0; i < 10_000; i++)\n    sb.Append(i);' },
  { title: 'ToString once', text: 'At the end you call <code>ToString()</code> <b>once</b> to get the final, immutable string.', sample: 'string result = sb.ToString();' },
  { title: 'Or: Join', text: 'If you already have a collection, <code>string.Join</code> does the same job in one call.', sample: 'string csv = string.Join(", ", names);' }
]

const quiz = [
  { q: 'After <code>string a = "x"; string b = a; a += "y";</code> what is <code>b</code>?', options: ['"x"', '"xy"', 'null', 'It doesn\'t compile'], answer: 0, why: '<code>a += "y"</code> creates a new string and re-points <code>a</code>. <code>b</code> still refers to the untouched "x".' },
  { q: 'What does <code>name.ToUpper();</code> on its own line do to <code>name</code>?', options: ['Makes it upper case', 'Nothing: it returns a new string that is thrown away', 'Throws an exception', 'Makes it upper case only if it is not null'], answer: 1, why: 'String methods never change the original. You must keep the result: <code>name = name.ToUpper();</code>' },
  { q: 'Which is best for building a long string in a loop?', options: ['<code>+=</code>', '<code>string.Concat</code> every round', '<code>StringBuilder</code>', '<code>string.Format</code>'], answer: 2, why: 'StringBuilder appends into a buffer instead of copying the whole string every round.' },
  { q: 'What is the safest way to compare two strings ignoring case?', options: ['<code>a.ToLower() == b.ToLower()</code>', '<code>string.Equals(a, b, StringComparison.OrdinalIgnoreCase)</code>', '<code>a.CompareTo(b)</code>', '<code>a.Length == b.Length</code>'], answer: 1, why: 'It allocates nothing, handles null, and avoids culture surprises (such as the Turkish dotless i).' }
]
</script>

<Stepper title="Strings never change" :code="code" :steps="steps" />

## Why `+=` in a loop is slow

<FlowAnim title="Building a long string" :stages="sbStages" />

## Deep dive

### Writing strings

```csharp
string name = "Ada";
string a = "Hello, " + name + "!";          // concatenation
string b = $"Hello, {name}!";                // interpolation (preferred)
string c = $"Total: {price:C2}, {pct:P0}";   // format specifiers: currency, percent
string path = @"C:\temp\new";                // verbatim: backslashes are literal
string json = """
    { "name": "Ada" }
    """;                                     // raw string literal (C# 11)
```

`\n` is a new line and `\t` a tab. Inside a normal string a backslash starts an **escape**, so `"C:\new"` contains a line break. Use `@"..."` or `\\` for paths.

### The methods you'll use every day

| Method | Example | Result |
|---|---|---|
| `Length` | `"hello".Length` | `5` |
| `ToUpper` / `ToLower` | `"Hi".ToUpper()` | `"HI"` |
| `Trim` | `"  hi  ".Trim()` | `"hi"` |
| `Contains` / `StartsWith` | `"report.pdf".EndsWith(".pdf")` | `true` |
| `IndexOf` | `"banana".IndexOf('n')` | `2` |
| `Substring` | `"banana".Substring(1, 3)` | `"ana"` |
| `Replace` | `"a-b-c".Replace("-", "+")` | `"a+b+c"` |
| `Split` / `Join` | `"a,b".Split(',')` | `["a", "b"]` |
| `IsNullOrWhiteSpace` | `string.IsNullOrWhiteSpace(" ")` | `true` |

Every one of them **returns a new string**. None changes the original.

### Characters and indexes

A string is a sequence of `char`s, indexed from `0`:

```csharp
string w = "code";
char first = w[0];        // 'c'
char last  = w[^1];       // 'e'  (^1 = one from the end)
string mid = w[1..3];     // "od" (range: from 1, up to but not including 3)
foreach (char ch in w) { }
```

### Comparing strings

`==` compares the **text**, not the reference, so `"abc" == "ab" + "c"` is `true`. For case-insensitive comparison use `StringComparison.OrdinalIgnoreCase` rather than lower-casing both sides. For text shown to users and sorted alphabetically, use a culture-aware comparison (`CurrentCulture`).

### Interning

Identical string **literals** in your code share one object (the *intern pool*), which is safe precisely because strings are immutable. Strings built at runtime are not interned automatically.

## Common mistakes

- **Ignoring the return value.** `s.Trim();` does nothing useful. Write `s = s.Trim();`.
- **`+=` inside big loops.** Use `StringBuilder` or `string.Join`.
- **Lower-casing to compare.** `a.ToLower() == b.ToLower()` allocates two strings and breaks in some cultures. Use `string.Equals(a, b, StringComparison.OrdinalIgnoreCase)`.
- **Forgetting null.** `s.Length` on a null string throws. Check with `string.IsNullOrEmpty(s)` or use `s?.Length ?? 0`.
- **Building SQL or file paths with `+`.** Use parameters for SQL and `Path.Combine` for paths.

<Quiz :questions="quiz" />

**Next:** [Module quiz: Foundations →](/en/quiz/foundations)
