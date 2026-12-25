# Unit testing with xUnit

<div class="tldr">
<b>In one sentence</b> A unit test is a small method that runs one piece of your code with known inputs and <b>asserts</b> the result is what you expect, so a test runner can check hundreds of behaviors in seconds, every time you change something.
</div>

Without tests, every change is a gamble: did fixing this break that? With tests, you change code confidently, because a red test tells you within seconds. Tests also act as **living documentation**: they show exactly how a class is meant to be used.

## Real-life analogy

<div class="analogy">

Unit tests are like the **checklist a pilot runs before every flight**. Each item is small and quick: flaps move, fuel is right, lights work. Nobody skips it because "it worked yesterday". Running it every time catches the one thing that changed.

Arrange, Act, Assert is the recipe for each item: **set up** the situation, **do** the thing, **check** what happened.

</div>

## Watch it: red, green, refactor

<script setup>
const stages = [
  { title: 'Red', text: 'Write a test for behavior that doesn\'t exist yet. Run it, and watch it <b>fail</b>. That proves the test can actually detect a problem.', sample: '[Fact]\npublic void Discount_is_10_percent_over_100()\n{\n    var total = Pricing.ApplyDiscount(200m);\n    Assert.Equal(180m, total);   // fails: method returns 200\n}' },
  { title: 'Green', text: 'Write the <b>simplest</b> code that makes the test pass. Don\'t gold-plate it yet.', sample: 'public static decimal ApplyDiscount(decimal total)\n    => total > 100 ? total * 0.9m : total;' },
  { title: 'Refactor', text: 'With the test as a safety net, clean up names and structure. Re-run: still green means you didn\'t break anything.', sample: 'const decimal Threshold = 100m, Rate = 0.10m;\npublic static decimal ApplyDiscount(decimal total)\n    => total > Threshold ? total * (1 - Rate) : total;' },
  { title: 'Edge cases', text: 'Add tests for the boundaries: exactly 100, zero, negative values. Bugs live at the edges.', sample: '[Theory]\n[InlineData(100, 100)]\n[InlineData(200, 180)]\n[InlineData(0, 0)]' },
  { title: 'Run always', text: 'Tests run on every build and every pull request in CI. A failing test blocks the merge, so a bug never reaches users silently.', sample: 'dotnet test\nPassed! Failed: 0, Passed: 42, Total: 42' }
]

// Memory animation
const memTitle = 'Every test gets a fresh object'
const memCode = `public class CartTests
{
    private readonly Cart _cart = new();

    [Fact]
    public void Add_increases_count()
    {
        _cart.Add("apple");
        Assert.Equal(1, _cart.Count);
    }

    [Fact]
    public void New_cart_is_empty()
        => Assert.Equal(0, _cart.Count);
}`
const yT = (name, id) => [{ frame: 'xUnit runner', vars: [{ name: 'test', ref: id }] }, { frame: name, vars: [{ name: 'this', ref: id }] }]
const yC1 = (count, g) => [{ id: '#1', type: 'CartTests', fields: [{ name: '_cart', ref: '#2' }], garbage: g }, { id: '#2', type: 'Cart', fields: [{ name: 'Count', value: count }], garbage: g }]
const yC2 = [{ id: '#3', type: 'CartTests', fields: [{ name: '_cart', ref: '#4' }] }, { id: '#4', type: 'Cart', fields: [{ name: 'Count', value: '0' }] }]
const memSteps = [
  { line: 6, badge: 'test 1', text: 'For every test, xUnit creates a <b>new object</b> of the test class. The field initializer runs again, so we get a brand-new <code>Cart</code>.', stack: yT('Add_increases_count', '#1'), heap: yC1('0'), output: [] },
  { line: 8, text: 'The test changes its own <code>Cart</code>: Count becomes 1.', stack: yT('Add_increases_count', '#1'), heap: yC1('1'), output: [] },
  { line: 9, text: 'The assert passes and the test ends. These objects are no longer needed.', stack: yT('Add_increases_count', '#1'), heap: yC1('1'), output: ['passed  Add_increases_count'] },
  { line: 13, badge: 'test 2', text: 'The next test gets a <b>new</b> <code>CartTests</code> object. The Cart the previous test changed is garbage now, so tests cannot affect each other.', stack: yT('New_cart_is_empty', '#3'), heap: [...yC1('1', true), ...yC2], output: ['passed  Add_increases_count'] },
  { line: 14, text: 'Count is 0 and the test passes. The result is the same whatever order the tests run in. If tests really need shared state, xUnit has fixtures for that.', stack: yT('New_cart_is_empty', '#3'), heap: [...yC1('1', true), ...yC2], output: ['passed  Add_increases_count', 'passed  New_cart_is_empty'] }
]

const quiz = [
  { q: 'What are the three parts of a well-structured test?', options: ['Setup, Teardown, Report', 'Arrange, Act, Assert', 'Given, Then, Else', 'Build, Run, Deploy'], answer: 1, why: 'Arrange the inputs, Act by calling the code under test, Assert the outcome.' },
  { q: 'What is the difference between <code>[Fact]</code> and <code>[Theory]</code> in xUnit?', options: ['None', 'A Fact has no parameters; a Theory runs once per data row', 'A Theory is slower', 'Facts are for async code'], answer: 1, why: 'Theories with InlineData or MemberData test the same behavior across many inputs.' },
  { q: 'A good unit test should NOT...', options: ['Run in milliseconds', 'Depend on a real database, the network or the current time', 'Have a descriptive name', 'Test one behavior'], answer: 1, why: 'External dependencies make tests slow and flaky. Replace them with test doubles, or cover them in integration tests.' },
  { q: 'Why make a new test fail first?', options: ['Tradition', 'To prove the test can catch the bug, rather than always passing', 'It is faster', 'xUnit requires it'], answer: 1, why: 'A test that never fails gives false confidence. Seeing it red once shows it really checks something.' }
]
</script>

<FlowAnim title="The test-driven loop" :stages="stages" />

## What happens in memory

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Deep dive

### Setting up

```bash
dotnet new xunit -o tests/Shop.Domain.Tests
dotnet add tests/Shop.Domain.Tests reference src/Shop.Domain
dotnet test
```

### Anatomy of a test

```csharp
public class CartTests
{
    [Fact]
    public void Adding_an_item_increases_the_total()
    {
        // Arrange
        var cart = new Cart();

        // Act
        cart.Add(new Item("Book", 12.50m), quantity: 2);

        // Assert
        Assert.Equal(25.00m, cart.Total);
    }
}
```

- The test class is a plain class, and each `[Fact]` is one test.
- xUnit creates a **new instance of the class for every test**, so tests can't leak state to each other. Shared setup goes in the constructor.
- Name tests after the **behavior**: `Withdraw_more_than_balance_throws`, not `Test1`.

### Data-driven tests

```csharp
[Theory]
[InlineData("", false)]
[InlineData("a@b.com", true)]
[InlineData("no-at-sign", false)]
public void Validates_email(string input, bool expected)
    => Assert.Equal(expected, EmailValidator.IsValid(input));
```

### Useful assertions

```csharp
Assert.True(result.IsSuccess);
Assert.Null(customer.DeletedAt);
Assert.Contains("Book", cart.ItemNames);
Assert.Empty(errors);
Assert.Single(orders);
var ex = Assert.Throws<InvalidOperationException>(() => account.Withdraw(500));
Assert.Equal("Insufficient funds.", ex.Message);
await Assert.ThrowsAsync<TimeoutException>(() => client.FetchAsync());
```

Many teams add a fluent assertion library (Shouldly, AwesomeAssertions) for messages like `cart.Total.ShouldBe(25m)`.

### What makes a good unit test (FIRST)

| | |
|---|---|
| **F**ast | milliseconds, so you run them constantly |
| **I**solated | no shared state, any order, no real I/O |
| **R**epeatable | same result every run: no clocks, randomness or network |
| **S**elf-validating | pass or fail on its own, with no reading of logs |
| **T**imely | written alongside the code, not months later |

### Testing code that depends on time

`DateTime.Now` makes tests unrepeatable. Inject `TimeProvider` instead:

```csharp
public class Subscription(TimeProvider clock)
{
    public bool IsExpired(DateTimeOffset end) => clock.GetUtcNow() > end;
}

// test
var clock = new FakeTimeProvider(new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero));
Assert.True(new Subscription(clock).IsExpired(new DateTimeOffset(2025, 12, 31, 0, 0, 0, TimeSpan.Zero)));
```

### Coverage

`dotnet test --collect:"XPlat Code Coverage"` shows which lines your tests run. Use coverage to find **untested areas**, not as a target: 100% coverage with weak assertions proves little.

## Common mistakes

- **Testing implementation details** (private methods, exact call sequences). Test observable behavior, so refactoring doesn't break tests.
- **Several behaviors in one test.** When it fails you don't know which one broke. One reason to fail per test.
- **Logic in tests.** `if` and loops in a test can hide bugs. Keep tests straight-line.
- **Flaky tests** that depend on time, order or the network. Fix or delete them: a test nobody trusts is worse than none.
- **No assertion at all.** A test that only calls the method passes even when the result is wrong.

<Quiz :questions="quiz" />

**Next:** [Mocks & test doubles →](/en/testing/mocks-and-test-doubles)
