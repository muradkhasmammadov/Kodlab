# Interfaces & abstract classes

<div class="tldr">
<b>In one sentence</b> An <b>interface</b> is a contract that says <i>what</i> a type can do without saying <i>how</i>; an <b>abstract class</b> is a half-finished base class that shares code but can't be created on its own.
</div>

Interfaces are the single most useful tool for writing code that is easy to change and easy to test. When your code depends on `IEmailSender` instead of `SmtpEmailSender`, you can swap the real sender for a fake one in tests, or for a different provider next year, without touching the code that uses it.

## Real-life analogy

<div class="analogy">

An interface is a **wall socket standard**. The socket doesn't care whether you plug in a lamp, a laptop charger or a kettle. It only requires the plug to have the right shape. Any device that "implements the plug" works, and the building's wiring never needs to know about kettles.

An abstract class is a **house kit with some walls already built**. It gives you a foundation and plumbing (shared code), but you must finish certain rooms yourself before anyone can live in it.

</div>

## Watch it: code that depends on a contract

<script setup>
const code = `interface INotifier
{
    void Send(string message);
}

class EmailNotifier : INotifier
{
    public void Send(string message) => Console.WriteLine($"Email: {message}");
}

class SmsNotifier : INotifier
{
    public void Send(string message) => Console.WriteLine($"SMS: {message}");
}

class OrderService(INotifier notifier)
{
    public void Place() => notifier.Send("Order placed");
}

new OrderService(new EmailNotifier()).Place();
new OrderService(new SmsNotifier()).Place();`

const steps = [
  { line: 1, text: 'The interface only lists <b>what</b> must exist: a <code>Send(string)</code> method. There is no code, and no data.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 6, text: '<code>EmailNotifier</code> <b>promises</b> to fulfil the contract by writing a public <code>Send</code>. The compiler checks the promise is kept.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 16, text: '<code>OrderService</code> asks for <b>any</b> <code>INotifier</code>. It has no idea emails or SMS exist. This is called <b>depending on an abstraction</b>.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 21, text: 'We hand it an <code>EmailNotifier</code>.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Place', vars: [{ name: 'notifier', type: 'INotifier', ref: '#1' }] }], heap: [{ id: '#1', type: 'EmailNotifier' }], output: [] },
  { line: 8, badge: 'INotifier → EmailNotifier', text: 'The interface call is routed to the real object\'s method, just like a virtual call.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Place', vars: [{ name: 'notifier', type: 'INotifier', ref: '#1' }] }, { frame: 'EmailNotifier.Send', vars: [{ name: 'message', value: '"Order placed"' }] }], heap: [{ id: '#1', type: 'EmailNotifier' }], output: ['Email: Order placed'] },
  { line: 22, text: 'Same <code>OrderService</code>, different notifier. Nothing in <code>OrderService</code> changed.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Place', vars: [{ name: 'notifier', type: 'INotifier', ref: '#2' }] }], heap: [{ id: '#2', type: 'SmsNotifier' }], output: ['Email: Order placed'] },
  { line: 13, text: 'SMS this time. In a unit test you would pass a <b>fake</b> notifier that just records the message.', stack: [{ frame: 'Main', vars: [] }], heap: [{ id: '#2', type: 'SmsNotifier' }], output: ['Email: Order placed', 'SMS: Order placed'] }
]

const quiz = [
  { q: 'Can you write <code>new INotifier()</code>?', options: ['Yes', 'No: interfaces can\'t be instantiated', 'Only if it has default methods', 'Only inside the same file'], answer: 1, why: 'An interface is a contract, not a thing. You create a class that implements it.' },
  { q: 'How many interfaces can one class implement?', options: ['One', 'Two', 'Any number', 'None, if it already has a base class'], answer: 2, why: '<code>class Duck : Animal, IFly, ISwim, IQuack</code> is fine: one base class, many interfaces.' },
  { q: 'When is an abstract class a better fit than an interface?', options: ['Never', 'When related types need to share fields, constructors or common code', 'When you need multiple inheritance', 'When methods must be public'], answer: 1, why: 'Abstract classes can hold state and constructors, so they suit closely related types with shared implementation.' },
  { q: 'Why do interfaces make code easier to test?', options: ['They run faster', 'You can pass a fake implementation instead of the real dependency', 'The compiler writes tests for you', 'They prevent exceptions'], answer: 1, why: 'Code that depends on <code>IEmailSender</code> can be tested with a fake that sends nothing.' }
]
</script>

<Stepper title="Depend on the contract, not the class" :code="code" :steps="steps" :showHeap="true" />

## Deep dive

### Interfaces

```csharp
public interface IShape
{
    double Area();                 // methods
    string Name { get; }           // properties
    string Describe() => $"{Name}: {Area():F1}";   // default implementation (C# 8)
}

public class Circle(double r) : IShape
{
    public double Area() => Math.PI * r * r;
    public string Name => "Circle";
}
```

- By convention, interface names start with **I**.
- Members are public by default.
- A class can implement **many** interfaces. That's how C# gets most of the benefits of multiple inheritance without its problems.
- Interfaces describe **capabilities**: `IDisposable`, `IComparable<T>`, `IEnumerable<T>`.

### Abstract classes

```csharp
public abstract class Report
{
    public DateTime Created { get; } = DateTime.UtcNow;   // shared state

    public string Render() => Header() + Body();          // shared algorithm

    protected virtual string Header() => $"Report {Created:d}\n";
    protected abstract string Body();                     // each report must write this
}

public class SalesReport : Report
{
    protected override string Body() => "Sales: 120 units";
}
```

The pattern above, a fixed algorithm with one step left for subclasses, is called the **template method**.

### Which one?

| | Interface | Abstract class |
|---|---|---|
| Fields / state | no | yes |
| Constructors | no | yes |
| Implementation | default methods only | anything |
| How many per class | many | one |
| Relationship | "can do" (`IComparable`) | "is a kind of" (`Report`) |

Default to an **interface**. Reach for an abstract class when several closely related types really share code and state, and you can still put an interface on top of it.

### Explicit implementation

When two interfaces have a member with the same name, or you want to hide a member from the normal API:

```csharp
class Logger : IDisposable
{
    void IDisposable.Dispose() { /* only callable through an IDisposable reference */ }
}
```

### Program to the interface

```csharp
IReadOnlyList<string> names = GetNames();   // not List<string>
```

Depending on the smallest contract that does the job gives the implementer freedom and makes your intent clear. This is the "D" in **SOLID**: depend on abstractions, not concretions. The [dependency injection](/en/platform/dependency-injection) lesson builds on it.

## Common mistakes

- **Fat interfaces.** An `IRepository` with 30 methods forces every implementer to write all of them. Prefer small, focused interfaces (the "I" in SOLID).
- **An interface for everything.** An interface with exactly one implementation that will never be faked or replaced is just extra ceremony.
- **Abstract class for a single method.** If it has no shared state or code, it should be an interface.
- **Leaking the concrete type.** Accepting `SmtpEmailSender` as a parameter ties callers to SMTP. Accept `IEmailSender`.
- **Changing a published interface.** Adding a member breaks every implementer, unless you give it a default implementation.

<Quiz :questions="quiz" />

**Next:** [Records, structs & enums →](/en/oop/records-structs-enums)
