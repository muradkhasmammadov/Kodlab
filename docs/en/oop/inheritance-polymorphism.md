# Inheritance & polymorphism

<div class="tldr">
<b>In one sentence</b> <b>Inheritance</b> lets a class reuse and extend another class ("a Dog <i>is an</i> Animal"); <b>polymorphism</b> means code written for the base type automatically runs the <b>right override</b> for whatever object it is actually given.
</div>

Inheritance is about **sharing**: write common code once in a base class. Polymorphism is about **flexibility**: a method that takes an `Animal` works with dogs, cats and any animal added next year, without changing a line.

## Real-life analogy

<div class="analogy">

Think of a **universal remote** with a "Play" button. You press the same button whether it's pointed at a TV, a speaker or a games console, and **each device does its own version** of play. The remote (your code) only knows "this is a device with a Play button". Which play actually happens is decided by the **device itself** at the moment you press it. That's polymorphism.

Every device inherits basic things from "device" (a power button, a brand name) and adds its own special parts. That's inheritance.

</div>

## Watch it: one call, different behavior

<script setup>
const code = `class Animal
{
    public string Name = "";
    public virtual string Speak() => "...";
}
class Dog : Animal
{
    public override string Speak() => "Woof";
}
class Cat : Animal
{
    public override string Speak() => "Meow";
}

Animal[] pets = { new Dog { Name = "Rex" }, new Cat { Name = "Tom" } };
foreach (Animal a in pets)
    Console.WriteLine($"{a.Name}: {a.Speak()}");`

const heap = [
  { id: '#1', type: 'Animal[]', fields: [{ name: '[0]', ref: '#2' }, { name: '[1]', ref: '#3' }] },
  { id: '#2', type: 'Dog', fields: [{ name: 'Name', value: '"Rex"' }] },
  { id: '#3', type: 'Cat', fields: [{ name: 'Name', value: '"Tom"' }] }
]
const M = (a, extra) => [{ frame: 'Main', vars: [{ name: 'pets', type: 'Animal[]', ref: '#1' }, ...(a ? [{ name: 'a', type: 'Animal', ref: a }] : [])] }, ...(extra ? [extra] : [])]
const steps = [
  { line: 15, text: 'The array\'s type is <code>Animal[]</code>, but the objects inside are a real <b>Dog</b> and a real <b>Cat</b>. A Dog <i>is an</i> Animal, so it fits.', stack: M(), heap, output: [] },
  { line: 16, text: 'First round: the variable <code>a</code> is declared as <code>Animal</code>, but the object it points to is a <b>Dog</b>.', stack: M('#2'), heap, output: [] },
  { line: 8, badge: 'virtual → runtime type Dog', text: 'Because <code>Speak</code> is <code>virtual</code>, .NET looks at the <b>actual object</b> (Dog), not the variable\'s type, and runs <code>Dog.Speak</code>.', stack: M('#2', { frame: 'Dog.Speak', vars: [{ name: 'this', ref: '#2' }] }), heap, output: [] },
  { line: 17, text: 'Prints <b>Rex: Woof</b>.', stack: M('#2'), heap, output: ['Rex: Woof'] },
  { line: 12, badge: 'virtual → runtime type Cat', text: 'Second round: same line of code, but this time the object is a Cat, so <code>Cat.Speak</code> runs.', stack: M('#3', { frame: 'Cat.Speak', vars: [{ name: 'this', ref: '#3' }] }), heap, output: ['Rex: Woof'] },
  { line: 17, text: 'Prints <b>Tom: Meow</b>. The loop never mentioned Dog or Cat. Add a <code>Cow</code> class tomorrow and this loop handles it without changes.', stack: M('#3'), heap, output: ['Rex: Woof', 'Tom: Meow'] }
]

const vStages = [
  { title: 'Call site', text: 'The compiler sees <code>a.Speak()</code> where <code>a</code> is an <code>Animal</code>. Since <code>Speak</code> is virtual, it emits a <b>virtual call</b> instead of a fixed jump.', sample: 'callvirt Animal.Speak()' },
  { title: 'Find the object', text: 'At runtime the CPU follows the reference to the object on the heap. Every object starts with a pointer to its <b>type information</b>.', sample: 'a → [ type: Dog | Name: "Rex" ]' },
  { title: 'Method table', text: 'Each type has a <b>method table</b> (v-table) listing which code to run for each virtual method. Dog\'s table has Speak → <code>Dog.Speak</code>.', sample: 'Dog v-table:\n  ToString → Object.ToString\n  Speak    → Dog.Speak' },
  { title: 'Jump', text: 'The call jumps to the address found in the table. This costs one extra lookup, which is tiny, and is the whole trick behind polymorphism.', sample: '→ Dog.Speak() returns "Woof"' }
]

const quiz = [
  { q: '<code>Animal a = new Dog(); a.Speak();</code> with <code>Speak</code> declared <code>virtual</code> and overridden in Dog. Which runs?', options: ['<code>Animal.Speak</code>', '<code>Dog.Speak</code>', 'Both', 'Compile error'], answer: 1, why: 'Virtual calls use the runtime type of the object, which is Dog.' },
  { q: 'Same as above, but Dog declares <code>public new string Speak()</code> instead of <code>override</code>. Which runs?', options: ['<code>Animal.Speak</code>', '<code>Dog.Speak</code>', 'Both', 'Compile error'], answer: 0, why: '<code>new</code> <b>hides</b> the base method instead of overriding it, so calls through an Animal variable still go to Animal.Speak. This is almost never what you want.' },
  { q: 'How many classes can a C# class inherit from directly?', options: ['Any number', 'Two', 'One', 'None'], answer: 2, why: 'C# has single inheritance for classes. A class can implement any number of interfaces, though.' },
  { q: 'What does <code>sealed</code> on a class do?', options: ['Makes it immutable', 'Prevents other classes from inheriting from it', 'Makes all methods virtual', 'Hides it from other projects'], answer: 1, why: 'A sealed class can\'t be a base class. It also lets the JIT skip virtual lookups in some cases.' }
]
</script>

<Stepper title="Same call, the object decides" :code="code" :steps="steps" />

## How a virtual call finds the right method

<FlowAnim title="Virtual dispatch" :stages="vStages" />

## Deep dive

### Inheritance syntax

```csharp
public class Vehicle
{
    public string Plate { get; }
    public Vehicle(string plate) => Plate = plate;
    public virtual int Wheels => 4;
}

public class Motorbike : Vehicle          // ':' means "inherits from"
{
    public Motorbike(string plate) : base(plate) { }   // call the base constructor
    public override int Wheels => 2;
}
```

The derived class gets every non-private member of the base. Constructors are **not** inherited. Each class must call a base constructor with `: base(...)` (or the parameterless one is called automatically).

### `virtual`, `override`, `abstract`, `sealed`, `new`

| Keyword | On | Meaning |
|---|---|---|
| `virtual` | base method | "derived classes **may** replace this" |
| `override` | derived method | "replace the base version" |
| `abstract` | base method | "derived classes **must** provide this" (no body) |
| `sealed override` | derived method | "replace it here, and nobody below me can change it again" |
| `new` | derived method | "hide the base version" (no polymorphism, usually a mistake) |

Methods are **not virtual by default** in C#, unlike Java. This is deliberate: you choose where extension is allowed.

### Calling the base version

```csharp
public override string Describe() => base.Describe() + " with a sidecar";
```

### Upcasting and downcasting

```csharp
Animal a = new Dog();          // upcast: always safe, implicit
Dog d = (Dog)a;                // downcast: throws InvalidCastException if a isn't a Dog
if (a is Dog dog) dog.Fetch(); // safe downcast with pattern matching
```

If you find yourself downcasting a lot, it's a hint the behavior should be a virtual method instead.

### Everything inherits from `object`

Every type ultimately inherits from `System.Object`, which is why everything has `ToString()`, `Equals()` and `GetHashCode()`. Overriding `ToString()` is the easiest polymorphism you'll ever write:

```csharp
public override string ToString() => $"Dog {Name}";
```

### Prefer composition over inheritance

Inheritance is a strong, permanent link. Use it only for real "is-a" relationships where the derived class can be used **anywhere** the base is expected (the *Liskov substitution principle*). If you just want to reuse code, **hold** another object instead ("a Car *has an* Engine"):

```csharp
class Car { private readonly Engine _engine = new(); public void Start() => _engine.Start(); }
```

## Common mistakes

- **Forgetting `virtual`.** Without it, `override` won't compile, and `new` silently hides instead of replacing.
- **Deep hierarchies.** `Animal → Mammal → Pet → Dog → Puppy → ...` becomes rigid quickly. Two or three levels is usually plenty.
- **Inheriting just to reuse code.** `Stack : List` exposes `Insert` in the middle of a stack. Use composition.
- **Calling virtual methods from a constructor.** The derived override runs before the derived constructor has set its fields.
- **Breaking the base contract.** A `Square : Rectangle` whose `Width` setter also changes `Height` surprises code that expects a rectangle.

<Quiz :questions="quiz" />

**Next:** [Interfaces & abstract classes →](/en/oop/interfaces-abstract-classes)
