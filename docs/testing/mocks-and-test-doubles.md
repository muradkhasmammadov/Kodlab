# Mock-lar və test əvəzediciləri

<div class="tldr">
<b>Bir cümlədə</b> <b>Test əvəzedicisi</b> (test double) testdə nəzarət etdiyiniz real asılılığın (verilənlər bazası, e-poçt, ödəniş şlüzü) yerini tutan obyektdir. Beləcə sinfinizi <b>təklikdə</b>, sürətlə və real həyatda yaratmaq çətin olan vəziyyətlərdə test edə bilərsiniz.
</div>

`CheckoutService` ödəniş şlüzündən, e-poçt göndəricisindən və repozitoriyadan istifadə edir. Unit testlərin real kartlardan pul çıxmasını və ya real məktublar göndərməsini istəmirsiniz. Bəs "şlüz vaxtı aşdı" halını necə test edərdiniz? Asılılıqları nəzarət etdiyiniz əvəzedicilərlə əvəz edin. Bu, yalnız sinif **interfeyslərdən** asılı olduğu və onları **asılılıq inyeksiyası** ilə aldığı üçün işləyir.

## Həyatdan bənzətmə

<div class="analogy">

Film çəkilişlərində **kaskadyorlardan** istifadə olunur. Səhnədə qəhrəman binadan tullanmalı olanda heç kim əsl aktyoru riskə atmır. Kamera bucağından düzgün görünən əvəzedici tullanır.

Test əvəzedicisi yalnız **sizin sinfinizin nöqteyi-nəzərindən** düzgün görünməlidir: eyni çağırışlara cavab verir, amma səhnənin (testin) tələb etdiyi hər şeyi edir. Uğurlu ola, uğursuz ola, vaxtı aşa və ya sadəcə nə soruşulduğunu yadda saxlaya bilər.

</div>

## İzlə: saxta şlüzlə test

<script setup>
const code = `// istehsal kodu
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
  { line: 9, badge: 'arrange', text: 'NSubstitute <code>IPaymentGateway</code> reallaşdıran <b>saxta obyekt</b> yaradır. Onun arxasında real heç nə baş vermir.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', type: 'IPaymentGateway', ref: '#1' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (saxta)', fields: [{ name: 'qaydalar', value: '(yoxdur)' }, { name: 'çağırışlar', value: '[]' }] }], output: [] },
  { line: 10, badge: 'stub', text: 'Onun cavabını <b>proqramlaşdırırıq</b>: 50 çıxmaq istənəndə <code>false</code> qaytar. Real "rədd"i istədiyin anda yaratmaq çətindir, saxta ilə isə bir sətirdir.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', type: 'IPaymentGateway', ref: '#1' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (saxta)', fields: [{ name: 'qaydalar', value: 'Charge(50) → false' }, { name: 'çağırışlar', value: '[]' }] }], output: [] },
  { line: 12, badge: 'act', text: 'Real <code>Checkout</code> saxtanı konstruktoru vasitəsilə alır. O, fərqi bilmir.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', ref: '#1' }] }, { frame: 'Checkout.Pay', vars: [{ name: 'amount', value: '50' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (saxta)', fields: [{ name: 'qaydalar', value: 'Charge(50) → false' }, { name: 'çağırışlar', value: '[]' }] }], output: [] },
  { line: 5, text: 'Saxta üzərində <code>Charge(50)</code> çağırılır. O, <code>false</code> cavab verir və <b>çağırışı qeyd edir</b>.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', ref: '#1' }] }, { frame: 'Checkout.Pay', vars: [{ name: 'amount', value: '50' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (saxta)', fields: [{ name: 'qaydalar', value: 'Charge(50) → false' }, { name: 'çağırışlar', value: '[Charge(50)]' }] }], output: [] },
  { line: 14, badge: 'vəziyyəti yoxla', text: '<b>Nəticəni</b> yoxlayırıq: kodumuz imtinanı "declined"-ə çevirdi. Bu, əsas təsdiqləmədir.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', ref: '#1' }, { name: 'result', value: '"declined"' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (saxta)', fields: [{ name: 'qaydalar', value: 'Charge(50) → false' }, { name: 'çağırışlar', value: '[Charge(50)]' }] }], output: ['PASS: result is "declined"'] },
  { line: 15, badge: 'qarşılıqlı əlaqəni yoxla', text: '<b>Qarşılıqlı əlaqəni</b> də yoxlaya bilərik: Charge düz bir dəfə 50 ilə çağırılıb. Bundan az-az, vacib çağırışlar üçün (pul çıxmaq, məktub göndərmək) istifadə edin.', stack: [{ frame: 'Test', vars: [{ name: 'gateway', ref: '#1' }, { name: 'result', value: '"declined"' }] }], heap: [{ id: '#1', type: 'IPaymentGateway (saxta)', fields: [{ name: 'qaydalar', value: 'Charge(50) → false' }, { name: 'çağırışlar', value: '[Charge(50)]' }] }], output: ['PASS: result is "declined"', 'PASS: Charge(50) received once'] }
]

const quiz = [
  { q: '<b>Stub</b> nədir?', options: ['Yoxlama üçün çağırışları qeyd edən əvəzedici', 'Hazır cavablar qaytaran əvəzedici', 'Real verilənlər bazası', 'Boş test'], answer: 1, why: 'Stub-lar cavab verir ("false qaytar"). Mock-lar çağırışları yoxlamaq üçün istifadə olunur. Fake-lər isə işləyən yüngül reallaşdırmalardır.' },
  { q: 'Metodun içində <code>new</code> ilə yaradılan asılılığı niyə asanlıqla əvəz etmək olmur?', options: ['Olur, həmişə', 'Konkret tipə sinif özü qərar verir, ona görə əvəzedicini inyeksiya etmək üçün "tikiş yeri" yoxdur', 'new yavaşdır', 'Mock-lar yalnız struct-larda işləyir'], answer: 1, why: 'Tikiş yeri yaratmaq üçün asılılığı konstruktorda interfeys kimi qəbul edin.' },
  { q: 'Çoxlu testdə repozitoriya üçün adətən ən yaxşı əvəzedici hansıdır?', options: ['Onlarla quraşdırması olan sərt mock', 'Yaddaşda işləyən saxta reallaşdırma', 'İstehsaldakı verilənlər bazası', 'Heç bir əvəzedici'], answer: 1, why: 'Sadə yaddaşdaxili fake real kimi davranır və quraşdırmaları hər yerdə təkrarlamadan testləri oxunaqlı saxlayır.' },
  { q: 'Test 6 daxili çağırışın dəqiq ardıcıllığını yoxlayır. Zərərsiz refaktordan sonra nə baş verir?', options: ['Yenə keçir', 'Davranış dəyişməsə də çox güman ki, sınır: kövrək test', 'Daha sürətli işləyir', 'Heç nə'], answer: 1, why: 'Həddən artıq dəqiqləşdirilmiş qarşılıqlı əlaqə testləri reallaşdırmaya bağlıdır. Nəticələri təsdiqləməyə üstünlük verin.' }
]
</script>

<Stepper title="Ödəniş şlüzünün əvəzedicisi" :code="code" :steps="steps" />

## Dərinə

### Test əvəzedicilərinin ailəsi

| Əvəzedici | Nə edir | Nümunə |
|---|---|---|
| **Dummy** | ötürülür, amma heç vaxt istifadə olunmur | konstruktoru razı salmaq üçün `null!` və ya boş obyekt |
| **Stub** | əvvəlcədən təyin olunmuş cavablar qaytarır | "`GetPrice()` 10 qaytarır" |
| **Fake** | işləyən, sadələşdirilmiş reallaşdırma | `Dictionary` istifadə edən yaddaşdaxili repozitoriya |
| **Spy** | çağırışları qeyd edir ki, onlara baxa biləsiniz | `Sent` siyahısı olan saxta e-poçt göndəricisi |
| **Mock** | gözləntilərlə əvvəlcədən proqramlaşdırılır və yoxlanılır | "`Charge(50)` bir dəfə çağırılmalıdır" |

İnsanlar çox vaxt bunların hamısını "mock" adlandırır. Vacib olan fərq budur: **nəticələri** (stub-lar və fake-lər), yoxsa **qarşılıqlı əlaqələri** (mock-lar və spy-lar) yoxlayırsınız?

### Əl ilə yazılmış fake-lər

Çox vaxt ən aydın seçimdir, kitabxana lazım deyil:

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

### Mock kitabxanaları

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

Hər iki kitabxana əvəzedicini icra zamanı interfeysdən yaradır. Hər kod bazası üçün birini seçin və ardıcıl istifadə edin.

### Çətin halları test etmək

Əvəzedicilər nadir vəziyyətləri test etməyi asanlaşdırır:

```csharp
gateway.Charge(Arg.Any<decimal>()).Throws(new HttpRequestException());   // şəbəkə nasazlığı
clock.Advance(TimeSpan.FromDays(31));                                    // bir ay keçir (FakeTimeProvider)
repo.FindAsync(42).Returns((Order?)null);                                // tapılmadı
```

### Nəyi mock etməməli

- **Dəyər obyektlərini və sadə tipləri** (`Money`, `DateOnly`, record-lar). Sadəcə realını istifadə edin.
- **Test olunan sinfin özünü.**
- **Sahibi olmadığınız tipləri**, məsələn, `HttpClient` və ya `DbContext`-i birbaşa. Onları öz interfeysinizin arxasına bükün və ya inteqrasiya testləri ilə yoxlayın.
- **Hər şeyi.** Testə on mock lazımdırsa, sinfin həddən artıq çox asılılığı var.

## Tipik səhvlər

- **Reallaşdırmanı əks etdirən mock-ağır testlər.** Hər refaktorda sınırlar və az şey sübut edirlər. Nəticələri təsdiqləyin.
- **Konkret sinifləri mock etmək.** Kitabxanaların çoxu yalnız `virtual` üzvləri override edə bilir. İnterfeyslərdən asılı olun.
- **Qaytarılan dəyəri təyin etməyi unutmaq.** Mock-lar standart dəyərlər (`null`, `0`, `false`) qaytarır və bu, testin yanlış səbəbdən keçməsinə səbəb ola bilər.
- **Kodunuz əvəzinə mock-u test etmək**, məsələn, stub-un ona dediyinizi qaytardığını təsdiqləmək.
- **Heç bir inteqrasiya testinin olmaması**, nəticədə real verilənlər bazası sorğusu heç vaxt həqiqətən yoxlanılmır.

<Quiz :questions="quiz" />

**Növbəti:** [İnteqrasiya testləri →](/testing/integration-tests)
