# Inheritance və polymorphism

<div class="tldr">
<b>Bir cümlədə</b> <b>Inheritance</b> bir class-a başqa class-ı təkrar istifadə etməyə və genişləndirməyə imkan verir ("İt bir Heyvandır"); <b>polymorphism</b> isə baza tip üçün yazılmış kodun ona həqiqətən hansı object verilibsə, avtomatik olaraq <b>düzgün override</b>-ı işə salması deməkdir.
</div>

Inheritance **paylaşmaq** haqqındadır: ümumi kodu base class-da bir dəfə yazırsınız. Polymorphism **çeviklik** haqqındadır: `Animal` qəbul edən method itlərlə, pişiklərlə və gələn il əlavə olunacaq istənilən heyvanla bir sətir də dəyişmədən işləyir.

## Həyatdan bənzətmə

<div class="analogy">

"Play" düyməsi olan **universal pultu** düşünün. Televizora, dinamikə və ya oyun konsoluna yönəldib eyni düyməni basırsınız və **hər cihaz özü bildiyi kimi** oynadır. Pult (sizin kodunuz) yalnız "bu, Play düyməsi olan cihazdır" bilir. Hansı oynatmanın baş verəcəyini düyməni basdığınız anda **cihazın özü** müəyyən edir. Bu, polymorphism-dir.

Hər cihaz "cihaz"dan əsas şeyləri miras alır (güc düyməsi, marka adı) və öz xüsusi hissələrini əlavə edir. Bu da inheritance-dır.

</div>

## İzlə: bir çağırış, fərqli davranış

<script setup>
const code = `class Animal
{
    public string Name = "";
    public virtual string Speak() => "...";
}
class Dog : Animal
{
    public override string Speak() => "Woof";
}
class Cat : Animal
{
    public override string Speak() => "Meow";
}

Animal[] pets = { new Dog { Name = "Rex" }, new Cat { Name = "Tom" } };
foreach (Animal a in pets)
    Console.WriteLine($"{a.Name}: {a.Speak()}");`

const heap = [
  { id: '#1', type: 'Animal[]', fields: [{ name: '[0]', ref: '#2' }, { name: '[1]', ref: '#3' }] },
  { id: '#2', type: 'Dog', fields: [{ name: 'Name', value: '"Rex"' }] },
  { id: '#3', type: 'Cat', fields: [{ name: 'Name', value: '"Tom"' }] }
]
const M = (a, extra) => [{ frame: 'Main', vars: [{ name: 'pets', type: 'Animal[]', ref: '#1' }, ...(a ? [{ name: 'a', type: 'Animal', ref: a }] : [])] }, ...(extra ? [extra] : [])]
const steps = [
  { line: 15, text: 'Array-in tipi <code>Animal[]</code>-dir, amma içindəki object-lər real <b>Dog</b> və real <b>Cat</b>-dir. Dog bir Animal <i>olduğu</i> üçün sığır.', stack: M(), heap, output: [] },
  { line: 16, text: 'Birinci dövrə: <code>a</code> variable-ı <code>Animal</code> kimi elan olunub, amma işarə etdiyi object <b>Dog</b>-dur.', stack: M('#2'), heap, output: [] },
  { line: 8, badge: 'virtual → icra tipi Dog', text: '<code>Speak</code> <code>virtual</code> olduğu üçün .NET variable-ın tipinə yox, <b>real object-ə</b> (Dog) baxır və <code>Dog.Speak</code>-i işə salır.', stack: M('#2', { frame: 'Dog.Speak', vars: [{ name: 'this', ref: '#2' }] }), heap, output: [] },
  { line: 17, text: '<b>Rex: Woof</b> çap olunur.', stack: M('#2'), heap, output: ['Rex: Woof'] },
  { line: 12, badge: 'virtual → icra tipi Cat', text: 'İkinci dövrə: eyni kod sətri, amma bu dəfə object Cat-dir, ona görə <code>Cat.Speak</code> işləyir.', stack: M('#3', { frame: 'Cat.Speak', vars: [{ name: 'this', ref: '#3' }] }), heap, output: ['Rex: Woof'] },
  { line: 17, text: '<b>Tom: Meow</b> çap olunur. Loop Dog və ya Cat-in adını heç çəkmədi. Sabah <code>Cow</code> class-ı əlavə etsəniz, bu loop onu dəyişiklik etmədən idarə edəcək.', stack: M('#3'), heap, output: ['Rex: Woof', 'Tom: Meow'] }
]

const vStages = [
  { title: 'Çağırış yeri', text: 'Compiler <code>a</code>-nın <code>Animal</code> olduğu <code>a.Speak()</code> görür. <code>Speak</code> virtual olduğu üçün sabit keçid əvəzinə <b>virtual çağırış</b> yaradır.', sample: 'callvirt Animal.Speak()' },
  { title: 'Object-i tap', text: 'İcra zamanı prosessor reference-in arxasınca heap-dəki object-ə gedir. Hər object öz <b>tip məlumatına</b> pointer ilə başlayır.', sample: 'a → [ type: Dog | Name: "Rex" ]' },
  { title: 'Method cədvəli', text: 'Hər tipin hər virtual method üçün hansı kodun işləyəcəyini göstərən <b>method cədvəli</b> (v-table) var. Dog-un cədvəlində Speak → <code>Dog.Speak</code>.', sample: 'Dog v-table:\n  ToString → Object.ToString\n  Speak    → Dog.Speak' },
  { title: 'Keçid', text: 'Çağırış cədvəldə tapılan ünvana keçir. Bu, bir əlavə axtarış deməkdir, çox kiçik xərcdir və polymorphism-in bütün sirri budur.', sample: '→ Dog.Speak() "Woof" qaytarır' }
]

const quiz = [
  { q: '<code>Animal a = new Dog(); a.Speak();</code> <code>Speak</code> <code>virtual</code> elan olunub və Dog-da override olunub. Hansı işləyir?', options: ['<code>Animal.Speak</code>', '<code>Dog.Speak</code>', 'Hər ikisi', 'Compilation xətası'], answer: 1, why: 'Virtual çağırışlar object-in icra zamanı tipindən istifadə edir, yəni Dog-dan.' },
  { q: 'Eyni nümunə, amma Dog <code>override</code> əvəzinə <code>public new string Speak()</code> elan edir. Hansı işləyir?', options: ['<code>Animal.Speak</code>', '<code>Dog.Speak</code>', 'Hər ikisi', 'Compilation xətası'], answer: 0, why: '<code>new</code> base method-u override etmir, onu <b>gizlədir</b>, ona görə Animal variable-ı vasitəsilə çağırış yenə Animal.Speak-ə gedir. Demək olar ki, heç vaxt istədiyiniz bu deyil.' },
  { q: 'C# class-ı birbaşa neçə class-dan miras ala bilər?', options: ['İstənilən sayda', 'İki', 'Bir', 'Heç biri'], answer: 2, why: 'C#-da class-lar üçün tək inheritance var. Amma class istənilən sayda interface reallaşdıra bilər.' },
  { q: 'Class üzərində <code>sealed</code> nə edir?', options: ['Onu immutable edir', 'Digər class-ların ondan miras almasını qadağan edir', 'Bütün method-ları virtual edir', 'Onu digər layihələrdən gizlədir'], answer: 1, why: 'Sealed class base class ola bilməz. Bu, həmçinin bəzi hallarda JIT-ə virtual axtarışları atlamağa imkan verir.' }
]
</script>

<Stepper title="Eyni çağırış, object qərar verir" :code="code" :steps="steps" />

## Virtual çağırış düzgün method-u necə tapır

<FlowAnim title="Virtual dispatch" :stages="vStages" />

## Dərinə

### Inheritance sintaksisi

```csharp
public class Vehicle
{
    public string Plate { get; }
    public Vehicle(string plate) => Plate = plate;
    public virtual int Wheels => 4;
}

public class Motorbike : Vehicle          // ':' "miras alır" deməkdir
{
    public Motorbike(string plate) : base(plate) { }   // baza constructor-u çağır
    public override int Wheels => 2;
}
```

Derived class bazanın private olmayan bütün member-lərini alır. Constructor-lar miras **alınmır**. Hər class `: base(...)` ilə baza constructor-u çağırmalıdır (və ya parameter-siz constructor avtomatik çağırılır).

### `virtual`, `override`, `abstract`, `sealed`, `new`

| Keyword | Harada | Mənası |
|---|---|---|
| `virtual` | base method | "derived class-lar bunu əvəz **edə bilər**" |
| `override` | derived method | "baza versiyanı əvəz et" |
| `abstract` | base method | "derived class-lar bunu **mütləq** təmin etməlidir" (gövdəsi yoxdur) |
| `sealed override` | derived method | "burada əvəz et, məndən aşağıda heç kim bir daha dəyişə bilməsin" |
| `new` | derived method | "baza versiyanı gizlət" (polymorphism yoxdur, adətən səhvdir) |

C#-da method-lar Java-dan fərqli olaraq **standart olaraq virtual deyil**. Bu, qəsdəndir: genişlənməyə harada icazə verəcəyinizi siz seçirsiniz.

### Baza versiyanı çağırmaq

```csharp
public override string Describe() => base.Describe() + " with a sidecar";
```

### Yuxarı və aşağı çevirmə

```csharp
Animal a = new Dog();          // yuxarı: həmişə təhlükəsizdir, gizli olur
Dog d = (Dog)a;                // aşağı: a Dog deyilsə, InvalidCastException atır
if (a is Dog dog) dog.Fetch(); // pattern matching ilə təhlükəsiz aşağı çevirmə
```

Tez-tez aşağı çevirmə edirsinizsə, bu, həmin davranışın virtual method olmalı olduğuna işarədir.

### Hər şey `object`-dən miras alır

Hər tip son nəticədə `System.Object`-dən miras alır. Elə buna görə hər şeyin `ToString()`, `Equals()` və `GetHashCode()` method-u var. `ToString()`-i override etmək yazacağınız ən asan polymorphism-dir:

```csharp
public override string ToString() => $"Dog {Name}";
```

### Inheritance əvəzinə kompozisiyaya üstünlük verin

Inheritance güclü və daimi bağlantıdır. Onu yalnız derived class-ın baza gözlənilən **hər yerdə** istifadə oluna biləcəyi real "is-a" münasibətləri üçün istifadə edin (*Liskov əvəzetmə prinsipi*). Sadəcə kodu təkrar istifadə etmək istəyirsinizsə, başqa object-i **saxlayın** ("Maşının mühərriki var"):

```csharp
class Car { private readonly Engine _engine = new(); public void Start() => _engine.Start(); }
```

## Tipik səhvlər

- **`virtual`-ı unutmaq.** Onsuz `override` compile olunmur, `new` isə əvəz etmək yerinə səssizcə gizlədir.
- **Dərin iyerarxiyalar.** `Animal → Mammal → Pet → Dog → Puppy → ...` tez sərtləşir. Adətən iki-üç səviyyə kifayətdir.
- **Yalnız kodu təkrar istifadə etmək üçün miras almaq.** `Stack : List` stack-in ortasına `Insert` imkanı açır. Kompozisiyadan istifadə edin.
- **Constructor-dan virtual method çağırmaq.** Derived override derived constructor field-lərini təyin etməzdən əvvəl işləyir.
- **Baza müqaviləsini pozmaq.** `Width` setter-i `Height`-i də dəyişən `Square : Rectangle` düzbucaqlı gözləyən kodu təəccübləndirir.

<Quiz :questions="quiz" />

**Növbəti:** [Interface-lər və abstract class-lar →](/oop/interfaces-abstract-classes)
