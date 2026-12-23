# Encapsulation və property-lər

<div class="tldr">
<b>Bir cümlədə</b> Encapsulation o deməkdir ki, object <b>məlumatını gizlədir</b> və xarici dünyaya onu yalnız <b>özünün nəzarət etdiyi member-lər</b> vasitəsilə dəyişməyə icazə verir, ona görə heç vaxt yanlış vəziyyətə düşmür.
</div>

Hər field public olsa, istənilən yerdəki istənilən kod bank balansını `-1 000 000`, yaşı isə `-5` edə bilər. Encapsulation object-i öz qaydalarının sahibi edir. C#-da bunun əsas aləti **property-dir** (property).

## Həyatdan bənzətmə

<div class="analogy">

**Bankomatı** düşünün. Maşını açıb seyfdən pul götürə bilməzsiniz. **Düymələrdən və ekrandan** (public member-lər) istifadə edirsiniz və maşın hər request-i yoxlayır: PIN düzdürmü, kifayət qədər pul varmı, məbləğ 10-a bölünürmü? Seyf (private field-lər) gizlidir və ora yeganə yol bankın yazdığı qaydalardan keçir.

</div>

## İzlə: field-i qoruyan property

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
  { line: 17, text: 'Yeni Account. Onun <code>_balance</code> field-i <b>private</b>-dir: class-dan kənardakı kod onu heç görə də bilmir.', stack: m(), heap: A('0'), output: [] },
  { line: 18, text: 'Pul əlavə etməyin yeganə yolu <code>Deposit</code>-dir. Balans 100 olur.', stack: m(), heap: A('100'), output: [] },
  { line: 9, badge: '30 <= 100 → ok', text: '<code>Withdraw(30)</code> əvvəlcə <b>qaydanı yoxlayır</b>: məbləğ müsbətdir və balansdan çox deyil. Yoxlama keçir.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '30' }] }), heap: A('100'), output: [] },
  { line: 11, text: 'Field yalnız yoxlamadan sonra dəyişir: 100 → <b>70</b>.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '30' }] }), heap: A('70'), output: [] },
  { line: 9, badge: '500 > 70 → rədd', text: '<code>Withdraw(500)</code> qaydanı pozur, ona görə method field-ə toxunmazdan əvvəl <b>exception atır</b>.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '500' }] }), heap: A('70'), output: [] },
  { line: 10, text: 'Balans hələ də <b>70</b>-dir. Object özünü qorudu: class-dan kənarda onu mənfi edə biləcək bir sətir kod belə yoxdur.', stack: m(), heap: A('70'), output: ['Unhandled exception: Not allowed'] }
]

const quiz = [
  { q: '<code>public string Name { get; private set; }</code> nə deməkdir?', options: ['Hər kəs Name-i oxuya və yaza bilər', 'Hər kəs Name-i oxuya bilər, yalnız class onu dəyişə bilər', 'Yalnız class Name-i oxuya bilər', 'Name heç vaxt dəyişə bilməz'], answer: 1, why: '<code>get</code> public-dir, <code>set</code> isə class üçün private-dir.' },
  { q: '<code>init</code> ilə <code>set</code> arasında fərq nədir?', options: ['Fərq yoxdur', '<code>init</code> yalnız object yaradılarkən istifadə oluna bilər', '<code>init</code> daha sürətlidir', '<code>init</code> static property-lər üçündür'], answer: 1, why: '<code>init</code> təyini constructor-da və ya object inisializatorunda icazə verir, sonra isə heç vaxt.' },
  { q: 'Niyə public field əvəzinə property açmalı?', options: ['Property-lər az yaddaş istifadə edir', 'Sonradan çağıranları sındırmadan yoxlama və ya məntiq əlavə edə bilərsiniz', 'Field-lər string ola bilməz', 'Compiler property tələb edir'], answer: 1, why: 'Property field-ə bənzəyən sintaksisin arxasındakı bir cüt method-dur, ona görə nəzarət class-da qalır və reallaşdırmanı istədiyiniz kimi dəyişə bilərsiniz.' },
  { q: 'Class <code>public List&lt;Item&gt; Items { get; }</code> açır. Siyahı qorunurmu?', options: ['Bəli, setter yoxdur', 'Xeyr: çağıranlar yenə də <code>Items.Add</code> və ya <code>Items.Clear()</code> çağıra bilər', 'Bəli, siyahılar immutable-dır', 'Yalnız Release build-ində'], answer: 1, why: 'Setter olmaması yalnız siyahının əvəzlənməsini dayandırır. Siyahı object-inin özü dəyişkən qalır. Bunun əvəzinə <code>IReadOnlyList&lt;Item&gt;</code> açın.' }
]
</script>

<Stepper title="Object öz qaydalarını tətbiq edir" :code="code" :steps="steps" />

## Dərinə

### Giriş modifikatorları

| Modifikator | Kim istifadə edə bilər |
|---|---|
| `public` | hər kəs |
| `private` | yalnız eyni class-dakı kod (member-lər üçün standart) |
| `protected` | class və ondan törəyən class-lar |
| `internal` | eyni layihədəki (assembly) istənilən kod. Class-lar üçün standartdır |
| `protected internal` | eyni layihə **və ya** derived class-lar |
| `private protected` | **eyni layihədəki** derived class-lar |

Əsas qayda: `private` ilə başlayın və yalnız çağıranlara həqiqətən lazım olanı açın.

### Property-lər əslində maskalanmış method-lardır

```csharp
private int _age;
public int Age
{
    get => _age;
    set
    {
        if (value < 0) throw new ArgumentOutOfRangeException(nameof(value));
        _age = value;         // 'value' çağıranın təyin etdiyi dəyərdir
    }
}
```

`person.Age = 5` əslində `set_Age(5)` çağırır. Elə buna görə sonradan bir dənə də çağıranı dəyişmədən yoxlama əlavə edə bilərsiniz.

### Qısa formalar

```csharp
public string Name { get; set; }             // avto-xassə: field-i compiler yaradır
public string Id { get; } = Guid.NewGuid().ToString();  // qurulmadan sonra yalnız oxunur
public string Email { get; init; }           // yalnız object yaradılarkən təyin olunur
public required string Title { get; init; }  // yaradan mütləq təyin etməlidir (C# 11)
public int Count { get; private set; }       // public oxu, private yazı
public string Display => $"{Name} ({Age})";  // hesablanan, ümumiyyətlə field-i yoxdur
```

C# 13/14 `field` keyword-ü əlavə edir, beləliklə, field-i özünüz elan etmədən məntiq əlavə edə bilərsiniz:

```csharp
public string Name { get; set => field = value.Trim(); }
```

### İnvariantlar

**İnvariant** object üçün həmişə doğru olmalı qaydadır: "balans heç vaxt mənfi deyil", "sifarişdə ən azı bir sətir var". Encapsulation invariantları təmin etmək üçün mövcuddur. Onları constructor-da və vəziyyəti dəyişən hər method-da yoxlayın, proqramın qalan hissəsi isə onlar barədə heç düşünməli olmayacaq.

### Soruşma, de

Məlumatı çıxarıb, kənarda qərar verib və geri qoymaq əvəzinə:

```csharp
if (account.Balance >= price) account.Balance -= price;   // məntiq kənara sızır
```

işi object-in özündən istəyin:

```csharp
account.Withdraw(price);                                  // qayda bir yerdə yaşayır
```

## Tipik səhvlər

- **Hər şeydə public setter.** Standart olaraq `{ get; set; }` yazmaq encapsulation-ı atmaq deməkdir. Özünüzdən soruşun: çağıranlar bunu həqiqətən dəyişə bilməlidirmi?
- **Dəyişkən collection-ları sızdırmaq.** Private `List<T>`-ni yox, `IReadOnlyList<T>` və ya surət qaytarın.
- **Yoxlamanın səhv yerdə olması.** Hər çağıranda yox, setter-də və ya constructor-da yoxlayın.
- **Gözlənilməz yan təsirləri olan property-lər.** Getter ucuz olmalı və vəziyyəti dəyişməməlidir. Yavaş iş və ya dəyişikliklər method-a aiddir.
- **Özünü çağıran property:** `public int Age { get => Age; }` `StackOverflowException`-a qədər recursion edir. Arxa field-dən istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [Inheritance və polymorphism →](/oop/inheritance-polymorphism)
