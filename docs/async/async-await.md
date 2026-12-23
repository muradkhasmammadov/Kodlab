# async/await və Task-lar

<div class="tldr">
<b>Bir cümlədə</b> <code>await</code> <b>"bu yavaş iş bitənə qədər axını burax, qoy başqa işlə məşğul olsun; iş bitəndə bura qayıt"</b> deməkdir. Bu, işləri paralel icra etmək haqqında yox, <b>boş-boşuna gözləməmək</b> haqqındadır.
</div>

## Həyatdan bənzətmə

<div class="compare">
<div>

### Bloklama (sinxron)
Ofisiant sifarişinizi alır, mətbəxə gedir və pizzanız hazır olana qədər aşpaza baxaraq **15 dəqiqə orada dayanır**. Qalan bütün masalar gözləyir. Daha çox qonağa xidmət etmək üçün daha çox ofisiant (axın) işə götürməlisiniz. Bu bahadır.

</div>
<div>

### async / await
Ofisiant sifarişinizi mətbəxə verir və **başqa masalara xidmət etməyə gedir**. Pizza hazır olanda mətbəx zəng çalır və onu sizə **istənilən boş ofisiant** gətirir. Bir neçə ofisiant bütöv restorana xidmət edə bilər.

</div>
</div>

**Ofisiant** axındır (thread). **Mətbəx** yavaş I/O-dur: veb sorğu, verilənlər bazası, fayl. **Zəng** isə `Task`-ın tamamlanmasıdır.

## `await`-in səyahəti

<script setup>
const stages = [
  { title: 'Metod başlayır', text: '<code>async</code> metod ilk <code>await</code>-ə çatana qədər, adi metod kimi, çağıranın axınında <b>sinxron</b> işləyir.' },
  { title: 'Yavaş I/O başlayır', text: '<code>client.GetStringAsync(url)</code> sorğunu şəbəkə kartına göndərir və dərhal <b>Task</b> qaytarır: gələcək nəticənin vədi. <b>Heç bir axın şəbəkəni gözləmir.</b> Məlumat gələndə əməliyyat sistemi xəbər verəcək.' },
  { title: 'await: fasilə', text: 'Task hələ bitməyib, ona görə metod <b>lokal dəyişənlərini və mövqeyini</b> (kompilyatorun yaratdığı vəziyyət maşınında) saxlayır, "sonra məni davam etdir" qeydiyyatı edir və çağırana <b>qayıdır</b>. Axın indi <b>boşdur</b>.' },
  { title: 'Axın başqa iş görür', text: 'Veb serverdə həmin axın başqa sorğuları idarə etməyə davam edir. UI tətbiqində pəncərə cavab verməyə və yenidən çəkilməyə davam edir. Heç nə ilişib qalmır.' },
  { title: 'I/O tamamlanır', text: 'Məlumat gəlir. ƏS .NET-ə xəbər verir və Task tamamlanmış kimi qeyd olunur. Davam (metodun "qalan hissəsi") axın hovuzunda (UI tətbiqlərində isə UI axınında) planlaşdırılır.' },
  { title: 'Metod davam edir', text: 'Metod bütün lokal dəyişənləri bərpa olunmuş halda <b><code>await</code>-dən dərhal sonra</b> davam edir və <code>await</code> sizə nəticəni verir. Bu, əvvəlkindən <b>fərqli axında</b> ola bilər. Siz bunu hiss etmirsiniz, çünki kod adi kod kimi yuxarıdan aşağı oxunur.' }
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

const steps = [
  { line: 9, badge: 'Axın #1 məşğuldur', text: 'Çağıran async metodu çağırır. O, əvvəlcə Axın #1-də <b>sinxron</b> işləyir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [] }], output: [] },
  { line: 3, badge: 'Axın #1 məşğuldur', text: 'Bu birinci sətir dərhal, çağıranın axınında işləyir.', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [] }], output: ['1. start'] },
  { line: 4, badge: 'Axın #1 məşğuldur', text: 'HTTP sorğusu göndərilir və <b>Task</b> qayıdır. O, <b>tamamlanmayıb</b>, ona görə <code>await</code>-ə çatırıq…', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [{ name: 'html', value: '(gözləyir)' }] }], output: ['1. start'] },
  { line: 9, badge: 'GetLengthAsync dayandı', text: '…ona görə metod <b>dayanır</b>. Onun vəziyyəti heap-də saxlanılır, çərçivəsi stekdən çıxır və çağırana <b>bitməmiş Task qaytarır</b>. Heç bir axın şəbəkəni gözləyərək bloklanmayıb!', stack: [{ frame: 'Main', vars: [{ name: 't', value: 'Task (işləyir)' }] }], output: ['1. start'] },
  { line: 10, badge: 'Axın #1 başqa iş üçün boşdur', text: 'Yükləmə arxa fonda (şəbəkə avadanlığında, heç bir axın olmadan) gedərkən çağıran <b>işləməyə davam edir</b>.', stack: [{ frame: 'Main', vars: [{ name: 't', value: 'Task (işləyir)' }] }], output: ['1. start', '2. caller keeps going'] },
  { line: 11, badge: 'Axın #1 başqa iş üçün boşdur', text: 'Faydalı iş yükləmə ilə eyni vaxtda görülür. async-in bütün mənası budur.', stack: [{ frame: 'Main', vars: [{ name: 't', value: 'Task (işləyir)' }] }], output: ['1. start', '2. caller keeps going', '3. doing other work…'] },
  { line: 12, badge: 'Main dayandı', text: 'İndi çağırana nəticə həqiqətən lazımdır. O, <code>t</code>-ni <code>await</code> edir, ona görə <b>Main də dayanır</b> və axın hovuza qayıdır.', stack: [], output: ['1. start', '2. caller keeps going', '3. doing other work…'] },
  { line: 5, badge: 'Axın #4 davam etdirdi', text: 'Yükləmə bitir! Axın hovuzundan bir axın (bəlkə <b>başqası</b>, burada #4) <code>GetLengthAsync</code>-i <code>html</code> doldurulmuş halda <b>öz await-indən dərhal sonra</b> davam etdirir.', stack: [{ frame: 'GetLengthAsync', vars: [{ name: 'html', value: '"<html>…"' }] }], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed'] },
  { line: 6, badge: 'Axın #4', text: 'Metod qayıdır. Onun Task-ı <b>1256</b> dəyəri ilə tamamlanır.', stack: [{ frame: 'GetLengthAsync', vars: [{ name: 'html', value: '"<html>…"' }] }], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed'] },
  { line: 13, badge: 'Axın #4', text: 'Bu tamamlanma <code>Main</code>-i davam etdirir. <code>await t</code> 1256 dəyərini verir. Kod iki dəfə dayandırılıb davam etdirilsə də, yuxarıdan aşağı oxunur.', stack: [{ frame: 'Main', vars: [{ name: 'len', type: 'int', value: '1256' }] }], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed', '5. length = 1256'] }
]

const quiz = [
  { q: 'Task hələ bitməyibsə, <code>await</code> nə edir?', options: ['Bitənə qədər axını bloklayır', 'Yeni axın başladır', 'Metodu dayandırır, axını azad edir, sonra davam etdirir', 'İstisna atır'], answer: 2, why: 'Əsas ideya budur: axın boş oturmaq əvəzinə geri verilir.' },
  { q: '<code>async</code> özü kodu arxa fon axınında işlədirmi?', options: ['Bəli', 'Xeyr: ilk tamamlanmamış <code>await</code>-ə qədər sinxron işləyir'], answer: 1, why: '<code>async</code> açar sözü yalnız metodun içində <code>await</code>-ə icazə verir. Prosessor yükü ağır olan işi başqa axına köçürmək üçün <code>Task.Run</code> istifadə edin.' },
  { q: 'Task üzərində <code>.Result</code> / <code>.Wait()</code> niyə təhlükəlidir?', options: ['Yazmaq daha yavaşdır', 'Axını bloklayır, UI və ya köhnə ASP.NET tətbiqlərində isə deadlock yarada bilər', 'İstisnaları buraxır', 'Kompilyator icazə vermir'], answer: 1, why: 'Async kodda bloklama axını israf edir və davam məhz blokladığınız axına ehtiyac duyarsa, deadlock yarada bilər. "Sona qədər async" yazın.' }
]
</script>

<FlowAnim title="await-də nə baş verir" :stages="stages" />

## Kodu addım-addım izləyin

Konsol sətirlərinin **ardıcıllığına** və hansı axının nə etdiyini göstərən **nişana** baxın.

<Stepper :code="code" :steps="steps" :showHeap="false" :speed="2600" />

## Dərinə

### `Task` nədir?

`Task` (və ya `Task<T>`) **gələcəkdə bitəcək işi** təmsil edən obyektdir. Onu qəbz kimi düşünün. Siz:

- onun bitib-bitmədiyini yoxlaya bilərsiniz (`IsCompleted`),
- nəticəni (və ya istisnanı) almaq üçün onu `await` edə bilərsiniz,
- bir neçəsini birləşdirə bilərsiniz: `await Task.WhenAll(t1, t2)` onları **eyni vaxtda** işlədir.

### Kompilyator metodunuzu yenidən yazır

`async` metodlar **vəziyyət maşınına**, `MoveNext()` metodu olan struct-a çevrilir. Hər `await` nömrələnmiş "yoxlama nöqtəsi" olur:

```csharp
// Kompilyatorun GetLengthAsync üçün təxminən yaratdığı kod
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

Lokal dəyişənləriniz vəziyyət maşınının **sahələrinə** çevrilir. Metod dayananda onlar məhz belə sağ qalır.

### I/O ilə bağlı və prosessorla bağlı iş

| İş növü | Nümunə | Nə istifadə etməli |
|---|---|---|
| **I/O ilə bağlı** (gözləmə) | HTTP, verilənlər bazası, fayllar | async API-ni `await` edin: gözləyərkən **heç bir axın** istifadə olunmur |
| **Prosessorla bağlı** (hesablama) | şəkil emalı, böyük riyaziyyat | onu UI axınından çıxarmaq üçün `await Task.Run(() => Compute())` |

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

- **`async void`.** Onu yalnız hadisə idarəediciləri üçün istifadə edin. Əks halda `Task` qaytarın, yoxsa istisnalar prosesi çökdürə bilər və heç kim metodu await edə bilməz.
- **`.Result` / `.Wait()` ilə bloklamaq.** Bu, deadlock yarada bilər. "Sona qədər async" yazın.
- **`async`-in paralel demək olduğunu düşünmək.** O, *bloklamayan* deməkdir.
- **`await`-i unutmaq.** Metod "at və unut" rejimində işləyir və onun istisnaları itir.

<Quiz :questions="quiz" />

**Növbəti:** [İstisnalar və xətaların idarəsi →](/errors/exceptions)
