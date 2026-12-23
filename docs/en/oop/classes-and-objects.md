# Classes & objects

<div class="tldr">
<b>In one sentence</b> A <b>class</b> is a blueprint that describes what data a thing has and what it can do; an <b>object</b> is one real thing built from that blueprint with <code>new</code>, living on the heap.
</div>

So far our programs have used built-in types like `int` and `string`. Real programs talk about **customers, orders, invoices, players**. Classes let you create your own types that bundle **data** (fields and properties) with **behavior** (methods).

## Real-life analogy

<div class="analogy">

A class is the **architect's plan** for a house: it says there are 3 rooms, a door and a colour. You can't live in a plan. An object is an **actual house** built from it. One plan can produce a whole street of houses, each with its own colour and its own furniture, but all with the same layout.

`new` is the **construction crew**, and the **constructor** is the checklist they follow on the first day.

</div>

## Watch it: building two objects

<script setup>
const code = `class Dog
{
    public string Name;
    public int Age;

    public Dog(string name, int age)
    {
        Name = name;
        Age = age;
    }

    public void Birthday() => Age++;
}

var rex  = new Dog("Rex", 3);
var luna = new Dog("Luna", 1);
rex.Birthday();
Console.WriteLine($"{rex.Name} {rex.Age}, {luna.Name} {luna.Age}");`

const rex = (age) => ({ id: '#1', type: 'Dog', fields: [{ name: 'Name', value: '"Rex"' }, { name: 'Age', value: age }] })
const luna = { id: '#2', type: 'Dog', fields: [{ name: 'Name', value: '"Luna"' }, { name: 'Age', value: '1' }] }
const steps = [
  { line: 1, text: 'The <code>class</code> is just a <b>description</b>. Nothing exists in memory yet: no Dog has been built.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 15, badge: 'new', text: '<code>new Dog("Rex", 3)</code> reserves room on the <b>heap</b> for one Dog (fields start at their defaults: <code>null</code> and <code>0</code>), then runs the <b>constructor</b>.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Dog', vars: [{ name: 'this', ref: '#1' }, { name: 'name', value: '"Rex"' }, { name: 'age', value: '3' }] }], heap: [{ id: '#1', type: 'Dog', fields: [{ name: 'Name', value: 'null' }, { name: 'Age', value: '0' }] }], output: [] },
  { line: 9, text: 'The constructor copies its parameters into the object\'s fields. <code>this</code> is the hidden parameter meaning "the object being built".', stack: [{ frame: 'Main', vars: [] }, { frame: 'Dog', vars: [{ name: 'this', ref: '#1' }, { name: 'name', value: '"Rex"' }, { name: 'age', value: '3' }] }], heap: [rex('3')], output: [] },
  { line: 15, text: 'The constructor returns and <code>rex</code> receives a <b>reference</b> to the finished object.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }] }], heap: [rex('3')], output: [] },
  { line: 16, text: 'Same blueprint, <b>second object</b>. Luna has her <b>own</b> Name and Age fields.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }], heap: [rex('3'), luna], output: [] },
  { line: 12, badge: 'method', text: '<code>rex.Birthday()</code> runs the method <b>on Rex</b>: inside it, <code>this</code> is #1, so only Rex\'s Age changes.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }, { frame: 'Birthday', vars: [{ name: 'this', ref: '#1' }] }], heap: [rex('4'), luna], output: [] },
  { line: 18, text: 'Rex is 4, Luna is still 1. Each object keeps its own state.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }], heap: [rex('4'), luna], output: ['Rex 4, Luna 1'] }
]

const quiz = [
  { q: 'What does <code>new</code> do?', options: ['Declares a class', 'Allocates an object and runs its constructor', 'Copies an existing object', 'Creates a variable on the stack'], answer: 1, why: '<code>new</code> reserves memory for the object on the heap, runs the constructor, and gives you a reference to it.' },
  { q: 'Inside an instance method, what is <code>this</code>?', options: ['The class', 'The object the method was called on', 'The previous object created', 'The calling method'], answer: 1, why: '<code>rex.Birthday()</code> passes rex as <code>this</code>, so the method works on that particular object.' },
  { q: 'You write a constructor <code>Dog(string name)</code>. Can you still call <code>new Dog()</code>?', options: ['Yes, always', 'No: the default constructor disappears once you write any constructor', 'Only with <code>static</code>', 'Only in a struct'], answer: 1, why: 'C# only generates the parameterless constructor when you write none. Add one yourself if you need both.' },
  { q: '<code>Dog d;</code> (a field, not assigned) then <code>d.Bark();</code> What happens?', options: ['A default Dog barks', 'Compile error', '<code>NullReferenceException</code>', 'Nothing'], answer: 2, why: 'A class-typed field defaults to <code>null</code>, meaning "no object". Calling a method on it throws. (For a local variable the compiler would refuse instead.)' }
]
</script>

<Stepper title="One class, two objects" :code="code" :steps="steps" />

## Deep dive

### The members of a class

```csharp
public class BankAccount
{
    // field: raw data, usually private
    private decimal _balance;

    // property: controlled access to data
    public string Owner { get; }

    // constructor: runs once, when the object is created
    public BankAccount(string owner) => Owner = owner;

    // method: behavior
    public void Deposit(decimal amount) => _balance += amount;

    // static member: belongs to the class itself, not to any one object
    public static int Created;
}
```

### Constructors

- A constructor has the **same name as the class** and **no return type**.
- You can have several (overloading), and one can call another with `: this(...)`:

```csharp
public Dog(string name) : this(name, 0) { }   // reuse the main constructor
```

- **Primary constructors** (C# 12) put the parameters right on the class:

```csharp
public class Dog(string name, int age)
{
    public string Name { get; } = name;
    public int Age { get; private set; } = age;
}
```

### Object initializers

When a type has settable properties, you can set them right after construction:

```csharp
var p = new Person { Name = "Ada", Age = 36 };
var q = new Person();        // target-typed: Person q = new();
```

### Identity vs equality

Two objects with identical data are still **two different objects**:

```csharp
var a = new Dog("Rex", 3);
var b = new Dog("Rex", 3);
Console.WriteLine(a == b);   // False: two separate houses on the same plan
```

For classes, `==` compares **references** unless the class overrides it. If you want "equal when the data is equal", use a `record` (see [Records, structs & enums](/en/oop/records-structs-enums)).

### Naming conventions

`PascalCase` for classes, methods and properties; `camelCase` for parameters and locals; `_camelCase` for private fields. One public class per file, with the file named after it.

## Common mistakes

- **Using an object before creating it.** `Dog d = null; d.Name = "x";` throws `NullReferenceException`. Make sure `new` ran.
- **Public fields everywhere.** Anyone can set `Age = -5`. Use properties and validate (next lesson).
- **Giant "god" classes.** If a class does ten unrelated things, split it. A class should have one clear job.
- **Confusing the class with an object.** `Dog.Name` doesn't make sense unless `Name` is `static`. You need a specific dog: `rex.Name`.
- **Expecting `==` to compare contents** for ordinary classes.

<Quiz :questions="quiz" />

**Next:** [Encapsulation & properties →](/en/oop/encapsulation)
