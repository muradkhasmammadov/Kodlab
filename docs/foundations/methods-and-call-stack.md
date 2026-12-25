# Method-lar və call stack

<div class="tldr">
<b>Bir cümlədə</b> Method <b>adı olan, təkrar istifadə edilə bilən kod blokudur</b>. Hər dəfə onu çağıranda .NET onun parameter-ləri və lokal variable-ları üçün call stack-ə təzə <b>çərçivə</b> qoyur və method qayıdanda onu götürür.
</div>

Method-lar bir məntiq parçasına ad verməyə, onu bir dəfə yazıb hər yerdə istifadə etməyə imkan verir. **Method-u çağıranda yaddaşda nə baş verdiyini** bilmək, əks halda sehr kimi görünən çox şeyi izah edir: lokal variable-lar niyə dəyərlərini "unudur", dəyişdirilmiş parameter niyə çağıranın variable-ını dəyişmir və `StackOverflowException` haradan gəlir.

## Real bənzətmə

<div class="analogy">

Masanızın üstündə bir qalaq **yapışqanlı qeyd kağızı** təsəvvür edin. Bir tapşırıq (Main) üzərində işləyirsiniz və əvvəlcə nəyisə hesablamaq lazım gəlir, ona görə **üstə yeni kağız qoyub** onun üzərində işləyirsiniz. Alt tapşırığın da öz alt tapşırığı varsa, üstə daha bir kağız gəlir. Həmişə yalnız **ən üstdəki kağız** üzərində işləyirsiniz. İş bitəndə cavabı yazırsınız, **həmin kağızı atırsınız** və alttakı kağızla qaldığınız yerdən davam edirsiniz.

Hər kağız bir **stack frame-dir**. Kağızı atmaq method qayıdanda lokal variable-larının niyə yox olduğunu izah edir.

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
  { line: 7, badge: 'push', text: '<code>SumOfSquares(2, 3)</code> çağırışı <b>yeni çərçivə əlavə edir</b>. 2 və 3 argument-ləri <code>a</code> və <code>b</code> parameter-lərinə <b>kopyalanır</b>. <code>Main</code> dayanır və altda gözləyir.', stack: [M('?'), S('?')], output: [] },
  { line: 9, badge: 'push', text: '<code>total</code>-u hesablamaq üçün method-a əvvəlcə <code>Square(a)</code> lazımdır. Üstə <code>x = 2</code> ilə daha bir çərçivə gəlir.', stack: [M('?'), S('?'), Q('2', '?')], output: [] },
  { line: 3, badge: 'dərinlik 3', text: '<code>Square</code> 2 × 2 = <b>4</b> hesablayır. Yalnız <b>ən üstdəki</b> çərçivə işləyir. Altdakı ikisi sətrin ortasında donub qalıb. Heap isə boşdur: bu çərçivələrdə yalnız <code>int</code>-lər var.', stack: [M('?'), S('?'), Q('2', '4')], output: [] },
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
  { line: 1, badge: 'surət', text: '<code>AddTen(score)</code> 5 dəyərini yeni çərçivədəki yeni <code>n</code> variable-ına <b>kopyalayır</b>. Bundan sonra bu iki variable-ın bir-biri ilə heç bir əlaqəsi yoxdur.', stack: [sc('5'), { frame: 'AddTen', vars: [{ name: 'n', type: 'int', value: '5' }] }], output: [] },
  { line: 3, text: '<code>n</code> 15 olur, amma yalnız <b>surət</b> dəyişdi. <code>score</code> hələ də 5-dir.', stack: [sc('5'), { frame: 'AddTen', vars: [{ name: 'n', type: 'int', value: '15' }] }], output: [] },
  { line: 14, badge: 'pop', text: 'Çərçivə götürülür və 15 onunla birlikdə itir. <code>score</code> yenə <b>5</b>-dir.', stack: [sc('5')], output: [] },
  { line: 6, badge: 'ləqəb', text: '<code>ref</code> ilə surət yaradılmır. <code>n</code> sadəcə Main-in çərçivəsində yaşayan <b><code>score</code>-un başqa adıdır</b>. Heap-ə heç nə getmir: <code>ref</code> yeni object yaratmır, sadəcə stack-dəki mövcud variable-a işarə edir.', stack: [sc('5'), { frame: 'AddTenRef', vars: [{ name: 'n', type: 'ref int', value: '→ score' }] }], output: [] },
  { line: 8, text: '<code>n</code>-ə 10 əlavə etmək həqiqətən <code>score</code>-u dəyişir və o, <b>15</b> olur.', stack: [sc('15'), { frame: 'AddTenRef', vars: [{ name: 'n', type: 'ref int', value: '→ score' }] }], output: [] },
  { line: 16, badge: 'pop', text: 'Çərçivə götürülür, amma dəyişiklik qalır, çünki <code>score</code>-un özünə edilmişdi. Proqram <b>15</b> çap edir.', stack: [sc('15')], output: ['15'] }
]

const quiz = [
  { q: 'Method-un lokal variable-ı nə vaxt mövcud olmağı dayandırır?', options: ['Proqram bitəndə', 'Method qayıdıb çərçivəsi götürüləndə', 'Garbage collector işləyəndə', 'Heç vaxt'], answer: 1, why: 'Lokal variable-lar method-un stack frame-də yaşayır. Qayıtmaq çərçivəni götürür və variable-lar də onunla gedir. Garbage collector-un burada rolu yoxdur.' },
  { q: '<code>static void Reset(int x) { x = 0; }</code> method-u <code>count = 7</code> olduqda <code>Reset(count)</code> kimi çağırılır. Sonra <code>count</code> nədir?', options: ['0', '7', 'Compile olunmur', 'null'], answer: 1, why: 'Argument-lər standart olaraq <b>dəyərlə</b> ötürülür. <code>x</code> surətdir, onu dəyişmək <code>count</code>-a toxunmur. <code>ref</code> lazım olardı.' },
  { q: '<code>StackOverflowException</code> adətən nədən yaranır?', options: ['Heap-də çoxlu object-dən', 'Heç vaxt əsas halına çatmayan recursion-dan', 'Çox böyük array-dən', 'Sıfıra bölmədən'], answer: 1, why: 'Hər çağırış bir çərçivə əlavə edir. Sonsuz recursion stack (hər thread üçün təxminən 1 MB) dolana qədər çərçivə əlavə edir və proses çökür.' },
  { q: '<code>out</code> parameter-inin xüsusiyyəti nədir?', options: ['Çağıran onu inisializasiya etməlidir', 'Method qayıtmazdan əvvəl onu <b>mütləq</b> təyin etməlidir', 'Yalnız oxunandır', 'Yalnız string ola bilər'], answer: 1, why: '<code>out</code> əlavə dəyər qaytarmaq üsuludur, ona görə compiler method-u ona dəyər verməyə məcbur edir. Yalnız oxunan <code>in</code>-dir.' }
]
</script>

<Stepper title="Üç method, bir stack" :code="callCode" :steps="callSteps" />

Diqqət edin: `Square` **iki dəfə** çağırıldı və hər çağırış **öz təzə çərçivəsini** aldı. Method çağırışlar arasında heç nəyi yadda saxlamır, əgər siz nəyisə onun xaricində, məsələn, field-də saxlamasanız.

## Method-un quruluşu

```csharp
//  giriş    static?  qaytarılan  ad           parameter-lər
    public   static   int         Add          (int a, int b)
    {
        return a + b;     // çağırana qaytarılan dəyər
    }
```

- **Qaytarılan tip.** Geri nə gəlir: `int`, `string`, istənilən tip, ya da "heç nə" üçün `void`.
- **Parameter-lər.** Girişlər, hər birinin tipi və adı var.
- **`return`.** Method-u dərhal bitirir və çağırana dəyər qaytarır.

Bir sətirlik method üçün **expression body-dən** istifadə edə bilərsiniz:

```csharp
static int Add(int a, int b) => a + b;
```

## Dərinə

### Dəyərlə ötürmə (standart)

C# standart olaraq hər argument-i öz parameter-inə **kopyalayır**. Bunun nə demək olduğuna və `ref`-in onu necə dəyişdiyinə baxın:

<Stepper title="Surət və ref" :code="refCode" :steps="refSteps" />

::: tip Reference type-ləri də kopyalanır
`List<int>` kimi object ötürəndə object-in özü yox, **reference-i** kopyalanır. Hər iki variable **heap-dəki eyni object-ə** işarə edir, ona görə object-də edilən dəyişiklikləri çağıran görür. Parameter-ə yeni object təyin etməyi isə görmür. Bax: [Stack, heap və reference-lər](/memory/value-vs-reference).
:::

### `ref`, `out` və `in`

| Modifikator | Çağıran inisializasiya etməlidir? | Method dəyişə bilər? | Tipik istifadə |
|---|---|---|---|
| *(yoxdur)* | bəli | yalnız öz surətini | parameter-lərin çoxu |
| `ref` | bəli | bəli, çağıran da görür | çağıranın variable-ını dəyişmək |
| `out` | xeyr | **mütləq** təyin etməlidir | əlavə dəyər qaytarmaq |
| `in` | bəli | xeyr (yalnız oxunur) | böyük struct-ları kopyalamadan ötürmək |

Ən məşhur `out` nümunəsi `TryParse` şablonudur:

```csharp
if (int.TryParse("42", out int number))
    Console.WriteLine(number + 1);   // 43
```

### İxtiyari və adlı argument-lər

```csharp
static void Greet(string name, string greeting = "Hello")
    => Console.WriteLine($"{greeting}, {name}!");

Greet("Ada");                       // Hello, Ada!
Greet("Ada", "Hi");                 // Hi, Ada!
Greet(greeting: "Hey", name: "Ada"); // adlı argument-lər, istənilən ardıcıllıqla
```

### Yükləmə (overloading)

Parameter siyahıları fərqli olduqca bir neçə method eyni adı daşıya bilər. Compiler uyğun olanı seçir:

```csharp
static int    Area(int side)              => side * side;
static int    Area(int width, int height) => width * height;
static double Area(double radius)         => Math.PI * radius * radius;
```

Yalnız qaytarılan tipin fərqli olması kifayət etmir.

### Recursion

Method **özünü** çağıra bilər. Hər çağırış, yuxarıdakı `Square` çağırışları kimi, öz çərçivəsini alır:

```csharp
static int Factorial(int n)
{
    if (n <= 1) return 1;          // əsas hal: recursion-ı dayandırır
    return n * Factorial(n - 1);   // Factorial(4) → 4 * Factorial(3) → ...
}
```

`Factorial(4)` dörd çərçivə dərinliyində stack qurur, sonra cavablar yuxarıya doğru vurulduqca çərçivələr bir-bir götürülür: 1 → 2 → 6 → 24. Əsas hal olmasa, çərçivələr yığılmağa davam edir və stack (hər thread üçün təxminən **1 MB**) tükənir. Nəticə **tutula bilməyən** `StackOverflowException` olur: proses sadəcə ölür.

### Lokal funksiyalar

Köməkçi method-u başqa heç kimə lazım deyilsə, onu method-un **daxilində** elan edə bilərsiniz:

```csharp
static int SumOfSquares(int a, int b)
{
    return Sq(a) + Sq(b);

    static int Sq(int x) => x * x;   // yalnız SumOfSquares daxilində görünür
}
```

## Tipik səhvlər

- **Parameter dəyişikliyinin çağırana çatacağını gözləmək.** `ref` və ya `out` olmadan surəti dəyişirsiniz. Daha yaxşısı, yeni dəyəri **qaytarın**.
- **Qaytarmayan kod yolları.** `void` olmayan method `return` olmadan bağlanan `}`-ə çata bilirsə, CS0161 compilation xətası alırsınız. Hər branch-da `return` olmalıdır.
- **Əsas halı olmayan recursion** və ya heç vaxt çatılmayan əsas hal (məsələn, yalnız azalan dəyərləri yoxlayan dayanma şərtinə doğru **artaraq** saymaq).
- **Çox iş görən method-lar.** Method-u təsvir etmək üçün "və" lazımdırsa, onu bölün. Kiçik method-ları adlandırmaq, test etmək və təkrar istifadə etmək asandır.
- **Çoxlu `ref` və `out` parameter-ləri.** Tuple (`(int min, int max)`) və ya kiçik record qaytarmaq adətən daha yaxşı oxunur.

<Quiz :questions="quiz" />

**Növbəti:** [String-lər və mətn →](/foundations/strings)
