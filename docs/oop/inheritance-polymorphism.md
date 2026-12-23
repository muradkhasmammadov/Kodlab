# Varislik və polimorfizm

<div class="tldr">
<b>Bir cümlədə</b> <b>Varislik</b> bir sinfə başqa sinfi təkrar istifadə etməyə və genişləndirməyə imkan verir ("İt bir Heyvandır"); <b>polimorfizm</b> isə baza tip üçün yazılmış kodun ona həqiqətən hansı obyekt verilibsə, avtomatik olaraq <b>düzgün override</b>-ı işə salması deməkdir.
</div>

Varislik **paylaşmaq** haqqındadır: ümumi kodu baza sinifdə bir dəfə yazırsınız. Polimorfizm **çeviklik** haqqındadır: `Animal` qəbul edən metod itlərlə, pişiklərlə və gələn il əlavə olunacaq istənilən heyvanla bir sətir də dəyişmədən işləyir.

## Həyatdan bənzətmə

<div class="analogy">

"Play" düyməsi olan **universal pultu** düşünün. Televizora, dinamikə və ya oyun konsoluna yönəldib eyni düyməni basırsınız və **hər cihaz özü bildiyi kimi** oynadır. Pult (sizin kodunuz) yalnız "bu, Play düyməsi olan cihazdır" bilir. Hansı oynatmanın baş verəcəyini düyməni basdığınız anda **cihazın özü** müəyyən edir. Bu, polimorfizmdir.

Hər cihaz "cihaz"dan əsas şeyləri miras alır (güc düyməsi, marka adı) və öz xüsusi hissələrini əlavə edir. Bu da varislikdir.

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
  { line: 15, text: 'Massivin tipi <code>Animal[]</code>-dir, amma içindəki obyektlər real <b>Dog</b> və real <b>Cat</b>-dir. Dog bir Animal <i>olduğu</i> üçün sığır.', stack: M(), heap, output: [] },
  { line: 16, text: 'Birinci dövrə: <code>a</code> dəyişəni <code>Animal</code> kimi elan olunub, amma işarə etdiyi obyekt <b>Dog</b>-dur.', stack: M('#2'), heap, output: [] },
  { line: 8, badge: 'virtual → icra tipi Dog', text: '<code>Speak</code> <code>virtual</code> olduğu üçün .NET dəyişənin tipinə yox, <b>real obyektə</b> (Dog) baxır və <code>Dog.Speak</code>-i işə salır.', stack: M('#2', { frame: 'Dog.Speak', vars: [{ name: 'this', ref: '#2' }] }), heap, output: [] },
  { line: 17, text: '<b>Rex: Woof</b> çap olunur.', stack: M('#2'), heap, output: ['Rex: Woof'] },
  { line: 12, badge: 'virtual → icra tipi Cat', text: 'İkinci dövrə: eyni kod sətri, amma bu dəfə obyekt Cat-dir, ona görə <code>Cat.Speak</code> işləyir.', stack: M('#3', { frame: 'Cat.Speak', vars: [{ name: 'this', ref: '#3' }] }), heap, output: ['Rex: Woof'] },
  { line: 17, text: '<b>Tom: Meow</b> çap olunur. Döngü Dog və ya Cat-in adını heç çəkmədi. Sabah <code>Cow</code> sinfi əlavə etsəniz, bu döngü onu dəyişiklik etmədən idarə edəcək.', stack: M('#3'), heap, output: ['Rex: Woof', 'Tom: Meow'] }
]

const vStages = [
  { title: 'Çağırış yeri', text: 'Kompilyator <code>a</code>-nın <code>Animal</code> olduğu <code>a.Speak()</code> görür. <code>Speak</code> virtual olduğu üçün sabit keçid əvəzinə <b>virtual çağırış</b> yaradır.', sample: 'callvirt Animal.Speak()' },
  { title: 'Obyekti tap', text: 'İcra zamanı prosessor istinadın arxasınca heap-dəki obyektə gedir. Hər obyekt öz <b>tip məlumatına</b> göstərici ilə başlayır.', sample: 'a → [ type: Dog | Name: "Rex" ]' },
  { title: 'Metod cədvəli', text: 'Hər tipin hər virtual metod üçün hansı kodun işləyəcəyini göstərən <b>metod cədvəli</b> (v-table) var. Dog-un cədvəlində Speak → <code>Dog.Speak</code>.', sample: 'Dog v-table:\n  ToString → Object.ToString\n  Speak    → Dog.Speak' },
  { title: 'Keçid', text: 'Çağırış cədvəldə tapılan ünvana keçir. Bu, bir əlavə axtarış deməkdir, çox kiçik xərcdir və polimorfizmin bütün sirri budur.', sample: '→ Dog.Speak() "Woof" qaytarır' }
]

const quiz = [
  { q: '<code>Animal a = new Dog(); a.Speak();</code> <code>Speak</code> <code>virtual</code> elan olunub və Dog-da override olunub. Hansı işləyir?', options: ['<code>Animal.Speak</code>', '<code>Dog.Speak</code>', 'Hər ikisi', 'Kompilyasiya xətası'], answer: 1, why: 'Virtual çağırışlar obyektin icra zamanı tipindən istifadə edir, yəni Dog-dan.' },
  { q: 'Eyni nümunə, amma Dog <code>override</code> əvəzinə <code>public new string Speak()</code> elan edir. Hansı işləyir?', options: ['<code>Animal.Speak</code>', '<code>Dog.Speak</code>', 'Hər ikisi', 'Kompilyasiya xətası'], answer: 0, why: '<code>new</code> baza metodu override etmir, onu <b>gizlədir</b>, ona görə Animal dəyişəni vasitəsilə çağırış yenə Animal.Speak-ə gedir. Demək olar ki, heç vaxt istədiyiniz bu deyil.' },
  { q: 'C# sinfi birbaşa neçə sinifdən miras ala bilər?', options: ['İstənilən sayda', 'İki', 'Bir', 'Heç biri'], answer: 2, why: 'C#-da siniflər üçün tək varislik var. Amma sinif istənilən sayda interfeys reallaşdıra bilər.' },
  { q: 'Sinif üzərində <code>sealed</code> nə edir?', options: ['Onu dəyişməz edir', 'Digər siniflərin ondan miras almasını qadağan edir', 'Bütün metodları virtual edir', 'Onu digər layihələrdən gizlədir'], answer: 1, why: 'Sealed sinif baza sinif ola bilməz. Bu, həmçinin bəzi hallarda JIT-ə virtual axtarışları atlamağa imkan verir.' }
]
</script>

<Stepper title="Eyni çağırış, obyekt qərar verir" :code="code" :steps="steps" />

## Virtual çağırış düzgün metodu necə tapır

<FlowAnim title="Virtual dispatch" :stages="vStages" />

## Dərinə

### Varislik sintaksisi

```csharp
public class Vehicle
{
    public string Plate { get; }
    public Vehicle(string plate) => Plate = plate;
    public virtual int Wheels => 4;
}

public class Motorbike : Vehicle          // ':' "miras alır" deməkdir
{
    public Motorbike(string plate) : base(plate) { }   // baza konstruktoru çağır
    public override int Wheels => 2;
}
```

Törəmə sinif bazanın private olmayan bütün üzvlərini alır. Konstruktorlar miras **alınmır**. Hər sinif `: base(...)` ilə baza konstruktoru çağırmalıdır (və ya parametrsiz konstruktor avtomatik çağırılır).

### `virtual`, `override`, `abstract`, `sealed`, `new`

| Açar söz | Harada | Mənası |
|---|---|---|
| `virtual` | baza metod | "törəmə siniflər bunu əvəz **edə bilər**" |
| `override` | törəmə metod | "baza versiyanı əvəz et" |
| `abstract` | baza metod | "törəmə siniflər bunu **mütləq** təmin etməlidir" (gövdəsi yoxdur) |
| `sealed override` | törəmə metod | "burada əvəz et, məndən aşağıda heç kim bir daha dəyişə bilməsin" |
| `new` | törəmə metod | "baza versiyanı gizlət" (polimorfizm yoxdur, adətən səhvdir) |

C#-da metodlar Java-dan fərqli olaraq **standart olaraq virtual deyil**. Bu, qəsdəndir: genişlənməyə harada icazə verəcəyinizi siz seçirsiniz.

### Baza versiyanı çağırmaq

```csharp
public override string Describe() => base.Describe() + " with a sidecar";
```

### Yuxarı və aşağı çevirmə

```csharp
Animal a = new Dog();          // yuxarı: həmişə təhlükəsizdir, gizli olur
Dog d = (Dog)a;                // aşağı: a Dog deyilsə, InvalidCastException atır
if (a is Dog dog) dog.Fetch(); // nümunə uyğunlaşdırma ilə təhlükəsiz aşağı çevirmə
```

Tez-tez aşağı çevirmə edirsinizsə, bu, həmin davranışın virtual metod olmalı olduğuna işarədir.

### Hər şey `object`-dən miras alır

Hər tip son nəticədə `System.Object`-dən miras alır. Elə buna görə hər şeyin `ToString()`, `Equals()` və `GetHashCode()` metodu var. `ToString()`-i override etmək yazacağınız ən asan polimorfizmdir:

```csharp
public override string ToString() => $"Dog {Name}";
```

### Varislik əvəzinə kompozisiyaya üstünlük verin

Varislik güclü və daimi bağlantıdır. Onu yalnız törəmə sinfin baza gözlənilən **hər yerdə** istifadə oluna biləcəyi real "is-a" münasibətləri üçün istifadə edin (*Liskov əvəzetmə prinsipi*). Sadəcə kodu təkrar istifadə etmək istəyirsinizsə, başqa obyekti **saxlayın** ("Maşının mühərriki var"):

```csharp
class Car { private readonly Engine _engine = new(); public void Start() => _engine.Start(); }
```

## Tipik səhvlər

- **`virtual`-ı unutmaq.** Onsuz `override` kompilyasiya olunmur, `new` isə əvəz etmək yerinə səssizcə gizlədir.
- **Dərin iyerarxiyalar.** `Animal → Mammal → Pet → Dog → Puppy → ...` tez sərtləşir. Adətən iki-üç səviyyə kifayətdir.
- **Yalnız kodu təkrar istifadə etmək üçün miras almaq.** `Stack : List` stekin ortasına `Insert` imkanı açır. Kompozisiyadan istifadə edin.
- **Konstruktordan virtual metod çağırmaq.** Törəmə override törəmə konstruktor sahələrini təyin etməzdən əvvəl işləyir.
- **Baza müqaviləsini pozmaq.** `Width` setter-i `Height`-i də dəyişən `Square : Rectangle` düzbucaqlı gözləyən kodu təəccübləndirir.

<Quiz :questions="quiz" />

**Növbəti:** [İnterfeyslər və abstrakt siniflər →](/oop/interfaces-abstract-classes)
