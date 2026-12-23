# Mocks & test doubles

<div class="tldr">
<b>In one sentence</b> A <b>test double</b> is a stand-in for a real dependency (database, email, payment gateway) that you control in a test, so you can test your class <b>alone</b>, quickly, and in situations that are hard to cause for real.
</div>

Your `CheckoutService` uses a payment gateway, an email sender and a repository. You don't want unit tests to charge real cards or send real emails. And how would you even test "the gateway times out"? Replace the dependencies with doubles you control. This only works because the class depends on **interfaces** and receives them through **dependency injection**.

## Real-life analogy

<div class="analogy">

Film crews use **stunt doubles**. When the scene needs the hero to jump off a building, nobody risks the real actor. A stand-in who looks right from the camera's angle does the jump.

A test double only has to look right **from your class's point of view**: it answers the same calls, but does whatever the scene (the test) needs. It can succeed, fail, time out, or just remember what was asked.

</div>

## Watch it: testing with a fake gateway

<script setup>
const code = `// production code
public class Checkout(IPaymentGateway gateway)
{
    public string Pay(decimal amount)
        => gateway.Charge(amount) ? "paid" : "declined";
}

// test
var gateway = Substitute.For<IPaymentGateway>();
gateway.Charge(50m).Returns(false);

var result = new Checkout(gateway).Pay(50m);

Assert.Equal("declined", result);
gateway.Received(1).Charge(50m);`

const steps = [
  { line: 9, badge: 'arrange', text: 'NSubstitute creates a <b>fake object</b> that implements <code>IPaymentGateway</code>. Nothing real happens behind it.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', type: 'IPaymentGateway', ref: '#1' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (fake)', fields: [{ name: 'rules', value: '(none)' }, { name: 'calls', value: '[]' }] }], output: [] },
  { line: 10, badge: 'stub', text: 'We <b>program</b> its answer: when asked to charge 50, return <code>false</code>. A real "declined" is hard to cause on demand, but with the fake it takes one line.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', type: 'IPaymentGateway', ref: '#1' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (fake)', fields: [{ name: 'rules', value: 'Charge(50) → false' }, { name: 'calls', value: '[]' }] }], output: [] },
  { line: 12, badge: 'act', text: 'The real <code>Checkout</code> receives the fake through its constructor. It can\'t tell the difference.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', ref: '#1' }] }, { frame: 'Checkout.Pay', vars: [{ name: 'amount', value: '50' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (fake)', fields: [{ name: 'rules', value: 'Charge(50) → false' }, { name: 'calls', value: '[]' }] }], output: [] },
  { line: 5, text: '<code>Charge(50)</code> is called on the fake. It answers <code>false</code> and <b>records the call</b>.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', ref: '#1' }] }, { frame: 'Checkout.Pay', vars: [{ name: 'amount', value: '50' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (fake)', fields: [{ name: 'rules', value: 'Charge(50) → false' }, { name: 'calls', value: '[Charge(50)]' }] }], output: [] },
  { line: 14, badge: 'assert state', text: 'We check the <b>result</b>: our code turned a refusal into "declined". This is the main assertion.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', ref: '#1' }, { name: 'result', value: '"declined"' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (fake)', fields: [{ name: 'rules', value: 'Charge(50) → false' }, { name: 'calls', value: '[Charge(50)]' }] }], output: ['PASS: result is "declined"'] },
  { line: 15, badge: 'assert interaction', text: 'We can also verify the <b>interaction</b>: Charge was called exactly once with 50. Use this sparingly, for calls that matter (charging money, sending email).', stack: [{ frame: 'Test', vars: [{ name: 'gateway', ref: '#1' }, { name: 'result', value: '"declined"' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (fake)', fields: [{ name: 'rules', value: 'Charge(50) → false' }, { name: 'calls', value: '[Charge(50)]' }] }], output: ['PASS: result is "declined"', 'PASS: Charge(50) received once'] }
]

const quiz = [
  { q: 'What is a <b>stub</b>?', options: ['A double that records calls for verification', 'A double that returns canned answers', 'A real database', 'An empty test'], answer: 1, why: 'Stubs provide answers ("return false"). Mocks are used to verify calls. Fakes are working lightweight implementations.' },
  { q: 'Why can\'t you easily replace a dependency created with <code>new</code> inside a method?', options: ['You can, always', 'The class decides the concrete type itself, so there is no seam to inject a double', 'new is slow', 'Mocks only work on structs'], answer: 1, why: 'Accept the dependency as an interface in the constructor to create a seam.' },
  { q: 'Which is usually the best double for a repository in many tests?', options: ['A strict mock with dozens of setups', 'An in-memory fake implementation', 'The production database', 'No double at all'], answer: 1, why: 'A simple in-memory fake behaves realistically and keeps tests readable, without repeating setups everywhere.' },
  { q: 'A test verifies the exact order of 6 internal calls. What happens after a harmless refactor?', options: ['It still passes', 'It probably breaks even though behavior is unchanged: a brittle test', 'It runs faster', 'Nothing'], answer: 1, why: 'Over-specified interaction tests are tied to implementation. Prefer asserting outcomes.' }
]
</script>

<Stepper title="A stand-in for the payment gateway" :code="code" :steps="steps" />

## Deep dive

### The family of test doubles

| Double | What it does | Example |
|---|---|---|
| **Dummy** | passed in but never used | `null!` or an empty object to satisfy a constructor |
| **Stub** | returns pre-set answers | "`GetPrice()` returns 10" |
| **Fake** | a working, simplified implementation | an in-memory repository using a `Dictionary` |
| **Spy** | records calls so you can inspect them | a fake email sender with a `Sent` list |
| **Mock** | pre-programmed with expectations and verified | "`Charge(50)` must be called once" |

People often call all of these "mocks". The distinction that matters is: are you checking **results** (stubs and fakes) or **interactions** (mocks and spies)?

### Hand-written fakes

Often the clearest option, with no library needed:

```csharp
public class FakeEmailSender : IEmailSender
{
    public List<(string To, string Subject)> Sent { get; } = [];
    public Task SendAsync(string to, string subject, string body)
    {
        Sent.Add((to, subject));
        return Task.CompletedTask;
    }
}

[Fact]
public async Task Registering_sends_a_welcome_email()
{
    var email = new FakeEmailSender();
    var service = new Registration(new InMemoryUserRepository(), email);

    await service.RegisterAsync("ada@example.com");

    Assert.Equal(("ada@example.com", "Welcome!"), Assert.Single(email.Sent));
}
```

### Mocking libraries

```csharp
// NSubstitute
var repo = Substitute.For<IOrderRepository>();
repo.FindAsync(7).Returns(new Order { Id = 7 });
repo.FindAsync(Arg.Any<int>()).Throws(new TimeoutException());
await repo.Received().SaveAsync(Arg.Is<Order>(o => o.Status == OrderStatus.Paid));

// Moq
var mock = new Mock<IOrderRepository>();
mock.Setup(r => r.FindAsync(7)).ReturnsAsync(new Order { Id = 7 });
mock.Verify(r => r.SaveAsync(It.IsAny<Order>()), Times.Once);
```

Both libraries generate the double at runtime from the interface. Pick one per codebase and use it consistently.

### Testing the hard cases

Doubles make rare situations easy to test:

```csharp
gateway.Charge(Arg.Any<decimal>()).Throws(new HttpRequestException());   // network failure
clock.Advance(TimeSpan.FromDays(31));                                    // a month passes (FakeTimeProvider)
repo.FindAsync(42).Returns((Order?)null);                                // not found
```

### What not to mock

- **Value objects and simple types** (`Money`, `DateOnly`, records). Just use real ones.
- **The class under test itself.**
- **Types you don't own**, such as `HttpClient` or `DbContext`, directly. Wrap them behind your own interface, or test them with integration tests.
- **Everything.** If a test needs ten mocks, the class has too many dependencies.

## Common mistakes

- **Mock-heavy tests that mirror the implementation.** They break on every refactor and prove little. Assert outcomes.
- **Mocking concrete classes.** Most libraries can only override `virtual` members. Depend on interfaces.
- **Forgetting to set up a return value.** Mocks return defaults (`null`, `0`, `false`), which can make a test pass for the wrong reason.
- **Testing the mock instead of your code**, for example asserting that a stub returned what you told it to.
- **Not having any integration tests**, so the real database query is never actually exercised.

<Quiz :questions="quiz" />

**Next:** [Integration tests →](/en/testing/integration-tests)
