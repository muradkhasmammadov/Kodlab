# Debugging və diagnostics

<div class="tldr">
<b>Bir cümlədə</b> Debugging <b>şans yox, method-dur</b>: problemi təkrarlayın, sübutları oxuyun (stack izləri, log-lar, debugger), fərziyyə qurun, onu yoxlayın və yalnız bundan sonra kodu dəyişin. İstehsalda debugger-in yerini metrikalar, izlər (traces) və dump-lar tutur.
</div>

Hər proqramçı vaxtının böyük hissəsini nəyinsə niyə işləmədiyini tapmağa sərf edir. Ən sürətli debugger-lər ən yaxşı təxmin edənlər deyil. Onların **prosesi** var və alətlərini tanıyırlar: breakpoint-lər, call stack pəncərəsi, stack izləri və yalnız istehsalda baş verən problemlər üçün `dotnet` diaqnostika alətləri.

## Real bənzətmə

<div class="analogy">

Debugging **detektiv işidir**. Yaxşı detektiv günahkar görünən ilk şübhəlini həbs etmir. O, **hadisə yerini qoruyur** (səhvi təkrarlayır), **sübut toplayır** (log-lar, stack trace, variable dəyərləri), **nəzəriyyə** qurur və onu təsdiqləyən və ya rədd edən sübut axtarır. Debugger detektivin **zamanı dondurmaq** və hadisə yerində gəzmək bacarığıdır.

</div>

## İzlə: debugging dövrəsi

<script setup>
const stages = [
  { title: 'Təkrarla', text: 'Səhvi işə salan etibarlı addımlar tapın. Onu təkrarlaya bilmirsinizsə, düzəltdiyinizi sübut edə bilməzsiniz. Mümkünsə, addımları <b>uğursuz testə</b> çevirin.', sample: 'Boş səbətlə POST /orders → 500\n(hər dəfə baş verir)' },
  { title: 'Sübutu oxu', text: 'Exception-ı <b>tam</b> oxuyun: tip, mesaj və yuxarıdan başlayaraq stack trace. <b>Sizin</b> kodunuzdakı ən yuxarı çərçivə adətən baxılmalı yerdir.', sample: 'System.InvalidOperationException: Sequence contains no elements\n   at System.Linq.Enumerable.First[T](...)\n   at Shop.Orders.OrderService.CalculateTotal(Cart cart) in OrderService.cs:line 42' },
  { title: 'Fərziyyə', text: 'Konkret, yoxlana bilən təxmin edin. "42-ci sətir boş elementlər siyahısında <code>First()</code> çağırır."', sample: 'var cheapest = cart.Items.OrderBy(i => i.Price).First();' },
  { title: 'Yoxla', text: '42-ci sətirdə breakpoint qoyun, səhvi təkrarlayın və debugger-də <code>cart.Items</code>-ə baxın. Count = 0. Fərziyyə təsdiqləndi.', sample: 'cart.Items   Count = 0' },
  { title: 'Düzəlt və sübut et', text: 'Simptomu yox, səbəbi düzəldin, sonra uğursuz testi (indi yaşıl) və bütün test dəstini işə salın.', sample: 'if (cart.Items.Count == 0)\n    return Results.BadRequest("Cart is empty");' }
]

// Memory animation
const memTitle = 'Memory leak: static event object-ləri saxlayır'
const memCode = `static class Clock
{
    public static event Action? Tick;
}

class Widget
{
    public Widget() => Clock.Tick += OnTick;
    void OnTick() { }
}

for (int i = 0; i < 3; i++)
{
    var w = new Widget();
}
GC.Collect();`
const yS = (i, w) => [{ frame: 'Main', vars: [...(i ? [{ name: 'i', type: 'int', value: i }] : []), ...(w ? [{ name: 'w', type: 'Widget', ref: w }] : [])] }]
const yW = (id) => ({ id, type: 'Widget', value: 'subscribed' })
const yD = (...ids) => ({ id: '#1', type: 'Tick (static event)', fields: ids.map((r, k) => ({ name: 'handler ' + (k + 1), ref: r })) })
const memSteps = [
  { line: 12, text: 'Static field və event-lər proses boyu yaşayır. GC onları <b>root</b> sayır: onlardan çatıla bilən hər şey də yaşayır.', stack: yS('0'), heap: [] },
  { line: 8, badge: 'subscribe', text: 'Constructor widget-i static <code>Tick</code> event-inə subscribe edir. İndi event-in delegate-i (#1) widget-ə reference saxlayır.', stack: yS('0', '#2'), heap: [yD('#2'), yW('#2')] },
  { line: 14, badge: 'i = 2', text: 'Hər dövrədə yeni widget yaranır və subscribe olur. <code>w</code> hər dəfə yenisinə işarə edir, amma köhnələri event hələ də saxlayır.', stack: yS('2', '#4'), heap: [yD('#2', '#3', '#4'), yW('#2'), yW('#3'), yW('#4')] },
  { line: 16, badge: 'GC.Collect()', text: 'Loop bitdi, <code>w</code> artıq yoxdur. Amma GC heç birini toplaya bilmir: static event hər üçünə reference saxlayır. Heç biri garbage deyil. Bu, klassik <b>memory leak</b>-dir.', stack: yS(), heap: [yD('#2', '#3', '#4'), yW('#2'), yW('#3'), yW('#4')] },
  { line: 16, badge: 'diaqnoz', text: '<code>dotnet-counters</code>-də bu, heap ölçüsünün durmadan artması kimi görünür. <code>dotnet-gcdump</code> isə object-ləri hansı root-un saxladığını göstərir. Həll: widget-in işi bitəndə <code>Clock.Tick -= OnTick</code>.', stack: yS(), heap: [yD('#2', '#3', '#4'), yW('#2'), yW('#3'), yW('#4')] }
]

const quiz = [
  { q: 'Stack trace-də adətən problemə ilk hansı sətir işarə edir?', options: ['Sonuncu sətir', 'Sizin öz kodunuzda olan ən yuxarı sətir', 'System.Linq-dən istənilən sətir', 'Sətirlərin sayı'], answer: 1, why: 'Yuxarı hissə exception-ın harada atıldığını göstərir. Kodunuzdan yuxarıdakı framework çərçivələri hansı çağırışın uğursuz olduğunu, sizin çərçivəniz isə onun niyə belə çağırıldığını deyir.' },
  { q: '<b>Şərtli breakpoint</b> nə edir?', options: ['Yalnız ifadə doğru olanda dayanır, məsələn, <code>order.Id == 42</code>', 'Hər sətirdə dayanır', 'Yalnız Release build-ində dayanır', 'Özünü silir'], answer: 0, why: 'Yalnız bir elementin səhv davrandığı minlərlə dövrəli loop-lar üçün idealdır.' },
  { q: 'İstehsaldakı tətbiq getdikcə daha çox yaddaş istifadə edir. Ən çox hansı alət kömək edir?', options: ['Breakpoint', 'Heap-ə baxmaq üçün <code>dotnet-counters</code>, sonra yaddaşı nəyin saxladığını görmək üçün <code>dotnet-gcdump</code>', 'Console.WriteLine', 'Onu hər gün yenidən başlatmaq'], answer: 1, why: 'Sayğaclar tendensiyanı təsdiqləyir; GC dump isə object-ləri hansı tiplərin və reference-lərin yaşatdığını göstərir.' },
  { q: 'Step Over (F10) və Step Into (F11)?', options: ['Eyni şeydir', 'Over sətirdəki bütün çağırışı icra edir; Into çağırılan method-a daxil olur', 'Into sətri buraxır', 'Over proqramı yenidən başladır'], answer: 1, why: 'Çağırılan method-dan şübhələnəndə Step Into, ona etibar edəndə Step Over edin.' }
]
</script>

<FlowAnim title="Debugging təxmin yox, dövrədir" :stages="stages" />

## Yaddaşda nə baş verir

<Stepper :title="memTitle" :code="memCode" :steps="memSteps" />

## Dərinə

### Debugger-in əsasları

| Əməliyyat | VS / Rider / VS Code | Nə üçün |
|---|---|---|
| Breakpoint | F9 | sətirdə dayanmaq |
| Continue | F5 | növbəti breakpoint-ə qədər işə salmaq |
| Step Over | F10 | cari sətri icra etmək |
| Step Into | F11 | çağırılan method-a daxil olmaq |
| Step Out | Shift+F11 | cari method-u bitirib qayıtmaq |
| Locals / Watch | pəncərə | variable-lara baxmaq və hesablamaq |
| Call Stack | pəncərə | bura **necə** gəldiyinizi görmək; çərçivəyə klikləyib baxmaq |
| Immediate | pəncərə | dayanmış halda ifadələri işə salmaq |

Daha güclü breakpoint-lər:

- **Şərtli:** `order.Total < 0`
- **Keçid sayı:** 500-cü dəfə dayan
- **Tracepoint / logpoint:** dayanmadan mesaj çap et, silməli olmadığınız `Console.WriteLine` kimi
- **Exception parameter-ləri:** exception **atılanda**, hər hansı `catch` onu udmazdan əvvəl dayan

### Exception-ı düzgün oxumaq

```text
System.NullReferenceException: Object reference not set to an instance of an object.
   at Shop.Billing.InvoiceBuilder.AddCustomer(Order order) in InvoiceBuilder.cs:line 18
   at Shop.Billing.InvoiceBuilder.Build(Order order) in InvoiceBuilder.cs:line 9
   at Shop.Api.InvoiceEndpoints.<>c.<Map>b__0_0(...) in InvoiceEndpoints.cs:line 14
```

1. **Tip:** null-a müraciət olunub.
2. **Ən yuxarı çərçivə:** `InvoiceBuilder.cs`, 18-ci sətir.
3. **Yolu tapmaq üçün aşağıdan yuxarı oxuyun:** endpoint → `Build` → `AddCustomer`.
4. `InnerException`-a da baxın. Əsl səbəb çox vaxt bir səviyyə aşağıda bükülüb.

### Debugger-siz diaqnostika

İstehsalda prosesi dayandıra bilməzsiniz. Bunun əvəzinə `dotnet` diaqnostika alətlərindən istifadə edin:

```bash
dotnet tool install -g dotnet-counters dotnet-trace dotnet-dump dotnet-gcdump

dotnet-counters monitor -n Shop.Api      # canlı CPU, GC, heap ölçüsü, exception-lar/san, thread pool
dotnet-trace collect -n Shop.Api         # CPU profili: vaxt hara gedir?
dotnet-gcdump collect -n Shop.Api        # heap-də nə var (yaddaş sızmaları)
dotnet-dump collect -n Shop.Api          # sonra təhlil etmək üçün tam snapshot (donmalar, deadlock-lar)
dotnet-dump analyze core_123             # sonra: clrstack, dumpheap -stat, gcroot
```

| Simptom | Nədən başlamalı |
|---|---|
| Yüksək CPU | `dotnet-trace`, sonra flame graph |
| Yaddaş artmağa davam edir | `dotnet-counters`, sonra `dotnet-gcdump` |
| Tətbiq donur / sorğular ilişib | `dotnet-dump` və `clrstack -all` (`.Result` və `lock` axtarın) |
| Yavaş sorğular | paylanmış izləmə (OpenTelemetry) |

### Müşahidə oluna bilənlik: log-lar, metrikalar, izlər

- **Log-lar:** nə baş verdi (bax: [Configuration, logging və options](/platform/configuration-and-logging)).
- **Metrikalar:** zamanla dəyişən ədədlər: request/san, xəta faizi, gecikmə, GC fasilələri.
- **İzlər:** bir request-in hər addımın vaxtı ilə service-lər arasında səyahəti.

**OpenTelemetry** üçünü də standart formatda toplayır və onlara Grafana, Jaeger, Application Insights və ya .NET Aspire paneli kimi dashboard-larda baxa bilərsiniz.

### Debugging-in qarşısını alan vərdişlər

- **Null ola bilən reference type-lərini** açın və xəbərdarlıqlara xəta kimi yanaşın.
- Sərhədlərdə **girişləri yoxlayın** və aydın mesajlarla tez uğursuz olun.
- **Kontekstlə** log yazın (sadəcə "error" yox, ID-lər).
- Düzəltdiyiniz hər səhv üçün **reqressiya testi** yazın ki, o, heç vaxt xəbərsiz geri qayıtmasın.

## Tipik səhvlər

- **İşləyənə qədər kodu təsadüfi dəyişmək.** Səhvi düzəltmək əvəzinə gizlədə bilərsiniz.
- Stack trace-i və daxili exception-ı yox, **yalnız exception mesajını oxumaq**.
- Optimallaşdırıcının variable-ları sildiyini və ya yerini dəyişdiyini bilmədən **Release build-lərini debug etmək**.
- Commit olunan kodda **debugging üçün `Console.WriteLine`-lar qoymaq**. Log və ya tracepoint-lərdən istifadə edin.
- **"Mənim kompüterimdə işləyir."** Əvvəlcə mühitlər arasında configuration-ı, məlumatı və versiyaları müqayisə edin.

<Quiz :questions="quiz" />

**Növbəti:** [Modul testi: Test və keyfiyyət →](/quiz/testing)
