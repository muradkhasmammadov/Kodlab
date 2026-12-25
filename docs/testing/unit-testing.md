# xUnit ilə unit testing

<div class="tldr">
<b>Bir cümlədə</b> Unit test kodunuzun bir parçasını məlum girişlərlə işə salan və nəticənin gözlənildiyi kimi olduğunu <b>təsdiqləyən</b> (assert) kiçik method-dur. Beləcə test runner hər dəfə nəyisə variable-da yüzlərlə davranışı saniyələr ərzində yoxlaya bilir.
</div>

Testlər olmadan hər dəyişiklik qumardır: bunu düzəltmək onu sındırdımı? Testlərlə kodu inamla dəyişirsiniz, çünki qırmızı test bunu saniyələr ərzində sizə deyir. Testlər həm də **canlı sənəddir**: class-ın necə istifadə olunmalı olduğunu dəqiq göstərir.

## Real bənzətmə

<div class="analogy">

Unit testlər **pilotun hər uçuşdan əvvəl keçdiyi yoxlama siyahısına** bənzəyir. Hər bənd kiçik və sürətlidir: qanadçıqlar hərəkət edir, yanacaq düzgündür, işıqlar işləyir. Heç kim "dünən işləyirdi" deyə onu buraxmır. Onu hər dəfə keçmək dəyişən o bir şeyi tutur.

Arrange, Act, Assert (Hazırla, İcra et, Yoxla) hər bəndin reseptidir: vəziyyəti **hazırla**, işi **gör**, nə baş verdiyini **yoxla**.

</div>

## İzlə: qırmızı, yaşıl, refaktor

<script setup>
const stages = [
  { title: 'Qırmızı', text: 'Hələ mövcud olmayan davranış üçün test yazın. Onu işə salın və <b>uğursuz olmasına</b> baxın. Bu, testin həqiqətən problemi aşkarlaya bildiyini sübut edir.', sample: '[Fact]\npublic void Discount_is_10_percent_over_100()\n{\n    var total = Pricing.ApplyDiscount(200m);\n    Assert.Equal(180m, total);   // uğursuz: method 200 qaytarır\n}' },
  { title: 'Yaşıl', text: 'Testi keçirən <b>ən sadə</b> kodu yazın. Hələ onu bəzəməyin.', sample: 'public static decimal ApplyDiscount(decimal total)\n    => total > 100 ? total * 0.9m : total;' },
  { title: 'Refaktor', text: 'Test təhlükəsizlik toru olduqca adları və quruluşu səliqəyə salın. Yenidən işə salın: hələ yaşıldırsa, heç nəyi sındırmamısınız.', sample: 'const decimal Threshold = 100m, Rate = 0.10m;\npublic static decimal ApplyDiscount(decimal total)\n    => total > Threshold ? total * (1 - Rate) : total;' },
  { title: 'Sərhəd halları', text: 'Sərhədlər üçün testlər əlavə edin: tam 100, sıfır, mənfi dəyərlər. Səhvlər kənarlarda yaşayır.', sample: '[Theory]\n[InlineData(100, 100)]\n[InlineData(200, 180)]\n[InlineData(0, 0)]' },
  { title: 'Həmişə işə sal', text: 'Testlər CI-da hər build-də və hər pull request-də işləyir. Uğursuz test birləşdirməni bloklayır, ona görə səhv heç vaxt istifadəçilərə səssizcə çatmır.', sample: 'dotnet test\nPassed! Failed: 0, Passed: 42, Total: 42' }
]

// Memory animation
const memTitle = 'Hər test təzə object alır'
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
  { line: 6, badge: 'test 1', text: 'Hər test üçün xUnit test class-ının <b>yeni object-ini</b> yaradır. Field initializer yenidən işləyir, ona görə təzə <code>Cart</code> alırıq.', stack: yT('Add_increases_count', '#1'), heap: yC1('0'), output: [] },
  { line: 8, text: 'Test öz <code>Cart</code>-ını dəyişir: Count 1 olur.', stack: yT('Add_increases_count', '#1'), heap: yC1('1'), output: [] },
  { line: 9, text: 'Assert keçir və test bitir. Bu object-lərə artıq ehtiyac yoxdur.', stack: yT('Add_increases_count', '#1'), heap: yC1('1'), output: ['passed  Add_increases_count'] },
  { line: 13, badge: 'test 2', text: 'Növbəti test <b>yeni</b> <code>CartTests</code> object-i alır. Əvvəlki testin dəyişdirdiyi Cart artıq garbage-dir, ona görə testlər bir-birinə təsir etmir.', stack: yT('New_cart_is_empty', '#3'), heap: [...yC1('1', true), ...yC2], output: ['passed  Add_increases_count'] },
  { line: 14, text: 'Count 0-dır və test keçir. Test-lər hansı ardıcıllıqla işləsə də nəticə eyni olur. Testlər arasında paylaşılan vəziyyət lazımdırsa, xUnit-də bunun üçün fixture var.', stack: yT('New_cart_is_empty', '#3'), heap: [...yC1('1', true), ...yC2], output: ['passed  Add_increases_count', 'passed  New_cart_is_empty'] }
]

const quiz = [
  { q: 'Yaxşı qurulmuş testin üç hissəsi hansılardır?', options: ['Setup, Teardown, Report', 'Arrange, Act, Assert', 'Given, Then, Else', 'Build, Run, Deploy'], answer: 1, why: 'Girişləri hazırla (Arrange), test olunan kodu çağır (Act), nəticəni yoxla (Assert).' },
  { q: 'xUnit-də <code>[Fact]</code> ilə <code>[Theory]</code> arasında fərq nədir?', options: ['Heç biri', 'Fact-ın parameter-i yoxdur; Theory hər məlumat sətri üçün bir dəfə işləyir', 'Theory daha yavaşdır', 'Fact-lar async kod üçündür'], answer: 1, why: 'InlineData və ya MemberData ilə Theory-lər eyni davranışı çoxlu girişlər üzrə yoxlayır.' },
  { q: 'Yaxşı unit test nə ETMƏMƏLİDİR?', options: ['Millisaniyələrdə işləmək', 'Real verilənlər bazasından, şəbəkədən və ya cari vaxtdan asılı olmaq', 'Təsviri adı olmaq', 'Bir davranışı yoxlamaq'], answer: 1, why: 'Xarici dependency-lər testləri yavaş və etibarsız edir. Onları test double-ları ilə əvəz edin və ya inteqrasiya testlərində əhatə edin.' },
  { q: 'Niyə yeni test əvvəlcə uğursuz olmalıdır?', options: ['Ənənədir', 'Həmişə keçmək əvəzinə testin səhvi tuta bildiyini sübut etmək üçün', 'Daha sürətlidir', 'xUnit tələb edir'], answer: 1, why: 'Heç vaxt uğursuz olmayan test yalançı inam verir. Onu bir dəfə qırmızı görmək həqiqətən nəyisə yoxladığını göstərir.' }
]
</script>

<FlowAnim title="Testlə idarə olunan dövrə" :stages="stages" />

## Yaddaşda nə baş verir

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Dərinə

### Hazırlıq

```bash
dotnet new xunit -o tests/Shop.Domain.Tests
dotnet add tests/Shop.Domain.Tests reference src/Shop.Domain
dotnet test
```

### Testin quruluşu

```csharp
public class CartTests
{
    [Fact]
    public void Adding_an_item_increases_the_total()
    {
        // Arrange (hazırla)
        var cart = new Cart();

        // Act (icra et)
        cart.Add(new Item("Book", 12.50m), quantity: 2);

        // Assert (yoxla)
        Assert.Equal(25.00m, cart.Total);
    }
}
```

- Test class-ı adi class-dır və hər `[Fact]` bir testdir.
- xUnit **hər test üçün class-ın yeni instance-ini** yaradır, ona görə testlər bir-birinə vəziyyət ötürə bilməz. Ortaq hazırlıq constructor-a yazılır.
- Testləri **davranışa** görə adlandırın: `Test1` yox, `Withdraw_more_than_balance_throws`.

### Məlumatla idarə olunan testlər

```csharp
[Theory]
[InlineData("", false)]
[InlineData("a@b.com", true)]
[InlineData("no-at-sign", false)]
public void Validates_email(string input, bool expected)
    => Assert.Equal(expected, EmailValidator.IsValid(input));
```

### Faydalı təsdiqləmələr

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

Bir çox komanda `cart.Total.ShouldBe(25m)` kimi mesajlar üçün axıcı təsdiqləmə library-si (Shouldly, AwesomeAssertions) əlavə edir.

### Yaxşı unit testi nə edir (FIRST)

| | |
|---|---|
| **F**ast (sürətli) | millisaniyələr, ona görə onları daim işə salırsınız |
| **I**solated (təcrid olunmuş) | ortaq vəziyyət yoxdur, istənilən ardıcıllıq, real I/O yoxdur |
| **R**epeatable (təkrarlana bilən) | hər dəfə eyni nəticə: saat, təsadüfilik və ya şəbəkə yoxdur |
| **S**elf-validating (özünü yoxlayan) | log-ları oxumadan özü keçir və ya uğursuz olur |
| **T**imely (vaxtında) | aylar sonra yox, kodla birlikdə yazılır |

### Vaxtdan asılı kodu test etmək

`DateTime.Now` testləri təkrarlana bilməz edir. Əvəzinə `TimeProvider` injection edin:

```csharp
public class Subscription(TimeProvider clock)
{
    public bool IsExpired(DateTimeOffset end) => clock.GetUtcNow() > end;
}

// test
var clock = new FakeTimeProvider(new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero));
Assert.True(new Subscription(clock).IsExpired(new DateTimeOffset(2025, 12, 31, 0, 0, 0, TimeSpan.Zero)));
```

### Əhatə (coverage)

`dotnet test --collect:"XPlat Code Coverage"` testlərinizin hansı sətirləri işlətdiyini göstərir. Əhatədən hədəf kimi yox, **test olunmamış field-ləri** tapmaq üçün istifadə edin: zəif təsdiqləmələrlə 100% əhatə az şey sübut edir.

## Tipik səhvlər

- **Reallaşdırma detallarını test etmək** (private method-lar, dəqiq çağırış ardıcıllıqları). Müşahidə olunan davranışı test edin ki, refaktor testləri sındırmasın.
- **Bir testdə bir neçə davranış.** Uğursuz olanda hansının sındığını bilmirsiniz. Hər test üçün uğursuzluğun bir səbəbi olsun.
- **Testlərdə məntiq.** Testdəki `if` və loop-lar səhvləri gizlədə bilər. Testləri düz xətli saxlayın.
- Vaxtdan, ardıcıllıqdan və ya şəbəkədən asılı olan **etibarsız (flaky) testlər**. Onları düzəldin və ya silin: heç kimin etibar etmədiyi test heç olmamasından pisdir.
- **Heç bir təsdiqləmə yoxdur.** Yalnız method-u çağıran test nəticə səhv olsa belə keçir.

<Quiz :questions="quiz" />

**Növbəti:** [Mock-lar və test double-lar →](/testing/mocks-and-test-doubles)
