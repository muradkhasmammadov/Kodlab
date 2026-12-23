# Siniflər və obyektlər

<div class="tldr">
<b>Bir cümlədə</b> <b>Sinif</b> bir şeyin hansı məlumata malik olduğunu və nə edə bildiyini təsvir edən layihədir; <b>obyekt</b> isə həmin layihədən <code>new</code> ilə qurulmuş, heap-də yaşayan konkret bir şeydir.
</div>

İndiyə qədər proqramlarımız `int` və `string` kimi daxili tiplərdən istifadə edirdi. Real proqramlar isə **müştərilər, sifarişlər, hesab-fakturalar, oyunçular** haqqında danışır. Siniflər **məlumatı** (sahələr və xassələr) **davranışla** (metodlar) birləşdirən öz tiplərinizi yaratmağa imkan verir.

## Həyatdan bənzətmə

<div class="analogy">

Sinif evin **memarlıq planıdır**: orada 3 otaq, bir qapı və bir rəng olduğu yazılıb. Planın içində yaşamaq olmur. Obyekt isə plana əsasən tikilmiş **real evdir**. Bir plandan bütöv bir küçə ev tikmək olar: hər birinin öz rəngi, öz mebeli var, amma planlaşdırma eynidir.

`new` **tikinti briqadasıdır**, **konstruktor** isə onların ilk gün əməl etdiyi yoxlama siyahısıdır.

</div>

## İzlə: iki obyekt qurmaq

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
  { line: 1, text: '<code>class</code> sadəcə <b>təsvirdir</b>. Yaddaşda hələ heç nə yoxdur: heç bir Dog qurulmayıb.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 15, badge: 'new', text: '<code>new Dog("Rex", 3)</code> <b>heap</b>-də bir Dog üçün yer ayırır (sahələr standart dəyərlərlə başlayır: <code>null</code> və <code>0</code>), sonra <b>konstruktoru</b> işə salır.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Dog', vars: [{ name: 'this', ref: '#1' }, { name: 'name', value: '"Rex"' }, { name: 'age', value: '3' }] }], heap: [{ id: '#1', type: 'Dog', fields: [{ name: 'Name', value: 'null' }, { name: 'Age', value: '0' }] }], output: [] },
  { line: 9, text: 'Konstruktor parametrlərini obyektin sahələrinə kopyalayır. <code>this</code> "qurulan obyekt" mənasını verən gizli parametrdir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Dog', vars: [{ name: 'this', ref: '#1' }, { name: 'name', value: '"Rex"' }, { name: 'age', value: '3' }] }], heap: [rex('3')], output: [] },
  { line: 15, text: 'Konstruktor qayıdır və <code>rex</code> hazır obyektə <b>istinad</b> alır.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }] }], heap: [rex('3')], output: [] },
  { line: 16, text: 'Eyni layihə, <b>ikinci obyekt</b>. Luna-nın <b>öz</b> Name və Age sahələri var.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }], heap: [rex('3'), luna], output: [] },
  { line: 12, badge: 'metod', text: '<code>rex.Birthday()</code> metodu <b>Rex üzərində</b> işə salır: içəridə <code>this</code> #1-dir, ona görə yalnız Rex-in Age-i dəyişir.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }, { frame: 'Birthday', vars: [{ name: 'this', ref: '#1' }] }], heap: [rex('4'), luna], output: [] },
  { line: 18, text: 'Rex 4, Luna isə hələ 1 yaşındadır. Hər obyekt öz vəziyyətini saxlayır.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }], heap: [rex('4'), luna], output: ['Rex 4, Luna 1'] }
]

const quiz = [
  { q: '<code>new</code> nə edir?', options: ['Sinif elan edir', 'Obyekt ayırır və konstruktorunu işə salır', 'Mövcud obyekti kopyalayır', 'Stekdə dəyişən yaradır'], answer: 1, why: '<code>new</code> obyekt üçün heap-də yaddaş ayırır, konstruktoru işə salır və sizə ona istinad verir.' },
  { q: 'Nümunə metodunun içində <code>this</code> nədir?', options: ['Sinif', 'Metodun çağırıldığı obyekt', 'Əvvəlki yaradılmış obyekt', 'Çağıran metod'], answer: 1, why: '<code>rex.Birthday()</code> rex-i <code>this</code> kimi ötürür, ona görə metod məhz həmin obyektlə işləyir.' },
  { q: '<code>Dog(string name)</code> konstruktoru yazırsınız. Hələ də <code>new Dog()</code> çağıra bilərsinizmi?', options: ['Bəli, həmişə', 'Xeyr: istənilən konstruktor yazan kimi standart konstruktor yox olur', 'Yalnız <code>static</code> ilə', 'Yalnız struct-da'], answer: 1, why: 'C# parametrsiz konstruktoru yalnız siz heç bir konstruktor yazmayanda yaradır. Hər ikisi lazımdırsa, onu özünüz əlavə edin.' },
  { q: '<code>Dog d;</code> (sahə, təyin olunmayıb), sonra <code>d.Bark();</code> Nə baş verir?', options: ['Standart Dog hürür', 'Kompilyasiya xətası', '<code>NullReferenceException</code>', 'Heç nə'], answer: 2, why: 'Sinif tipli sahə standart olaraq <code>null</code>-dur, yəni "obyekt yoxdur". Onun üzərində metod çağırmaq istisna atır. (Lokal dəyişən olsaydı, kompilyator buna yol verməzdi.)' }
]
</script>

<Stepper title="Bir sinif, iki obyekt" :code="code" :steps="steps" />

## Dərinə

### Sinfin üzvləri

```csharp
public class BankAccount
{
    // sahə: xam məlumat, adətən private
    private decimal _balance;

    // xassə: məlumata nəzarətli giriş
    public string Owner { get; }

    // konstruktor: obyekt yaradılanda bir dəfə işləyir
    public BankAccount(string owner) => Owner = owner;

    // metod: davranış
    public void Deposit(decimal amount) => _balance += amount;

    // statik üzv: hər hansı obyektə yox, sinfin özünə aiddir
    public static int Created;
}
```

### Konstruktorlar

- Konstruktorun adı **sinfin adı ilə eynidir** və onun **qaytarılan tipi yoxdur**.
- Bir neçəsi ola bilər (yükləmə), biri digərini `: this(...)` ilə çağıra bilər:

```csharp
public Dog(string name) : this(name, 0) { }   // əsas konstruktoru təkrar istifadə et
```

- **Əsas konstruktorlar** (C# 12) parametrləri birbaşa sinfin üzərinə yazır:

```csharp
public class Dog(string name, int age)
{
    public string Name { get; } = name;
    public int Age { get; private set; } = age;
}
```

### Obyekt inisializatorları

Tipin təyin oluna bilən xassələri varsa, onları qurulmadan dərhal sonra təyin edə bilərsiniz:

```csharp
var p = new Person { Name = "Ada", Age = 36 };
var q = new Person();        // hədəf tipli: Person q = new();
```

### Kimlik və bərabərlik

Eyni məlumatlı iki obyekt yenə də **iki ayrı obyektdir**:

```csharp
var a = new Dog("Rex", 3);
var b = new Dog("Rex", 3);
Console.WriteLine(a == b);   // False: eyni plan üzrə iki ayrı ev
```

Siniflərdə `==` sinif onu yenidən təyin etməyibsə, **istinadları** müqayisə edir. "Məlumat bərabərdirsə, bərabərdir" istəyirsinizsə, `record` istifadə edin (bax: [Record-lar, struct-lar və enum-lar](/oop/records-structs-enums)).

### Adlandırma qaydaları

Siniflər, metodlar və xassələr üçün `PascalCase`; parametrlər və lokal dəyişənlər üçün `camelCase`; private sahələr üçün `_camelCase`. Hər faylda bir public sinif və fayl onun adını daşıyır.

## Tipik səhvlər

- **Obyekti yaratmadan istifadə etmək.** `Dog d = null; d.Name = "x";` `NullReferenceException` atır. `new`-un işlədiyinə əmin olun.
- **Hər yerdə public sahələr.** Hər kəs `Age = -5` təyin edə bilər. Xassələrdən istifadə edin və yoxlayın (növbəti dərs).
- **Nəhəng "hər şeyi bilən" siniflər.** Sinif on bir-biri ilə əlaqəsiz iş görürsə, onu bölün. Sinfin bir aydın vəzifəsi olmalıdır.
- **Sinfi obyektlə qarışdırmaq.** `Name` `static` deyilsə, `Dog.Name` mənasızdır. Konkret it lazımdır: `rex.Name`.
- **Adi siniflərdə `==`-dən məzmunu müqayisə etməsini gözləmək.**

<Quiz :questions="quiz" />

**Növbəti:** [İnkapsulyasiya və xassələr →](/oop/encapsulation)
