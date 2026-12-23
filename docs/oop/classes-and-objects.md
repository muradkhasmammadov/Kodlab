# Class-lar və object-lər

<div class="tldr">
<b>Bir cümlədə</b> <b>Class</b> bir şeyin hansı məlumata malik olduğunu və nə edə bildiyini təsvir edən layihədir; <b>object</b> isə həmin layihədən <code>new</code> ilə qurulmuş, heap-də yaşayan konkret bir şeydir.
</div>

İndiyə qədər proqramlarımız `int` və `string` kimi daxili tiplərdən istifadə edirdi. Real proqramlar isə **müştərilər, sifarişlər, hesab-fakturalar, oyunçular** haqqında danışır. Class-lar **məlumatı** (field-lər və property-lər) **davranışla** (method-lar) birləşdirən öz tiplərinizi yaratmağa imkan verir.

## Həyatdan bənzətmə

<div class="analogy">

Class evin **memarlıq planıdır**: orada 3 otaq, bir qapı və bir rəng olduğu yazılıb. Planın içində yaşamaq olmur. Object isə plana əsasən tikilmiş **real evdir**. Bir plandan bütöv bir küçə ev tikmək olar: hər birinin öz rəngi, öz mebeli var, amma planlaşdırma eynidir.

`new` **tikinti briqadasıdır**, **constructor** isə onların ilk gün əməl etdiyi yoxlama siyahısıdır.

</div>

## İzlə: iki object qurmaq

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
  { line: 15, badge: 'new', text: '<code>new Dog("Rex", 3)</code> <b>heap</b>-də bir Dog üçün yer allocate edir (field-lər standart dəyərlərlə başlayır: <code>null</code> və <code>0</code>), sonra <b>constructor-u</b> işə salır.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Dog', vars: [{ name: 'this', ref: '#1' }, { name: 'name', value: '"Rex"' }, { name: 'age', value: '3' }] }], heap: [{ id: '#1', type: 'Dog', fields: [{ name: 'Name', value: 'null' }, { name: 'Age', value: '0' }] }], output: [] },
  { line: 9, text: 'Constructor parameter-lərini object-in field-lərinə kopyalayır. <code>this</code> "qurulan object" mənasını verən gizli parameter-dir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'Dog', vars: [{ name: 'this', ref: '#1' }, { name: 'name', value: '"Rex"' }, { name: 'age', value: '3' }] }], heap: [rex('3')], output: [] },
  { line: 15, text: 'Constructor qayıdır və <code>rex</code> hazır object-ə <b>reference</b> alır.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }] }], heap: [rex('3')], output: [] },
  { line: 16, text: 'Eyni layihə, <b>ikinci object</b>. Luna-nın <b>öz</b> Name və Age field-ləri var.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }], heap: [rex('3'), luna], output: [] },
  { line: 12, badge: 'method', text: '<code>rex.Birthday()</code> method-u <b>Rex üzərində</b> işə salır: içəridə <code>this</code> #1-dir, ona görə yalnız Rex-in Age-i dəyişir.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }, { frame: 'Birthday', vars: [{ name: 'this', ref: '#1' }] }], heap: [rex('4'), luna], output: [] },
  { line: 18, text: 'Rex 4, Luna isə hələ 1 yaşındadır. Hər object öz vəziyyətini saxlayır.', stack: [{ frame: 'Main', vars: [{ name: 'rex', type: 'Dog', ref: '#1' }, { name: 'luna', type: 'Dog', ref: '#2' }] }], heap: [rex('4'), luna], output: ['Rex 4, Luna 1'] }
]

const quiz = [
  { q: '<code>new</code> nə edir?', options: ['Class elan edir', 'Object allocate edir və constructor-unu işə salır', 'Mövcud object-i kopyalayır', 'Stack-də variable yaradır'], answer: 1, why: '<code>new</code> object üçün heap-də yaddaş allocate edir, constructor-u işə salır və sizə ona reference verir.' },
  { q: 'Instance method-unun içində <code>this</code> nədir?', options: ['Class', 'Method-un çağırıldığı object', 'Əvvəlki yaradılmış object', 'Çağıran method'], answer: 1, why: '<code>rex.Birthday()</code> rex-i <code>this</code> kimi ötürür, ona görə method məhz həmin object-lə işləyir.' },
  { q: '<code>Dog(string name)</code> constructor-u yazırsınız. Hələ də <code>new Dog()</code> çağıra bilərsinizmi?', options: ['Bəli, həmişə', 'Xeyr: istənilən constructor yazan kimi standart constructor yox olur', 'Yalnız <code>static</code> ilə', 'Yalnız struct-da'], answer: 1, why: 'C# parameter-siz constructor-u yalnız siz heç bir constructor yazmayanda yaradır. Hər ikisi lazımdırsa, onu özünüz əlavə edin.' },
  { q: '<code>Dog d;</code> (field, təyin olunmayıb), sonra <code>d.Bark();</code> Nə baş verir?', options: ['Standart Dog hürür', 'Compilation xətası', '<code>NullReferenceException</code>', 'Heç nə'], answer: 2, why: 'Class tipli field standart olaraq <code>null</code>-dur, yəni "object yoxdur". Onun üzərində method çağırmaq exception atır. (Lokal variable olsaydı, compiler buna yol verməzdi.)' }
]
</script>

<Stepper title="Bir class, iki object" :code="code" :steps="steps" />

## Dərinə

### Class-ın member-ləri

```csharp
public class BankAccount
{
    // field: xam məlumat, adətən private
    private decimal _balance;

    // property: məlumata nəzarətli giriş
    public string Owner { get; }

    // constructor: object yaradılanda bir dəfə işləyir
    public BankAccount(string owner) => Owner = owner;

    // method: davranış
    public void Deposit(decimal amount) => _balance += amount;

    // static member: hər hansı object-ə yox, class-ın özünə aiddir
    public static int Created;
}
```

### Constructor-lar

- Constructor-un adı **class-ın adı ilə eynidir** və onun **qaytarılan tipi yoxdur**.
- Bir neçəsi ola bilər (yükləmə), biri digərini `: this(...)` ilə çağıra bilər:

```csharp
public Dog(string name) : this(name, 0) { }   // əsas constructor-u təkrar istifadə et
```

- **Əsas constructor-lar** (C# 12) parameter-ləri birbaşa class-ın üzərinə yazır:

```csharp
public class Dog(string name, int age)
{
    public string Name { get; } = name;
    public int Age { get; private set; } = age;
}
```

### Object inisializatorları

Tipin təyin oluna bilən property-ləri varsa, onları qurulmadan dərhal sonra təyin edə bilərsiniz:

```csharp
var p = new Person { Name = "Ada", Age = 36 };
var q = new Person();        // hədəf tipli: Person q = new();
```

### Kimlik və bərabərlik

Eyni məlumatlı iki object yenə də **iki ayrı object-dir**:

```csharp
var a = new Dog("Rex", 3);
var b = new Dog("Rex", 3);
Console.WriteLine(a == b);   // False: eyni plan üzrə iki ayrı ev
```

Class-larda `==` class onu yenidən təyin etməyibsə, **reference-ləri** müqayisə edir. "Məlumat bərabərdirsə, bərabərdir" istəyirsinizsə, `record` istifadə edin (bax: [Record-lar, struct-lar və enum-lar](/oop/records-structs-enums)).

### Adlandırma qaydaları

Class-lar, method-lar və property-lər üçün `PascalCase`; parameter-lər və lokal variable-lar üçün `camelCase`; private field-lər üçün `_camelCase`. Hər faylda bir public class və fayl onun adını daşıyır.

## Tipik səhvlər

- **Object-i yaratmadan istifadə etmək.** `Dog d = null; d.Name = "x";` `NullReferenceException` atır. `new`-un işlədiyinə əmin olun.
- **Hər yerdə public field-lər.** Hər kəs `Age = -5` təyin edə bilər. Property-lərdən istifadə edin və yoxlayın (növbəti dərs).
- **Nəhəng "hər şeyi bilən" class-lar.** Class on bir-biri ilə əlaqəsiz iş görürsə, onu bölün. Class-ın bir aydın vəzifəsi olmalıdır.
- **Class-ı object-lə qarışdırmaq.** `Name` `static` deyilsə, `Dog.Name` mənasızdır. Konkret it lazımdır: `rex.Name`.
- **Adi class-larda `==`-dən məzmunu müqayisə etməsini gözləmək.**

<Quiz :questions="quiz" />

**Növbəti:** [Encapsulation və property-lər →](/oop/encapsulation)
