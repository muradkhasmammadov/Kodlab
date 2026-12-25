# async/await və Task-lar

<div class="tldr">
<b>Bir cümlədə</b> <code>await</code> <b>"bu yavaş iş bitənə qədər thread-i burax, qoy başqa işlə məşğul olsun; iş bitəndə bura qayıt"</b> deməkdir. Bu, işləri paralel icra etmək haqqında yox, <b>boş-boşuna gözləməmək</b> haqqındadır.
</div>

## Real bənzətmə

<div class="compare">
<div>

### Bloklama (sinxron)
Ofisiant sifarişinizi alır, mətbəxə gedir və pizzanız hazır olana qədər aşpaza baxaraq **15 dəqiqə orada dayanır**. Qalan bütün masalar gözləyir. Daha çox qonağa xidmət etmək üçün daha çox ofisiant (thread) işə götürməlisiniz. Bu bahadır.

</div>
<div>

### async / await
Ofisiant sifarişinizi mətbəxə verir və **başqa masalara xidmət etməyə gedir**. Pizza hazır olanda mətbəx zəng çalır və onu sizə **istənilən boş ofisiant** gətirir. Bir neçə ofisiant bütöv restorana xidmət edə bilər.

</div>
</div>

**Ofisiant** thread-dir. **Mətbəx** yavaş I/O-dur: veb request, verilənlər bazası, fayl. **Zəng** isə `Task`-ın tamamlanmasıdır.

## `await`-in səyahəti

<script setup>
const stages = [
  { title: 'Method başlayır', text: '<code>async</code> method ilk <code>await</code>-ə çatana qədər, adi method kimi, çağıranın thread-ində <b>sinxron</b> işləyir.' },
  { title: 'Yavaş I/O başlayır', text: '<code>client.GetStringAsync(url)</code> request-i şəbəkə kartına göndərir və dərhal <b>Task</b> qaytarır: gələcək nəticənin vədi. <b>Heç bir thread şəbəkəni gözləmir.</b> Məlumat gələndə əməliyyat sistemi xəbər verəcək.' },
  { title: 'await: fasilə', text: 'Task hələ bitməyib, ona görə method <b>lokal variable-larını və mövqeyini</b> (compiler-in yaratdığı state machine-də) saxlayır, "sonra məni davam etdir" qeydiyyatı edir və çağırana <b>qayıdır</b>. Thread indi <b>boşdur</b>.' },
  { title: 'Thread başqa iş görür', text: 'Veb serverdə həmin thread başqa sorğuları idarə etməyə davam edir. UI tətbiqində pəncərə cavab verməyə və yenidən çəkilməyə davam edir. Heç nə ilişib qalmır.' },
  { title: 'I/O tamamlanır', text: 'Məlumat gəlir. ƏS .NET-ə xəbər verir və Task tamamlanmış kimi qeyd olunur. Davam (method-un "qalan hissəsi") thread pool-da (UI tətbiqlərində isə UI thread-ində) planlaşdırılır.' },
  { title: 'Method davam edir', text: 'Method bütün lokal variable-ları bərpa olunmuş halda <b><code>await</code>-dən dərhal sonra</b> davam edir və <code>await</code> sizə nəticəni verir. Bu, əvvəlkindən <b>fərqli thread-də</b> ola bilər. Siz bunu hiss etmirsiniz, çünki kod adi kod kimi yuxarıdan aşağı oxunur.' }
]

const code = `async Task<int> GetLengthAsync()
{
    Log("1. start");
    string html = await http.GetStringAsync(url);
    Log("4. resumed");
    return html.Length;
}

Task<int> t = GetLengthAsync();
Log("2. caller keeps going");
Log("3. doing other work…");
int len = await t;
Log($"5. length = {len}");`

// Memory: Tasks and the suspended method's state machine are heap objects.
const HT = (st, res) => ({ id: '#1', type: 'Task<string>', fields: [{ name: 'status', value: st }, ...(res ? [{ name: 'result', ref: '#5' }] : [])] })
const SM = (html, g) => ({ id: '#2', type: 'GetLengthAsync state', fields: [{ name: 'resume at', value: 'await #1' }, html ? { name: 'html', ref: '#5' } : { name: 'html', value: '?' }, { name: 'awaiting', ref: '#1' }], garbage: g })
const TI = (st, res) => ({ id: '#3', type: 'Task<int>', fields: [{ name: 'status', value: st }, ...(res ? [{ name: 'result', value: res }] : [])] })
const MS = (g) => ({ id: '#4', type: 'Main state', fields: [{ name: 'awaiting', ref: '#3' }, { name: 'len', value: '?' }], garbage: g })
const HTML = { id: '#5', type: 'string', value: '"<html>…"' }

const steps = [
  { line: 9, badge: 'Thread #1 məşğuldur', text: 'Çağıran async method-u çağırır. O, əvvəlcə Thread #1-də <b>sinxron</b> işləyir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [] }], heap: [], output: [] },
  { line: 3, badge: 'Thread #1 məşğuldur', text: 'Bu birinci sətir dərhal, çağıranın thread-ində işləyir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [] }], heap: [], output: ['1. start'] },
  { line: 4, badge: 'Thread #1 məşğuldur', text: 'HTTP request-i göndərilir və <b>Task</b> qayıdır. O, <b>tamamlanmayıb</b>, ona görə <code>await</code>-ə çatırıq… Heap-də ilk <b>Task</b> object-i yaranır: o, gələcək nəticənin yeridir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [{ name: 'html', type: 'string', value: '?' }] }], heap: [HT('işləyir')], output: ['1. start'] },
  { line: 9, badge: 'GetLengthAsync dayandı', text: '…ona görə method <b>dayanır</b>. Onun vəziyyəti heap-də saxlanılır, çərçivəsi stack-dən çıxır və çağırana <b>bitməmiş Task qaytarır</b>. Heç bir thread şəbəkəni gözləyərək bloklanmayıb! Heap-ə baxın: dayanmış method-un variable-ları və "harada qaldım" məlumatı <b>state machine</b> object-inə (#2) köçüb.', stack: [{ frame: 'Main', vars: [{ name: 't', type: 'Task<int>', ref: '#3' }] }], heap: [HT('işləyir'), SM(), TI('işləyir')], output: ['1. start'] },
  { line: 10, badge: 'Thread #1 başqa iş üçün boşdur', text: 'Yükləmə arxa fonda (şəbəkə avadanlığında, heç bir thread olmadan) gedərkən çağıran <b>işləməyə davam edir</b>.', stack: [{ frame: 'Main', vars: [{ name: 't', type: 'Task<int>', ref: '#3' }] }], heap: [HT('işləyir'), SM(), TI('işləyir')], output: ['1. start', '2. caller keeps going'] },
  { line: 11, badge: 'Thread #1 başqa iş üçün boşdur', text: 'Faydalı iş yükləmə ilə eyni vaxtda görülür. async-in bütün mənası budur.', stack: [{ frame: 'Main', vars: [{ name: 't', type: 'Task<int>', ref: '#3' }] }], heap: [HT('işləyir'), SM(), TI('işləyir')], output: ['1. start', '2. caller keeps going', '3. doing other work…'] },
  { line: 12, badge: 'Main dayandı', text: 'İndi çağırana nəticə həqiqətən lazımdır. O, <code>t</code>-ni <code>await</code> edir, ona görə <b>Main də dayanır</b> və thread pool-a qayıdır. Main-in vəziyyəti də heap-ə köçür (#4).', stack: [], heap: [HT('işləyir'), SM(), TI('işləyir'), MS()], output: ['1. start', '2. caller keeps going', '3. doing other work…'] },
  { line: 5, badge: 'Thread #4 davam etdirdi', text: 'Yükləmə bitir! Thread pool-dan bir thread (bəlkə <b>başqası</b>, burada #4) <code>GetLengthAsync</code>-i <code>html</code> doldurulmuş halda <b>öz await-indən dərhal sonra</b> davam etdirir.', stack: [{ frame: 'GetLengthAsync', vars: [{ name: 'html', type: 'string', ref: '#5' }] }], heap: [HT('bitib', true), SM(true), TI('işləyir'), MS(), HTML], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed'] },
  { line: 6, badge: 'Thread #4', text: 'Method qayıdır. Onun Task-ı <b>1256</b> dəyəri ilə tamamlanır.', stack: [{ frame: 'GetLengthAsync', vars: [{ name: 'html', type: 'string', ref: '#5' }] }], heap: [HT('bitib', true), SM(true), TI('bitib', '1256'), MS(), HTML], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed'] },
  { line: 13, badge: 'Thread #4', text: 'Bu tamamlanma <code>Main</code>-i davam etdirir. <code>await t</code> 1256 dəyərini verir. Kod iki dəfə dayandırılıb davam etdirilsə də, yuxarıdan aşağı oxunur. İşi bitmiş state machine-lərə artıq heç kim reference saxlamır, onlar garbage olur.', stack: [{ frame: 'Main', vars: [{ name: 'len', type: 'int', value: '1256' }] }], heap: [TI('bitib', '1256'), MS(true)], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed', '5. length = 1256'] }
]

const quiz = [
  { q: 'Task hələ bitməyibsə, <code>await</code> nə edir?', options: ['Bitənə qədər thread-i bloklayır', 'Yeni thread başladır', 'Method-u dayandırır, thread-i azad edir, sonra davam etdirir', 'Exception atır'], answer: 2, why: 'Əsas ideya budur: thread boş oturmaq əvəzinə geri verilir.' },
  { q: '<code>async</code> özü kodu arxa fon thread-ində işlədirmi?', options: ['Bəli', 'Xeyr: ilk tamamlanmamış <code>await</code>-ə qədər sinxron işləyir'], answer: 1, why: '<code>async</code> keyword yalnız method-un içində <code>await</code>-ə icazə verir. Prosessor yükü ağır olan işi başqa thread-ə köçürmək üçün <code>Task.Run</code> istifadə edin.' },
  { q: 'Task üzərində <code>.Result</code> / <code>.Wait()</code> niyə təhlükəlidir?', options: ['Yazmaq daha yavaşdır', 'Thread-i bloklayır, UI və ya köhnə ASP.NET tətbiqlərində isə deadlock yarada bilər', 'Exception-ları buraxır', 'Compiler icazə vermir'], answer: 1, why: 'Async kodda bloklama thread-i israf edir və davam məhz blokladığınız thread-ə ehtiyac duyarsa, deadlock yarada bilər. "Sona qədər async" yazın.' }
]
</script>

<FlowAnim title="await-də nə baş verir" :stages="stages" />

## Kodu addım-addım izləyin

Konsol sətirlərinin **ardıcıllığına** və hansı thread-in nə etdiyini göstərən **nişana** baxın.

<Stepper :code="code" :steps="steps" :speed="2600" />

## Dərinə

### `Task` nədir?

`Task` (və ya `Task<T>`) **gələcəkdə bitəcək işi** təmsil edən object-dir. Onu qəbz kimi düşünün. Siz:

- onun bitib-bitmədiyini yoxlaya bilərsiniz (`IsCompleted`),
- nəticəni (və ya exception-ı) almaq üçün onu `await` edə bilərsiniz,
- bir neçəsini birləşdirə bilərsiniz: `await Task.WhenAll(t1, t2)` onları **eyni vaxtda** işlədir.

### Compiler method-unuzu yenidən yazır

`async` method-lar **state machine-ə**, `MoveNext()` method-u olan struct-a çevrilir. Hər `await` nömrələnmiş "yoxlama nöqtəsi" olur:

```csharp
// Compiler-in GetLengthAsync üçün təxminən yaratdığı kod
switch (state)
{
    case 0: Log("1. start");
            awaiter = http.GetStringAsync(url).GetAwaiter();
            if (!awaiter.IsCompleted) { state = 1; /* MoveNext-i callback kimi qeyd et */ return; }
            goto case 1;
    case 1: html = awaiter.GetResult();
            Log("4. resumed");
            SetResult(html.Length);
            break;
}
```

Lokal variable-larınız state machine-in **field-lərinə** çevrilir. Method dayananda onlar məhz belə sağ qalır.

### I/O ilə bağlı və prosessorla bağlı iş

| İş növü | Nümunə | Nə istifadə etməli |
|---|---|---|
| **I/O ilə bağlı** (gözləmə) | HTTP, verilənlər bazası, fayllar | async API-ni `await` edin: gözləyərkən **heç bir thread** istifadə olunmur |
| **Prosessorla bağlı** (hesablama) | şəkil emalı, böyük riyaziyyat | onu UI thread-indən çıxarmaq üçün `await Task.Run(() => Compute())` |

### Pulsuz eyni vaxtlılıq

```csharp
// Ardıcıl: ~2 saniyə
var a = await GetAsync("A");   // 1 s
var b = await GetAsync("B");   // 1 s

// Eyni vaxtda: ~1 saniyə
var ta = GetAsync("A");
var tb = GetAsync("B");
await Task.WhenAll(ta, tb);
```

## Tipik səhvlər

- **`async void`.** Onu yalnız event handler-ləri üçün istifadə edin. Əks halda `Task` qaytarın, yoxsa exception-lar prosesi çökdürə bilər və heç kim method-u await edə bilməz.
- **`.Result` / `.Wait()` ilə bloklamaq.** Bu, deadlock yarada bilər. "Sona qədər async" yazın.
- **`async`-in paralel demək olduğunu düşünmək.** O, *bloklamayan* deməkdir.
- **`await`-i unutmaq.** Method "at və unut" rejimində işləyir və onun exception-ları itir.

<Quiz :questions="quiz" />

**Növbəti:** [Exception-lar və error handling →](/errors/exceptions)
