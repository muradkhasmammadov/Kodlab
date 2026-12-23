# Encapsulation & properties

<div class="tldr">
<b>In one sentence</b> Encapsulation means an object <b>hides its data</b> and only lets the outside world change it through <b>members it controls</b>, so it can never end up in an invalid state.
</div>

If every field is public, any code anywhere can set a bank balance to `-1,000,000` or an age to `-5`. Encapsulation puts the object in charge of its own rules. In C# the main tool for that is the **property**.

## Real-life analogy

<div class="analogy">

Think of an **ATM**. You can't open the machine and grab money from the vault. You use the **buttons and the screen** (the public members), and the machine checks every request: is the PIN correct, is there enough money, is the amount a multiple of 10? The vault (the private fields) is hidden, and the only way in is through rules the bank wrote.

</div>

## Watch it: a property guarding its field

<script setup>
const code = `class Account
{
    private decimal _balance;

    public decimal Balance => _balance;

    public void Withdraw(decimal amount)
    {
        if (amount <= 0 || amount > _balance)
            throw new InvalidOperationException("Not allowed");
        _balance -= amount;
    }

    public void Deposit(decimal amount) => _balance += amount;
}

var acc = new Account();
acc.Deposit(100);
acc.Withdraw(30);
acc.Withdraw(500);`

const A = (b) => [{ id: '#1', type: 'Account', fields: [{ name: '_balance (private)', value: b }] }]
const m = (extra) => [{ frame: 'Main', vars: [{ name: 'acc', type: 'Account', ref: '#1' }] }, ...(extra ? [extra] : [])]
const steps = [
  { line: 17, text: 'A new Account. Its <code>_balance</code> field is <b>private</b>: code outside the class can\'t even see it.', stack: m(), heap: A('0'), output: [] },
  { line: 18, text: 'The only way to add money is <code>Deposit</code>. The balance becomes 100.', stack: m(), heap: A('100'), output: [] },
  { line: 9, badge: '30 <= 100 → ok', text: '<code>Withdraw(30)</code> first <b>checks the rule</b>: positive, and not more than the balance. It passes.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '30' }] }), heap: A('100'), output: [] },
  { line: 11, text: 'Only after the check does the field change: 100 → <b>70</b>.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '30' }] }), heap: A('70'), output: [] },
  { line: 9, badge: '500 > 70 → refused', text: '<code>Withdraw(500)</code> breaks the rule, so the method <b>throws</b> before touching the field.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '500' }] }), heap: A('70'), output: [] },
  { line: 10, text: 'The balance is still <b>70</b>. The object protected itself: there is no line of code outside the class that could make it negative.', stack: m(), heap: A('70'), output: ['Unhandled exception: Not allowed'] }
]

const quiz = [
  { q: 'What does <code>public string Name { get; private set; }</code> mean?', options: ['Anyone can read and write Name', 'Anyone can read Name, only the class can change it', 'Only the class can read Name', 'Name can never change'], answer: 1, why: 'The <code>get</code> is public, the <code>set</code> is private to the class.' },
  { q: 'What is the difference between <code>init</code> and <code>set</code>?', options: ['None', '<code>init</code> can only be used during object creation', '<code>init</code> is faster', '<code>init</code> is for static properties'], answer: 1, why: '<code>init</code> allows assignment in the constructor or an object initializer, and never after.' },
  { q: 'Why expose a property instead of a public field?', options: ['Properties use less memory', 'You can add validation or logic later without breaking callers', 'Fields can\'t be strings', 'Properties are required by the compiler'], answer: 1, why: 'A property is a pair of methods behind field-like syntax, so the class keeps control and can change the implementation freely.' },
  { q: 'A class exposes <code>public List&lt;Item&gt; Items { get; }</code>. Is the list protected?', options: ['Yes, there is no setter', 'No: callers can still call <code>Items.Add</code> or <code>Items.Clear()</code>', 'Yes, lists are immutable', 'Only in Release builds'], answer: 1, why: 'No setter only stops replacing the list. The list object itself is still mutable. Expose <code>IReadOnlyList&lt;Item&gt;</code> instead.' }
]
</script>

<Stepper title="The object enforces its own rules" :code="code" :steps="steps" />

## Deep dive

### Access modifiers

| Modifier | Who can use it |
|---|---|
| `public` | everyone |
| `private` | only code inside the same class (the default for members) |
| `protected` | the class and classes that inherit from it |
| `internal` | any code in the same project (assembly). The default for classes |
| `protected internal` | same project **or** derived classes |
| `private protected` | derived classes **in the same project** |

Rule of thumb: start with `private` and only open up what callers really need.

### Properties are methods in disguise

```csharp
private int _age;
public int Age
{
    get => _age;
    set
    {
        if (value < 0) throw new ArgumentOutOfRangeException(nameof(value));
        _age = value;         // 'value' is what the caller assigned
    }
}
```

`person.Age = 5` really calls `set_Age(5)`. That is why you can add validation later without changing a single caller.

### The short forms

```csharp
public string Name { get; set; }             // auto-property: compiler makes the field
public string Id { get; } = Guid.NewGuid().ToString();  // read-only after construction
public string Email { get; init; }           // settable only while creating the object
public required string Title { get; init; }  // must be set by the creator (C# 11)
public int Count { get; private set; }       // public read, private write
public string Display => $"{Name} ({Age})";  // computed, no field at all
```

C# 13/14 adds the `field` keyword, so you can add logic without declaring the field yourself:

```csharp
public string Name { get; set => field = value.Trim(); }
```

### Invariants

An **invariant** is a rule that must always be true for an object: "balance is never negative", "an order has at least one line". Encapsulation exists to guarantee invariants. Check them in the constructor and in every method that changes state, and the rest of the program never has to worry about them.

### Tell, don't ask

Instead of pulling data out, deciding outside, and pushing it back:

```csharp
if (account.Balance >= price) account.Balance -= price;   // logic leaks out
```

ask the object to do the work:

```csharp
account.Withdraw(price);                                  // the rule lives in one place
```

## Common mistakes

- **Public setters on everything.** `{ get; set; }` by default throws away encapsulation. Ask whether callers should really be able to change it.
- **Leaking mutable collections.** Return `IReadOnlyList<T>` or a copy, not your private `List<T>`.
- **Validation in the wrong place.** Validate in the setter or constructor, not in every caller.
- **Properties with surprising side effects.** A getter should be cheap and not change state. Slow work or changes belong in a method.
- **A property that calls itself:** `public int Age { get => Age; }` recurses until a `StackOverflowException`. Use the backing field.

<Quiz :questions="quiz" />

**Next:** [Inheritance & polymorphism →](/en/oop/inheritance-polymorphism)
