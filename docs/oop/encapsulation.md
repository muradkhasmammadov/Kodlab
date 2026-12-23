# İnkapsulyasiya və xassələr

<div class="tldr">
<b>Bir cümlədə</b> İnkapsulyasiya o deməkdir ki, obyekt <b>məlumatını gizlədir</b> və xarici dünyaya onu yalnız <b>özünün nəzarət etdiyi üzvlər</b> vasitəsilə dəyişməyə icazə verir, ona görə heç vaxt yanlış vəziyyətə düşmür.
</div>

Hər sahə public olsa, istənilən yerdəki istənilən kod bank balansını `-1 000 000`, yaşı isə `-5` edə bilər. İnkapsulyasiya obyekti öz qaydalarının sahibi edir. C#-da bunun əsas aləti **xassədir** (property).

## Həyatdan bənzətmə

<div class="analogy">

**Bankomatı** düşünün. Maşını açıb seyfdən pul götürə bilməzsiniz. **Düymələrdən və ekrandan** (public üzvlər) istifadə edirsiniz və maşın hər sorğunu yoxlayır: PIN düzdürmü, kifayət qədər pul varmı, məbləğ 10-a bölünürmü? Seyf (private sahələr) gizlidir və ora yeganə yol bankın yazdığı qaydalardan keçir.

</div>

## İzlə: sahəni qoruyan xassə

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
  { line: 17, text: 'Yeni Account. Onun <code>_balance</code> sahəsi <b>private</b>-dir: sinifdən kənardakı kod onu heç görə də bilmir.', stack: m(), heap: A('0'), output: [] },
  { line: 18, text: 'Pul əlavə etməyin yeganə yolu <code>Deposit</code>-dir. Balans 100 olur.', stack: m(), heap: A('100'), output: [] },
  { line: 9, badge: '30 <= 100 → ok', text: '<code>Withdraw(30)</code> əvvəlcə <b>qaydanı yoxlayır</b>: məbləğ müsbətdir və balansdan çox deyil. Yoxlama keçir.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '30' }] }), heap: A('100'), output: [] },
  { line: 11, text: 'Sahə yalnız yoxlamadan sonra dəyişir: 100 → <b>70</b>.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '30' }] }), heap: A('70'), output: [] },
  { line: 9, badge: '500 > 70 → rədd', text: '<code>Withdraw(500)</code> qaydanı pozur, ona görə metod sahəyə toxunmazdan əvvəl <b>istisna atır</b>.', stack: m({ frame: 'Withdraw', vars: [{ name: 'this', ref: '#1' }, { name: 'amount', value: '500' }] }), heap: A('70'), output: [] },
  { line: 10, text: 'Balans hələ də <b>70</b>-dir. Obyekt özünü qorudu: sinifdən kənarda onu mənfi edə biləcək bir sətir kod belə yoxdur.', stack: m(), heap: A('70'), output: ['Unhandled exception: Not allowed'] }
]

const quiz = [
  { q: '<code>public string Name { get; private set; }</code> nə deməkdir?', options: ['Hər kəs Name-i oxuya və yaza bilər', 'Hər kəs Name-i oxuya bilər, yalnız sinif onu dəyişə bilər', 'Yalnız sinif Name-i oxuya bilər', 'Name heç vaxt dəyişə bilməz'], answer: 1, why: '<code>get</code> public-dir, <code>set</code> isə sinif üçün private-dir.' },
  { q: '<code>init</code> ilə <code>set</code> arasında fərq nədir?', options: ['Fərq yoxdur', '<code>init</code> yalnız obyekt yaradılarkən istifadə oluna bilər', '<code>init</code> daha sürətlidir', '<code>init</code> statik xassələr üçündür'], answer: 1, why: '<code>init</code> təyini konstruktorda və ya obyekt inisializatorunda icazə verir, sonra isə heç vaxt.' },
  { q: 'Niyə public sahə əvəzinə xassə açmalı?', options: ['Xassələr az yaddaş istifadə edir', 'Sonradan çağıranları sındırmadan yoxlama və ya məntiq əlavə edə bilərsiniz', 'Sahələr sətir ola bilməz', 'Kompilyator xassə tələb edir'], answer: 1, why: 'Xassə sahəyə bənzəyən sintaksisin arxasındakı bir cüt metoddur, ona görə nəzarət sinifdə qalır və reallaşdırmanı istədiyiniz kimi dəyişə bilərsiniz.' },
  { q: 'Sinif <code>public List&lt;Item&gt; Items { get; }</code> açır. Siyahı qorunurmu?', options: ['Bəli, setter yoxdur', 'Xeyr: çağıranlar yenə də <code>Items.Add</code> və ya <code>Items.Clear()</code> çağıra bilər', 'Bəli, siyahılar dəyişməzdir', 'Yalnız Release qurulmasında'], answer: 1, why: 'Setter olmaması yalnız siyahının əvəzlənməsini dayandırır. Siyahı obyektinin özü dəyişkən qalır. Bunun əvəzinə <code>IReadOnlyList&lt;Item&gt;</code> açın.' }
]
</script>

<Stepper title="Obyekt öz qaydalarını tətbiq edir" :code="code" :steps="steps" />

## Dərinə

### Giriş modifikatorları

| Modifikator | Kim istifadə edə bilər |
|---|---|
| `public` | hər kəs |
| `private` | yalnız eyni sinifdəki kod (üzvlər üçün standart) |
| `protected` | sinif və ondan törəyən siniflər |
| `internal` | eyni layihədəki (assembly) istənilən kod. Siniflər üçün standartdır |
| `protected internal` | eyni layihə **və ya** törəmə siniflər |
| `private protected` | **eyni layihədəki** törəmə siniflər |

Əsas qayda: `private` ilə başlayın və yalnız çağıranlara həqiqətən lazım olanı açın.

### Xassələr əslində maskalanmış metodlardır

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
public string Name { get; set; }             // avto-xassə: sahəni kompilyator yaradır
public string Id { get; } = Guid.NewGuid().ToString();  // qurulmadan sonra yalnız oxunur
public string Email { get; init; }           // yalnız obyekt yaradılarkən təyin olunur
public required string Title { get; init; }  // yaradan mütləq təyin etməlidir (C# 11)
public int Count { get; private set; }       // public oxu, private yazı
public string Display => $"{Name} ({Age})";  // hesablanan, ümumiyyətlə sahəsi yoxdur
```

C# 13/14 `field` açar sözünü əlavə edir, beləliklə, sahəni özünüz elan etmədən məntiq əlavə edə bilərsiniz:

```csharp
public string Name { get; set => field = value.Trim(); }
```

### İnvariantlar

**İnvariant** obyekt üçün həmişə doğru olmalı qaydadır: "balans heç vaxt mənfi deyil", "sifarişdə ən azı bir sətir var". İnkapsulyasiya invariantları təmin etmək üçün mövcuddur. Onları konstruktorda və vəziyyəti dəyişən hər metodda yoxlayın, proqramın qalan hissəsi isə onlar barədə heç düşünməli olmayacaq.

### Soruşma, de

Məlumatı çıxarıb, kənarda qərar verib və geri qoymaq əvəzinə:

```csharp
if (account.Balance >= price) account.Balance -= price;   // məntiq kənara sızır
```

işi obyektin özündən istəyin:

```csharp
account.Withdraw(price);                                  // qayda bir yerdə yaşayır
```

## Tipik səhvlər

- **Hər şeydə public setter.** Standart olaraq `{ get; set; }` yazmaq inkapsulyasiyanı atmaq deməkdir. Özünüzdən soruşun: çağıranlar bunu həqiqətən dəyişə bilməlidirmi?
- **Dəyişkən kolleksiyaları sızdırmaq.** Private `List<T>`-ni yox, `IReadOnlyList<T>` və ya surət qaytarın.
- **Yoxlamanın səhv yerdə olması.** Hər çağıranda yox, setter-də və ya konstruktorda yoxlayın.
- **Gözlənilməz yan təsirləri olan xassələr.** Getter ucuz olmalı və vəziyyəti dəyişməməlidir. Yavaş iş və ya dəyişikliklər metoda aiddir.
- **Özünü çağıran xassə:** `public int Age { get => Age; }` `StackOverflowException`-a qədər rekursiya edir. Arxa sahədən istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [Varislik və polimorfizm →](/oop/inheritance-polymorphism)
