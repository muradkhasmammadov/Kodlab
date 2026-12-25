# Exception-lar və error handling

<div class="tldr">
<b>Bir cümlədə</b> Nəsə səhv gedəndə kod exception <b>atır</b>; .NET sonra uyğun <code>catch</code> tapana qədər <b>call stack-i çərçivə-çərçivə açır</b> və yol boyu hər <code>finally</code>-ni işə salır.
</div>

Xətalar hər real proqramın bir hissəsidir: fayllar itir, şəbəkə kəsilir, istifadəçilər mənasız şeylər yazır. Exception-lar kodunuzun **normal yolunu** **xəta yolundan** allocate edir və xətanın səssizcə nəzərə alınmamasına imkan vermir. Onların stack boyu necə hərəkət etdiyini bilmək onları harada tutmalı və harada tutmamalı olduğunuzu göstərir.

## Real bənzətmə

<div class="analogy">

**Zavodun iş yerində** problem yarandığını təsəvvür edin. İşçi onu həll edə bilmir, ona görə **həyəcan ipini** çəkir. Həyəcan zəncir boyu yuxarı gedir: komanda rəhbəri, sex müdiri, zavod direktoru. Bu növ problemi **həll etməyə səlahiyyətli** ilk şəxs onunla məşğul olur. Həyəcanın yolu üstündə olan hər kəs əvvəlcə **öz iş yerini yığışdırır** (bu, `finally`-dir). Həyəcan ən yuxarıya çatsa və heç kim onu həll etməsə, bütün zavod dayanır: proqram çökür.

</div>

## İzlə: exception stack-i açır

<script setup>
const code = `static void Main()
{
    try
    {
        Console.WriteLine(LoadAge("abc"));
    }
    catch (FormatException ex)
    {
        Console.WriteLine($"Bad input: {ex.Message}");
    }
}

static int LoadAge(string text)
{
    try
    {
        return Parse(text);
    }
    finally
    {
        Console.WriteLine("cleanup");
    }
}

static int Parse(string s) => int.Parse(s);`

// Memory: "abc" is a string object; the exception is an ordinary object created at the throw.
const STR = { id: '#1', type: 'string', value: '"abc"' }
const EXC = { id: '#2', type: 'FormatException', fields: [{ name: 'Message', value: '"The input string \'abc\' was not in a correct format."' }, { name: 'StackTrace', value: 'Parse ← LoadAge ← Main' }] }

const steps = [
  { line: 5, text: '<code>Main</code> <code>try</code> blokuna girir və <code>LoadAge</code>-i çağırır.', stack: [{ frame: 'Main', vars: [] }], heap: [STR], output: [] },
  { line: 17, text: '<code>LoadAge</code>-in <code>finally</code>-si olan öz <code>try</code>-ı var və <code>Parse</code>-ı çağırır.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', type: 'string', ref: '#1' }] }], heap: [STR], output: [] },
  { line: 25, badge: 'throw', text: '<code>int.Parse("abc")</code> uğurlu ola bilməz, ona görə <code>FormatException</code> <b>atır</b>. Normal icra elə burada dayanır. Exception da adi object-dir: <code>throw</code> anında heap-də yaranır və mesajı, stack trace-i saxlayır.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', type: 'string', ref: '#1' }] }, { frame: 'Parse', vars: [{ name: 's', type: 'string', ref: '#1' }] }], heap: [STR, EXC], output: [] },
  { line: 25, badge: 'catch axtarışı', text: '.NET uyğun <code>catch</code> axtarır. <code>Parse</code>-da yoxdur, ona görə onun çərçivəsi <b>götürülür</b>.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', type: 'string', ref: '#1' }] }], heap: [STR, EXC], output: [] },
  { line: 21, badge: 'finally işləyir', text: '<code>LoadAge</code>-də də <code>catch</code> yoxdur, amma <b>həmişə</b>, hətta indi də işləyən <code>finally</code> var. "cleanup" çap olunur. Sonra bu çərçivə də götürülür və <code>return</code> heç vaxt baş vermir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', type: 'string', ref: '#1' }] }], heap: [STR, EXC], output: ['cleanup'] },
  { line: 7, badge: 'tutuldu', text: '<code>Main</code>-də uyğun gələn <code>catch (FormatException ex)</code> var. Exception object-i <code>ex</code>-ə verilir. <code>ex</code> sadəcə heap-dəki həmin exception object-inə reference-dir.', stack: [{ frame: 'Main', vars: [{ name: 'ex', type: 'FormatException', ref: '#2' }] }], heap: [STR, EXC], output: ['cleanup'] },
  { line: 9, text: 'Handler işləyir və proqram <code>catch</code>-dən sonra adi qaydada davam edir. Heç nə çökmədi.', stack: [{ frame: 'Main', vars: [{ name: 'ex', type: 'FormatException', ref: '#2' }] }], heap: [STR, EXC], output: ['cleanup', "Bad input: The input string 'abc' was not in a correct format."] }
]

const quiz = [
  { q: '<code>finally</code> bloku nə vaxt işləyir?', options: ['Yalnız exception olmayanda', 'Yalnız exception olanda', 'Həmişə: try uğurlu olsa da, exception atsa da, qayıtsa da', 'Yalnız Debug build-ində'], answer: 2, why: 'finally hər çıxış yolunda işləyir və elə buna görə təmizlik üçün uyğundur. (Yeganə exception-lar prosesin çökməsi və ya <code>Environment.FailFast</code>-dır.)' },
  { q: '<code>catch (Exception ex) { throw ex; }</code> ilə nə problem var?', options: ['Heç nə', 'Stack trace-i sıfırlayır və xətanın haradan gəldiyini gizlədir', 'Compile olunmur', 'Exception-ı udur'], answer: 1, why: 'Yenidən atmaq və orijinal stack trace-i saxlamaq üçün sadəcə <code>throw;</code> yazın.' },
  { q: 'catch blokları hansı ardıcıllıqla yazılmalıdır?', options: ['Ümumidən konkretə', 'Konkretdən ümumiyə', 'Əlifba sırası ilə', 'Fərqi yoxdur'], answer: 1, why: 'İlk uyğun catch qalib gəlir. Birinci <code>catch (Exception)</code> yazsanız, hər şeyi tutar və compiler ondan sonrakı konkret catch-ləri rədd edər.' },
  { q: 'İstifadəçi yaş xanasına "abc" yazır. Daha yaxşı yanaşma hansıdır?', options: ['try/catch içində <code>int.Parse</code>', '<code>int.TryParse</code>, false qaytararsa mesaj göstərmək', 'Qoy çöksün', 'Ən yuxarıda Exception tutmaq'], answer: 1, why: 'Yanlış istifadəçi girişi gözlənilən haldır, istisnai deyil. TryParse onu exception-ın xərci və səs-küyü olmadan idarə edir.' }
]
</script>

<Stepper title="Ən yaxın catch-ə qədər açılma" :code="code" :steps="steps" />

## Dərinə

### try / catch / finally

```csharp
try
{
    var text = File.ReadAllText(path);
}
catch (FileNotFoundException)
{
    Console.WriteLine("No such file");
}
catch (IOException ex) when (ex.HResult == 32)   // exception filtri
{
    Console.WriteLine("File is in use");
}
finally
{
    Console.WriteLine("Runs no matter what");
}
```

- **Ən konkret** tipləri əvvəl tutun.
- `when` filtrləri əvvəlcə stack-i açmadan tutub-tutmamağa qərar verir. Bu, debugging və log üçün daha əlverişlidir.

### `using`: asanlaşdırılmış finally

Resurs saxlayan hər şey (fayl, bağlantı və ya lock) `IDisposable` reallaşdırır. `using` exception atılsa belə `Dispose()`-un işləyəcəyinə zəmanət verir:

```csharp
using var stream = File.OpenRead(path);   // əhatə dairəsinin sonunda dispose olunur
```

Compiler bunu `try/finally`-yə çevirir. Bax: [Garbage collection və Dispose](/memory/garbage-collection).

### Exception atmaq

```csharp
public void Withdraw(decimal amount)
{
    ArgumentOutOfRangeException.ThrowIfNegativeOrZero(amount);
    if (amount > Balance)
        throw new InvalidOperationException("Insufficient funds.");
}
```

Problemi təsvir edən tip seçin:

| Exception | Nə vaxt |
|---|---|
| `ArgumentException` / `ArgumentNullException` / `ArgumentOutOfRangeException` | çağıran yanlış argument ötürüb |
| `InvalidOperationException` | object buna icazə verilən vəziyyətdə deyil |
| `NotSupportedException` | bu əməliyyat burada heç vaxt işləməyəcək |
| `KeyNotFoundException`, `FileNotFoundException` ... | konkret bir şey yoxdur |
| öz `class OrderLockedException : Exception` class-ınız | çağıranların ayrıca tutmaq istəyəcəyi domen xətası |

### Yenidən atmaq və bükmək

```csharp
catch (SqlException ex)
{
    logger.LogError(ex, "Saving order {Id} failed", id);
    throw;                                       // eyni exception, orijinal stack trace
}

catch (HttpRequestException ex)
{
    throw new PaymentFailedException("Gateway unavailable", ex);   // səbəbi InnerException kimi saxla
}
```

### Harada tutmalı

Exception-ı yalnız **faydalı bir şey edə biləcəyiniz** yerdə tutun: yenidən cəhd etmək, ehtiyat variantdan istifadə etmək, istifadəçiyə anlaşılan mesaj göstərmək və ya kontekst əlavə etmək. Qalan hər yerdə qoyun yuxarı getsin. Tətbiqlərdə ən yuxarıda xətanı log-a yazan və təmiz cavab qaytaran **bir qlobal handler** olmalıdır (məsələn, ASP.NET Core-un exception middleware-i).

### Exception-lar və gözlənilən uğursuzluqlar

Exception-lar nisbətən **bahalıdır** (stack trace-i tutmaq) və "gözlənilməz bir şey baş verdi" mənasını verməlidir. Müntəzəm gözlədiyiniz uğursuzluqlar üçün (yoxlama, "tapılmadı", istifadəçi girişini təhlil etmək) qaytarılan dəyərlərə üstünlük verin: `TryParse`, `TryGetValue`, `null` və ya nəticə tipi.

## Tipik səhvlər

- **Exception-ları udmaq.** `catch { }` səhvləri gizlədir. Heç olmasa onları log-a yazın.
- **`throw ex;`** stack trace-i itirir. `throw;` yazın.
- **Hər yerdə `Exception` tutmaq.** Sonda düzəldilməli olan `NullReferenceException` kimi səhvləri "idarə etmiş" olursunuz.
- **Control flow üçün exception-lar.** Açarın mövcudluğunu yoxlamaq üçün try/catch istifadə etmək yavaş və səs-küylüdür. `TryGetValue` istifadə edin.
- **Müşahidə olunmayan async exception-lar.** Await olunmayan `Task`-da və ya `async void`-də baş verən exception itə və ya prosesi çökdürə bilər. Task-larınızı həmişə `await` edin.

<Quiz :questions="quiz" />

**Növbəti:** [Thread-lər, lock-lar və thread safety →](/concurrency/threads-and-locks)
