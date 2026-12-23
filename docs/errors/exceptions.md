# İstisnalar və xətaların idarəsi

<div class="tldr">
<b>Bir cümlədə</b> Nəsə səhv gedəndə kod istisna <b>atır</b>; .NET sonra uyğun <code>catch</code> tapana qədər <b>çağırış stekini çərçivə-çərçivə açır</b> və yol boyu hər <code>finally</code>-ni işə salır.
</div>

Xətalar hər real proqramın bir hissəsidir: fayllar itir, şəbəkə kəsilir, istifadəçilər mənasız şeylər yazır. İstisnalar kodunuzun **normal yolunu** **xəta yolundan** ayırır və xətanın səssizcə nəzərə alınmamasına imkan vermir. Onların stek boyu necə hərəkət etdiyini bilmək onları harada tutmalı və harada tutmamalı olduğunuzu göstərir.

## Həyatdan bənzətmə

<div class="analogy">

**Zavodun iş yerində** problem yarandığını təsəvvür edin. İşçi onu həll edə bilmir, ona görə **həyəcan ipini** çəkir. Həyəcan zəncir boyu yuxarı gedir: komanda rəhbəri, sex müdiri, zavod direktoru. Bu növ problemi **həll etməyə səlahiyyətli** ilk şəxs onunla məşğul olur. Həyəcanın yolu üstündə olan hər kəs əvvəlcə **öz iş yerini yığışdırır** (bu, `finally`-dir). Həyəcan ən yuxarıya çatsa və heç kim onu həll etməsə, bütün zavod dayanır: proqram çökür.

</div>

## İzlə: istisna steki açır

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

const steps = [
  { line: 5, text: '<code>Main</code> <code>try</code> blokuna girir və <code>LoadAge</code>-i çağırır.', stack: [{ frame: 'Main', vars: [] }], output: [] },
  { line: 17, text: '<code>LoadAge</code>-in <code>finally</code>-si olan öz <code>try</code>-ı var və <code>Parse</code>-ı çağırır.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', value: '"abc"' }] }], output: [] },
  { line: 25, badge: 'throw', text: '<code>int.Parse("abc")</code> uğurlu ola bilməz, ona görə <code>FormatException</code> <b>atır</b>. Normal icra elə burada dayanır.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', value: '"abc"' }] }, { frame: 'Parse', vars: [{ name: 's', value: '"abc"' }] }], output: [] },
  { line: 25, badge: 'catch axtarışı', text: '.NET uyğun <code>catch</code> axtarır. <code>Parse</code>-da yoxdur, ona görə onun çərçivəsi <b>götürülür</b>.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', value: '"abc"' }] }], output: [] },
  { line: 21, badge: 'finally işləyir', text: '<code>LoadAge</code>-də də <code>catch</code> yoxdur, amma <b>həmişə</b>, hətta indi də işləyən <code>finally</code> var. "cleanup" çap olunur. Sonra bu çərçivə də götürülür və <code>return</code> heç vaxt baş vermir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'LoadAge', vars: [{ name: 'text', value: '"abc"' }] }], output: ['cleanup'] },
  { line: 7, badge: 'tutuldu', text: '<code>Main</code>-də uyğun gələn <code>catch (FormatException ex)</code> var. İstisna obyekti <code>ex</code>-ə verilir.', stack: [{ frame: 'Main', vars: [{ name: 'ex', type: 'FormatException', value: '{ Message, StackTrace }' }] }], output: ['cleanup'] },
  { line: 9, text: 'İdarəedici işləyir və proqram <code>catch</code>-dən sonra adi qaydada davam edir. Heç nə çökmədi.', stack: [{ frame: 'Main', vars: [{ name: 'ex', type: 'FormatException', value: '{ Message, StackTrace }' }] }], output: ['cleanup', "Bad input: The input string 'abc' was not in a correct format."] }
]

const quiz = [
  { q: '<code>finally</code> bloku nə vaxt işləyir?', options: ['Yalnız istisna olmayanda', 'Yalnız istisna olanda', 'Həmişə: try uğurlu olsa da, istisna atsa da, qayıtsa da', 'Yalnız Debug qurulmasında'], answer: 2, why: 'finally hər çıxış yolunda işləyir və elə buna görə təmizlik üçün uyğundur. (Yeganə istisnalar prosesin çökməsi və ya <code>Environment.FailFast</code>-dır.)' },
  { q: '<code>catch (Exception ex) { throw ex; }</code> ilə nə problem var?', options: ['Heç nə', 'Stek izini sıfırlayır və xətanın haradan gəldiyini gizlədir', 'Kompilyasiya olunmur', 'İstisnanı udur'], answer: 1, why: 'Yenidən atmaq və orijinal stek izini saxlamaq üçün sadəcə <code>throw;</code> yazın.' },
  { q: 'catch blokları hansı ardıcıllıqla yazılmalıdır?', options: ['Ümumidən konkretə', 'Konkretdən ümumiyə', 'Əlifba sırası ilə', 'Fərqi yoxdur'], answer: 1, why: 'İlk uyğun catch qalib gəlir. Birinci <code>catch (Exception)</code> yazsanız, hər şeyi tutar və kompilyator ondan sonrakı konkret catch-ləri rədd edər.' },
  { q: 'İstifadəçi yaş xanasına "abc" yazır. Daha yaxşı yanaşma hansıdır?', options: ['try/catch içində <code>int.Parse</code>', '<code>int.TryParse</code>, false qaytararsa mesaj göstərmək', 'Qoy çöksün', 'Ən yuxarıda Exception tutmaq'], answer: 1, why: 'Yanlış istifadəçi girişi gözlənilən haldır, istisnai deyil. TryParse onu istisnanın xərci və səs-küyü olmadan idarə edir.' }
]
</script>

<Stepper title="Ən yaxın catch-ə qədər açılma" :code="code" :steps="steps" :showHeap="false" />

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
catch (IOException ex) when (ex.HResult == 32)   // istisna filtri
{
    Console.WriteLine("File is in use");
}
finally
{
    Console.WriteLine("Runs no matter what");
}
```

- **Ən konkret** tipləri əvvəl tutun.
- `when` filtrləri əvvəlcə steki açmadan tutub-tutmamağa qərar verir. Bu, sazlama və loq üçün daha əlverişlidir.

### `using`: asanlaşdırılmış finally

Resurs saxlayan hər şey (fayl, bağlantı və ya kilid) `IDisposable` reallaşdırır. `using` istisna atılsa belə `Dispose()`-un işləyəcəyinə zəmanət verir:

```csharp
using var stream = File.OpenRead(path);   // əhatə dairəsinin sonunda dispose olunur
```

Kompilyator bunu `try/finally`-yə çevirir. Bax: [Zibil yığımı və azad etmə](/memory/garbage-collection).

### İstisna atmaq

```csharp
public void Withdraw(decimal amount)
{
    ArgumentOutOfRangeException.ThrowIfNegativeOrZero(amount);
    if (amount > Balance)
        throw new InvalidOperationException("Insufficient funds.");
}
```

Problemi təsvir edən tip seçin:

| İstisna | Nə vaxt |
|---|---|
| `ArgumentException` / `ArgumentNullException` / `ArgumentOutOfRangeException` | çağıran yanlış arqument ötürüb |
| `InvalidOperationException` | obyekt buna icazə verilən vəziyyətdə deyil |
| `NotSupportedException` | bu əməliyyat burada heç vaxt işləməyəcək |
| `KeyNotFoundException`, `FileNotFoundException` ... | konkret bir şey yoxdur |
| öz `class OrderLockedException : Exception` sinfiniz | çağıranların ayrıca tutmaq istəyəcəyi domen xətası |

### Yenidən atmaq və bükmək

```csharp
catch (SqlException ex)
{
    logger.LogError(ex, "Saving order {Id} failed", id);
    throw;                                       // eyni istisna, orijinal stek izi
}

catch (HttpRequestException ex)
{
    throw new PaymentFailedException("Gateway unavailable", ex);   // səbəbi InnerException kimi saxla
}
```

### Harada tutmalı

İstisnanı yalnız **faydalı bir şey edə biləcəyiniz** yerdə tutun: yenidən cəhd etmək, ehtiyat variantdan istifadə etmək, istifadəçiyə anlaşılan mesaj göstərmək və ya kontekst əlavə etmək. Qalan hər yerdə qoyun yuxarı getsin. Tətbiqlərdə ən yuxarıda xətanı loqa yazan və təmiz cavab qaytaran **bir qlobal idarəedici** olmalıdır (məsələn, ASP.NET Core-un istisna middleware-i).

### İstisnalar və gözlənilən uğursuzluqlar

İstisnalar nisbətən **bahalıdır** (stek izini tutmaq) və "gözlənilməz bir şey baş verdi" mənasını verməlidir. Müntəzəm gözlədiyiniz uğursuzluqlar üçün (yoxlama, "tapılmadı", istifadəçi girişini təhlil etmək) qaytarılan dəyərlərə üstünlük verin: `TryParse`, `TryGetValue`, `null` və ya nəticə tipi.

## Tipik səhvlər

- **İstisnaları udmaq.** `catch { }` səhvləri gizlədir. Heç olmasa onları loqa yazın.
- **`throw ex;`** stek izini itirir. `throw;` yazın.
- **Hər yerdə `Exception` tutmaq.** Sonda düzəldilməli olan `NullReferenceException` kimi səhvləri "idarə etmiş" olursunuz.
- **İdarəetmə axını üçün istisnalar.** Açarın mövcudluğunu yoxlamaq üçün try/catch istifadə etmək yavaş və səs-küylüdür. `TryGetValue` istifadə edin.
- **Müşahidə olunmayan async istisnalar.** Await olunmayan `Task`-da və ya `async void`-də baş verən istisna itə və ya prosesi çökdürə bilər. Task-larınızı həmişə `await` edin.

<Quiz :questions="quiz" />

**Növbəti:** [Axınlar, kilidlər və axın təhlükəsizliyi →](/concurrency/threads-and-locks)
