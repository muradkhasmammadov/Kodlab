# Metodlar və çağırış steki

<div class="tldr">
<b>Bir cümlədə</b> Metod <b>adı olan, təkrar istifadə edilə bilən kod blokudur</b>. Hər dəfə onu çağıranda .NET onun parametrləri və lokal dəyişənləri üçün çağırış stekinə təzə <b>çərçivə</b> qoyur və metod qayıdanda onu götürür.
</div>

Metodlar bir məntiq parçasına ad verməyə, onu bir dəfə yazıb hər yerdə istifadə etməyə imkan verir. **Metodu çağıranda yaddaşda nə baş verdiyini** bilmək, əks halda sehr kimi görünən çox şeyi izah edir: lokal dəyişənlər niyə dəyərlərini "unudur", dəyişdirilmiş parametr niyə çağıranın dəyişənini dəyişmir və `StackOverflowException` haradan gəlir.

## Həyatdan bənzətmə

<div class="analogy">

Masanızın üstündə bir qalaq **yapışqanlı qeyd kağızı** təsəvvür edin. Bir tapşırıq (Main) üzərində işləyirsiniz və əvvəlcə nəyisə hesablamaq lazım gəlir, ona görə **üstə yeni kağız qoyub** onun üzərində işləyirsiniz. Alt tapşırığın da öz alt tapşırığı varsa, üstə daha bir kağız gəlir. Həmişə yalnız **ən üstdəki kağız** üzərində işləyirsiniz. İş bitəndə cavabı yazırsınız, **həmin kağızı atırsınız** və alttakı kağızla qaldığınız yerdən davam edirsiniz.

Hər kağız bir **stek çərçivəsidir**. Kağızı atmaq metod qayıdanda lokal dəyişənlərinin niyə yox olduğunu izah edir.

</div>

## İzlə: çərçivələr əlavə olunur və götürülür

<script setup>
const callCode = `static int Square(int x)
{
    int result = x * x;
    return result;
}

static int SumOfSquares(int a, int b)
{
    int total = Square(a) + Square(b);
    return total;
}

static void Main()
{
    int answer = SumOfSquares(2, 3);
    Console.WriteLine(answer);
}`

const M = (answer) => ({ frame: 'Main', vars: [{ name: 'answer', type: 'int', value: answer }] })
const S = (total, first) => ({ frame: 'SumOfSquares', vars: [{ name: 'a', type: 'int', value: '2' }, { name: 'b', type: 'int', value: '3' }, ...(first !== undefined ? [{ name: 'Square(a)', value: first }] : []), { name: 'total', type: 'int', value: total }] })
const Q = (x, r) => ({ frame: 'Square', vars: [{ name: 'x', type: 'int', value: x }, { name: 'result', type: 'int', value: r }] })

const callSteps = [
  { line: 15, badge: 'dərinlik 1', text: 'Proqram <code>Main</code>-də başlayır. Onun çərçivəsində hələ dəyəri olmayan <code>answer</code> var.', stack: [M('?')], output: [] },
  { line: 7, badge: 'push', text: '<code>SumOfSquares(2, 3)</code> çağırışı <b>yeni çərçivə əlavə edir</b>. 2 və 3 arqumentləri <code>a</code> və <code>b</code> parametrlərinə <b>kopyalanır</b>. <code>Main</code> dayanır və altda gözləyir.', stack: [M('?'), S('?')], output: [] },
  { line: 9, badge: 'push', text: '<code>total</code>-u hesablamaq üçün metoda əvvəlcə <code>Square(a)</code> lazımdır. Üstə <code>x = 2</code> ilə daha bir çərçivə gəlir.', stack: [M('?'), S('?'), Q('2', '?')], output: [] },
  { line: 3, badge: 'dərinlik 3', text: '<code>Square</code> 2 × 2 = <b>4</b> hesablayır. Yalnız <b>ən üstdəki</b> çərçivə işləyir. Altdakı ikisi sətrin ortasında donub qalıb.', stack: [M('?'), S('?'), Q('2', '4')], output: [] },
  { line: 4, badge: 'pop', text: '<code>return result;</code> <b>4</b>-ü çağırana qaytarır və bütöv <code>Square</code> çərçivəsi <b>atılır</b>. <code>x</code> və <code>result</code> artıq mövcud deyil.', stack: [M('?'), S('?', '4')], output: [] },
  { line: 9, badge: 'push', text: '<code>SumOfSquares</code>-a qayıdırıq, indi növbə <code>Square(b)</code>-dədir. <code>x = 3</code> ilə <b>tamamilə yeni</b> <code>Square</code> çərçivəsi əlavə olunur. Əvvəlki çağırışdan heç nə qalmayıb.', stack: [M('?'), S('?', '4'), Q('3', '?')], output: [] },
  { line: 4, badge: 'pop', text: '3 × 3 = <b>9</b> qaytarılır və çərçivə götürülür.', stack: [M('?'), S('?', '4')], output: [] },
  { line: 10, text: '4 + 9 = <b>13</b> <code>total</code>-a yazılır.', stack: [M('?'), S('13')], output: [] },
  { line: 15, badge: 'pop', text: '<code>SumOfSquares</code> 13 qaytarır və onun çərçivəsi götürülür. <code>Main</code> düz dayandığı yerdə oyanır və dəyəri <code>answer</code>-ə yazır.', stack: [M('13')], output: [] },
  { line: 16, text: '<b>13</b> çap olunur. <code>Main</code> bitəndə onun çərçivəsi də götürülür və proqram başa çatır.', stack: [M('13')], output: ['13'] }
]

const refCode = `static void AddTen(int n)
{
    n += 10;
}

static void AddTenRef(ref int n)
{
    n += 10;
}

static void Main()
{
    int score = 5;
    AddTen(score);
    AddTenRef(ref score);
    Console.WriteLine(score);
}`

const sc = (v) => ({ frame: 'Main', vars: [{ name: 'score', type: 'int', value: v }] })
const refSteps = [
  { line: 13, text: '<code>score</code> 5-dir.', stack: [sc('5')], output: [] },
  { line: 1, badge: 'surət', text: '<code>AddTen(score)</code> 5 dəyərini yeni çərçivədəki yeni <code>n</code> dəyişəninə <b>kopyalayır</b>. Bundan sonra bu iki dəyişənin bir-biri ilə heç bir əlaqəsi yoxdur.', stack: [sc('5'), { frame: 'AddTen', vars: [{ name: 'n', type: 'int', value: '5' }] }], output: [] },
  { line: 3, text: '<code>n</code> 15 olur, amma yalnız <b>surət</b> dəyişdi. <code>score</code> hələ də 5-dir.', stack: [sc('5'), { frame: 'AddTen', vars: [{ name: 'n', type: 'int', value: '15' }] }], output: [] },
  { line: 14, badge: 'pop', text: 'Çərçivə götürülür və 15 onunla birlikdə itir. <code>score</code> yenə <b>5</b>-dir.', stack: [sc('5')], output: [] },
  { line: 6, badge: 'ləqəb', text: '<code>ref</code> ilə surət yaradılmır. <code>n</code> sadəcə Main-in çərçivəsində yaşayan <b><code>score</code>-un başqa adıdır</b>.', stack: [sc('5'), { frame: 'AddTenRef', vars: [{ name: 'n', type: 'ref int', value: '→ score' }] }], output: [] },
  { line: 8, text: '<code>n</code>-ə 10 əlavə etmək həqiqətən <code>score</code>-u dəyişir və o, <b>15</b> olur.', stack: [sc('15'), { frame: 'AddTenRef', vars: [{ name: 'n', type: 'ref int', value: '→ score' }] }], output: [] },
  { line: 16, badge: 'pop', text: 'Çərçivə götürülür, amma dəyişiklik qalır, çünki <code>score</code>-un özünə edilmişdi. Proqram <b>15</b> çap edir.', stack: [sc('15')], output: ['15'] }
]

const quiz = [
  { q: 'Metodun lokal dəyişəni nə vaxt mövcud olmağı dayandırır?', options: ['Proqram bitəndə', 'Metod qayıdıb çərçivəsi götürüləndə', 'Zibil yığıcı işləyəndə', 'Heç vaxt'], answer: 1, why: 'Lokal dəyişənlər metodun stek çərçivəsində yaşayır. Qayıtmaq çərçivəni götürür və dəyişənlər də onunla gedir. Zibil yığıcının burada rolu yoxdur.' },
  { q: '<code>static void Reset(int x) { x = 0; }</code> metodu <code>count = 7</code> olduqda <code>Reset(count)</code> kimi çağırılır. Sonra <code>count</code> nədir?', options: ['0', '7', 'Kompilyasiya olunmur', 'null'], answer: 1, why: 'Arqumentlər standart olaraq <b>dəyərlə</b> ötürülür. <code>x</code> surətdir, onu dəyişmək <code>count</code>-a toxunmur. <code>ref</code> lazım olardı.' },
  { q: '<code>StackOverflowException</code> adətən nədən yaranır?', options: ['Heap-də çoxlu obyektdən', 'Heç vaxt əsas halına çatmayan rekursiyadan', 'Çox böyük massivdən', 'Sıfıra bölmədən'], answer: 1, why: 'Hər çağırış bir çərçivə əlavə edir. Sonsuz rekursiya stek (hər axın üçün təxminən 1 MB) dolana qədər çərçivə əlavə edir və proses çökür.' },
  { q: '<code>out</code> parametrinin xüsusiyyəti nədir?', options: ['Çağıran onu inisializasiya etməlidir', 'Metod qayıtmazdan əvvəl onu <b>mütləq</b> təyin etməlidir', 'Yalnız oxunandır', 'Yalnız sətir ola bilər'], answer: 1, why: '<code>out</code> əlavə dəyər qaytarmaq üsuludur, ona görə kompilyator metodu ona dəyər verməyə məcbur edir. Yalnız oxunan <code>in</code>-dir.' }
]
</script>

<Stepper title="Üç metod, bir stek" :code="callCode" :steps="callSteps" :showHeap="false" />

Diqqət edin: `Square` **iki dəfə** çağırıldı və hər çağırış **öz təzə çərçivəsini** aldı. Metod çağırışlar arasında heç nəyi yadda saxlamır, əgər siz nəyisə onun xaricində, məsələn, sahədə saxlamasanız.

## Metodun quruluşu

```csharp
//  giriş    static?  qaytarılan  ad           parametrlər
    public   static   int         Add          (int a, int b)
    {
        return a + b;     // çağırana qaytarılan dəyər
    }
```

- **Qaytarılan tip.** Geri nə gəlir: `int`, `string`, istənilən tip, ya da "heç nə" üçün `void`.
- **Parametrlər.** Girişlər, hər birinin tipi və adı var.
- **`return`.** Metodu dərhal bitirir və çağırana dəyər qaytarır.

Bir sətirlik metod üçün **ifadə gövdəsindən** istifadə edə bilərsiniz:

```csharp
static int Add(int a, int b) => a + b;
```

## Dərinə

### Dəyərlə ötürmə (standart)

C# standart olaraq hər arqumenti öz parametrinə **kopyalayır**. Bunun nə demək olduğuna və `ref`-in onu necə dəyişdiyinə baxın:

<Stepper title="Surət və ref" :code="refCode" :steps="refSteps" :showHeap="false" />

::: tip İstinad tipləri də kopyalanır
`List<int>` kimi obyekt ötürəndə obyektin özü yox, **istinadı** kopyalanır. Hər iki dəyişən **heap-dəki eyni obyektə** işarə edir, ona görə obyektdə edilən dəyişiklikləri çağıran görür. Parametrə yeni obyekt təyin etməyi isə görmür. Bax: [Stek, heap və istinadlar](/memory/value-vs-reference).
:::

### `ref`, `out` və `in`

| Modifikator | Çağıran inisializasiya etməlidir? | Metod dəyişə bilər? | Tipik istifadə |
|---|---|---|---|
| *(yoxdur)* | bəli | yalnız öz surətini | parametrlərin çoxu |
| `ref` | bəli | bəli, çağıran da görür | çağıranın dəyişənini dəyişmək |
| `out` | xeyr | **mütləq** təyin etməlidir | əlavə dəyər qaytarmaq |
| `in` | bəli | xeyr (yalnız oxunur) | böyük struct-ları kopyalamadan ötürmək |

Ən məşhur `out` nümunəsi `TryParse` şablonudur:

```csharp
if (int.TryParse("42", out int number))
    Console.WriteLine(number + 1);   // 43
```

### İxtiyari və adlı arqumentlər

```csharp
static void Greet(string name, string greeting = "Hello")
    => Console.WriteLine($"{greeting}, {name}!");

Greet("Ada");                       // Hello, Ada!
Greet("Ada", "Hi");                 // Hi, Ada!
Greet(greeting: "Hey", name: "Ada"); // adlı arqumentlər, istənilən ardıcıllıqla
```

### Yükləmə (overloading)

Parametr siyahıları fərqli olduqca bir neçə metod eyni adı daşıya bilər. Kompilyator uyğun olanı seçir:

```csharp
static int    Area(int side)              => side * side;
static int    Area(int width, int height) => width * height;
static double Area(double radius)         => Math.PI * radius * radius;
```

Yalnız qaytarılan tipin fərqli olması kifayət etmir.

### Rekursiya

Metod **özünü** çağıra bilər. Hər çağırış, yuxarıdakı `Square` çağırışları kimi, öz çərçivəsini alır:

```csharp
static int Factorial(int n)
{
    if (n <= 1) return 1;          // əsas hal: rekursiyanı dayandırır
    return n * Factorial(n - 1);   // Factorial(4) → 4 * Factorial(3) → ...
}
```

`Factorial(4)` dörd çərçivə dərinliyində stek qurur, sonra cavablar yuxarıya doğru vurulduqca çərçivələr bir-bir götürülür: 1 → 2 → 6 → 24. Əsas hal olmasa, çərçivələr yığılmağa davam edir və stek (hər axın üçün təxminən **1 MB**) tükənir. Nəticə **tutula bilməyən** `StackOverflowException` olur: proses sadəcə ölür.

### Lokal funksiyalar

Köməkçi metodu başqa heç kimə lazım deyilsə, onu metodun **daxilində** elan edə bilərsiniz:

```csharp
static int SumOfSquares(int a, int b)
{
    return Sq(a) + Sq(b);

    static int Sq(int x) => x * x;   // yalnız SumOfSquares daxilində görünür
}
```

## Tipik səhvlər

- **Parametr dəyişikliyinin çağırana çatacağını gözləmək.** `ref` və ya `out` olmadan surəti dəyişirsiniz. Daha yaxşısı, yeni dəyəri **qaytarın**.
- **Qaytarmayan kod yolları.** `void` olmayan metod `return` olmadan bağlanan `}`-ə çata bilirsə, CS0161 kompilyasiya xətası alırsınız. Hər budaqda `return` olmalıdır.
- **Əsas halı olmayan rekursiya** və ya heç vaxt çatılmayan əsas hal (məsələn, yalnız azalan dəyərləri yoxlayan dayanma şərtinə doğru **artaraq** saymaq).
- **Çox iş görən metodlar.** Metodu təsvir etmək üçün "və" lazımdırsa, onu bölün. Kiçik metodları adlandırmaq, test etmək və təkrar istifadə etmək asandır.
- **Çoxlu `ref` və `out` parametrləri.** Tuple (`(int min, int max)`) və ya kiçik record qaytarmaq adətən daha yaxşı oxunur.

<Quiz :questions="quiz" />

**Növbəti:** [Sətirlər və mətn →](/foundations/strings)
