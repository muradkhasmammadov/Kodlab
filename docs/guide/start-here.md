# Buradan başla

**Kodlab**-a xoş gəlmisiniz. Bu saytın bir məqsədi var: C# və .NET-i sadəcə əzbərləmək yox, **başa düşmək**.

## Hər dərs necə qurulub

Hər dərs eyni sadə quruluşa əməl edir, ona görə harada olduğunuzu həmişə bilirsiniz:

1. **Bir cümlədə**: bütün ideya tək cümlədə.
2. **Həyatdan bənzətmə**: gündəlik həyatdan eyni cür işləyən bir şey.
3. **Animasiya**: kodun addım-addım işləməsinə baxın.
4. **Dərinə**: runtime-ın içində əslində nə baş verir.
5. **Tipik səhvlər**: hamını tələyə salan məqamlar.
6. **Özünü yoxla**: qısa test.

Hər modul **modul testi** ilə bitir, sonda isə bütün proqramı əhatə edən **yekun test** var.

## Animasiyalardan necə istifadə etməli

Elə burada sınayın. **Başlat** düyməsini basın və ya hər dəfə bir addım irəliləmək üçün **İrəli →** istifadə edin.

<script setup>
const code = `int apples = 3;
apples = apples + 2;
Console.WriteLine(apples);`

const steps = [
  { line: 0, text: 'Bu, kiçik bir proqramdır. <b>Sarı sətir</b> hansı sətrin işlədiyini göstərir. Sağdakı panellər kompüterin yaddaşını göstərir.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 1, text: '<code>apples</code> adlı variable yaradırıq və içinə <b>3</b> ədədini qoyuruq. Variable-ı <b>etiketli qutu</b> kimi düşünün.', stack: [{ frame: 'Main', vars: [{ name: 'apples', type: 'int', value: '3' }] }], heap: [], output: [] },
  { line: 2, text: 'Qutunu oxuyuruq (3), 2 əlavə edirik və nəticəni <b>eyni qutuya</b> geri qoyuruq. Dəyişən şeylər <b>sarı rəngdə yanıb-sönür</b>.', stack: [{ frame: 'Main', vars: [{ name: 'apples', type: 'int', value: '5' }] }], heap: [], output: [] },
  { line: 3, text: 'Dəyəri konsola çap edirik. Bu qədər! Bu saytdakı hər animasiya belə işləyir.', stack: [{ frame: 'Main', vars: [{ name: 'apples', type: 'int', value: '5' }] }], heap: [], output: ['5'] }
]
</script>

<Stepper :code="code" :steps="steps" :showHeap="false" />

::: tip Klaviatura qısayolları
Animasiyaya klikləyin, sonra addımlamaq üçün **←** və **→**, başlatmaq və ya dayandırmaq üçün **Boşluq** düyməsindən istifadə edin.
:::

## Kodu özünüz işə salmaq

Oxumaq yaxşıdır. Özünüz yazmaq daha yaxşıdır. İstənilən nümunəni işə salmaq üçün:

1. [.NET SDK](https://dotnet.microsoft.com/download) quraşdırın.
2. Terminalda:
   ```bash
   dotnet new console -n Playground
   cd Playground
   dotnet run
   ```
3. Nümunəni `Program.cs`-ə yapışdırın və yenidən `dotnet run` işə salın.

Hazırsınız? **[C# necə işləyir →](/foundations/how-csharp-runs)** dərsindən başlayın.
