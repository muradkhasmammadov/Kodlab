# `Span<T>` və memory

<div class="tldr">
<b>Bir cümlədə</b> <code>Span&lt;T&gt;</code> mövcud yaddaş parçasına (array-in bir hissəsinə, string-ə, stack buffer-inə) açılan <b>pəncərədir</b> və onu <b>kopyalamadan və yaddaş allocate etmədən</b> oxumağa və hissələrə bölməyə imkan verir.
</div>

Çoxlu kod məlumatı parçalara bölür: CSV sətrini təhlil etmək, bayt array-indən başlıq oxumaq, sətri kəsmək. Klassik üsul, `Substring` və `Split`, **hər parça üçün yeni object-lər** yaradır və qaynar loop-da bu allocation-lar garbage collector-u məşğul saxlayır. Span-lar isə orijinal məlumatın dilimləri üzərində işləməyə imkan verir.

## Həyatdan bənzətmə

<div class="analogy">

Kitabdan **bir abzası** dostunuzla paylaşmaq istəyirsiniz. `Substring` həmin abzası yeni vərəqə **surətini çıxarmaqdır**: kağız (yaddaş) və vaxt aparır. Span isə **xətkeşli əlfəcindir**: "12-ci səhifə, 4-cü sətirdən, 6 sətir uzunluğunda". Heç nə kopyalanmır. Dostunuz birbaşa orijinal kitabdan oxuyur.

Bir şərt var: əlfəcin yalnız kitab hələ masanın üstündə olduqca keçərlidir. Elə buna görə span-ların harada yaşaya biləcəyi barədə sərt qaydalar var.

</div>

## İzlə: kopyalamadan dilimləmək

<script setup>
const code = `string line = "2026-05-17,Ada,42";

// klassik: 3 yeni sətir
string[] parts = line.Split(',');

// span: sıfır yeni sətir
ReadOnlySpan<char> s = line;
int comma = s.IndexOf(',');
ReadOnlySpan<char> date = s[..comma];
int age = int.Parse(s[(s.LastIndexOf(',') + 1)..]);`

const L = { id: '#1', type: 'string', value: '"2026-05-17,Ada,42"' }
const P = [{ id: '#2', type: 'string[]', fields: [{ name: '[0]', ref: '#3' }, { name: '[1]', ref: '#4' }, { name: '[2]', ref: '#5' }] }, { id: '#3', type: 'string', value: '"2026-05-17"' }, { id: '#4', type: 'string', value: '"Ada"' }, { id: '#5', type: 'string', value: '"42"' }]
const steps = [
  { line: 1, text: 'Heap-də bir string.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }] }], heap: [L], output: [] },
  { line: 4, badge: '4 allocation', text: '<code>Split</code> hər parçanı <b>yeni string-ə</b> kopyalayır, üstəlik onları saxlamaq üçün yeni array yaradır. Bir dəfə problem deyil, amma saniyədə milyon dəfə bahadır.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }, { name: 'parts', ref: '#2' }] }], heap: [L, ...P], output: [] },
  { line: 7, badge: '0 allocation', text: '<code>ReadOnlySpan&lt;char&gt;</code> stack-də saxlanılan sadəcə <b>göstərici + uzunluqdur</b>. O, mövcud sətrin <b>içinə</b> işarə edir.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }, { name: 'parts', ref: '#2' }, { name: 's', type: 'Span', value: '#1 [0..17]' }] }], heap: [L, ...P], output: [] },
  { line: 9, badge: '0 allocation', text: 'Dilimləmə <b>eyni simvollar</b> üzərində daha bir kiçik pəncərə, <code>[0..10]</code>, yaradır. Heç nə kopyalanmır.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }, { name: 'parts', ref: '#2' }, { name: 's', type: 'Span', value: '#1 [0..17]' }, { name: 'date', type: 'Span', value: '#1 [0..10]' }] }], heap: [L, ...P], output: [] },
  { line: 10, badge: '0 allocation', text: '<code>int.Parse</code> span-ı birbaşa qəbul edir, ona görə ədəd birbaşa orijinal mətndən oxunur. Heap-ə heç nə əlavə olunmadı.', stack: [{ frame: 'Main', vars: [{ name: 'line', ref: '#1' }, { name: 'parts', ref: '#2' }, { name: 'date', type: 'Span', value: '#1 [0..10]' }, { name: 'age', type: 'int', value: '42' }] }], heap: [L, ...P], output: [] }
]

const quiz = [
  { q: '<code>array.AsSpan(2, 3)</code> nə allocate edir?', options: ['Yeni 3 elementli array', 'Heç nə: bu, mövcud array üzərində görünüşdür', 'Stack-də surət', 'String'], answer: 1, why: 'Span göstərici və uzunluqdur. Dilimləmə heç vaxt məlumatı kopyalamır.' },
  { q: '<code>Span&lt;T&gt;</code> niyə class-ın field-i ola bilməz?', options: ['Çox böyükdür', 'O, stack-də qalmalı olan ref struct-dır, ona görə işarə etdiyi yaddaşdan çox yaşaya bilməz', 'Class-lar struct saxlaya bilməz', 'Compiler səhvidir'], answer: 1, why: 'Span stack yaddaşına işarə edə bilər. Onu heap-də saxlamaq azad olunmuş yaddaşa işarə etməsinə səbəb ola bilər. Saxlamaq üçün <code>Memory&lt;T&gt;</code> istifadə edin.' },
  { q: '<code>await</code> boyunca və ya class field-ində hansı tipdən istifadə edirsiniz?', options: ['<code>Span&lt;T&gt;</code>', '<code>Memory&lt;T&gt;</code>', '<code>stackalloc</code>', '<code>ref T</code>'], answer: 1, why: 'Memory&lt;T&gt; heap-də yaşaya bilən adi struct-dır. Onun üzərində sinxron işləmək lazım olanda <code>.Span</code> çağırın.' },
  { q: '<code>var span = arr.AsSpan();</code> üzərində <code>span[0] = 9</code> nəyi dəyişir?', options: ['Yalnız span-ı', 'Orijinal array-i', 'Heç nəyi', 'Surəti'], answer: 1, why: 'Span array-in yaddaşına açılan pəncərədir, ona görə yazılar array-ə gedir.' }
]
</script>

<Stepper title="Split və Span" :code="code" :steps="steps" />

## Dərinə

### Span yaratmaq

```csharp
int[] numbers = { 1, 2, 3, 4, 5 };
Span<int> all     = numbers;                 // array-dən gizli çevrilmə
Span<int> middle  = numbers.AsSpan(1, 3);    // { 2, 3, 4 }, surət yox, pəncərə
middle[0] = 20;                              // numbers indi { 1, 20, 3, 4, 5 }-dir

ReadOnlySpan<char> text = "hello world";     // sətirlər yalnız oxunan span verir
ReadOnlySpan<char> word = text[6..];         // "world"

Span<byte> buffer = stackalloc byte[256];    // stack-də yaddaş: heç bir GC yoxdur
```

### Span-lar niyə məhdudlaşdırılıb: `ref struct`

`Span<T>` **ref struct**-dır. O, yalnız stack-də yaşaya bilər və bu, onun işarə etdiyi yaddaşdan (özü də `stackalloc` buffer-i ola bilər) heç vaxt çox yaşamayacağına zəmanət verir. Ona görə span:

- class-da və ya adi struct-da field ola bilməz,
- qutuya qoyula və ya lambda tərəfindən tutula bilməz,
- `await` və ya `yield` boyunca istifadə oluna bilməz.

Bunlardan hər hansı biri lazım olanda **`Memory<T>`** / **`ReadOnlyMemory<T>`** istifadə edin, sonra sinxron kodun içində `.Span` çağırın.

### Hər yerdə span dostu API-lər

BCL-in çoxu indi span qəbul edir:

```csharp
int.TryParse(span, out int n);
Encoding.UTF8.GetBytes(chars, bytes);
stream.Read(buffer);                         // Span<byte> yükləməsi
string.Create(len, state, (span, s) => { }); // sətri yerindəcə qur
foreach (Range r in text.Split(',')) { }     // .NET 9: span üzərində allocation-ız split
```

### Buffer icarəsi: `ArrayPool<T>`

Stack üçün çox böyük olan buffer-lər üçün yaddaş allocate etmək əvəzinə icarəyə götürüb qaytarın:

```csharp
byte[] rented = ArrayPool<byte>.Shared.Rent(64 * 1024);
try
{
    int read = await stream.ReadAsync(rented.AsMemory(0, 64 * 1024));
    Process(rented.AsSpan(0, read));
}
finally
{
    ArrayPool<byte>.Shared.Return(rented);
}
```

### Qazanc harada realdır

Span-lar **qaynar yollarda** parlayır: təhlilçilər, serializer-lər, şəbəkə protokolları, log, milyonlarla dəfə işləyən hər şey. ASP.NET Core, `System.Text.Json` və Kestrel onlardan elə orada geniş istifadə edir. Hər request-də bir dəfə işləyən adi biznes kodu üçün daha aydın versiya (`Split`, `Substring`) adətən kifayətdir. **Əvvəlcə ölçün** (bax: [Benchmark](/performance/benchmarking)).

### Əlaqəli alətlər

| Alət | İstifadə |
|---|---|
| `stackalloc` | kiçik müvəqqəti buffer-lər (təxminən 1 KB-dan az saxlayın) |
| `ArrayPool<T>` | böyük müvəqqəti buffer-lər, təkrar istifadə olunur |
| `Memory<T>` | saxlaya və ya `async` ilə istifadə edə biləcəyiniz dilim |
| `MemoryMarshal`, `Unsafe` | qabaqcıl, aşağı səviyyəli yenidən şərh (nadir hallarda lazımdır) |
| `SearchValues<T>` | çox sürətli "bu simvol dəstdədirmi?" yoxlamaları |

## Tipik səhvlər

- **`stackalloc` yaddaşı üzərində span qaytarmaq.** Compiler bunu bloklayır, çünki həmin yaddaş method-la birlikdə ölür.
- **Böyük `stackalloc`.** Stack təxminən 1 MB-dır. Böyük buffer `StackOverflowException`-a səbəb olur. `ArrayPool` istifadə edin.
- **Span-ların yazını orijinala ötürdüyünü unutmaq.** Span-ı dəyişmək orijinal array-i dəyişir.
- **Hər yerdə `.ToString()` / `.ToArray()` ilə geri çevirmək**, bu da allocation-ları geri gətirir.
- **Ölçmədən optimallaşdırmaq.** Span-lar mürəkkəblik əlavə edir. Onları profiler allocation-ların vacib olduğunu göstərən yerdə istifadə edin.

<Quiz :questions="quiz" />

**Növbəti:** [JIT və tiered compilation →](/performance/jit-and-tiered-compilation)
