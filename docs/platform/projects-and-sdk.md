# Layihələr, həllər və SDK

<div class="tldr">
<b>Bir cümlədə</b> <b>Layihə</b> (<code>.csproj</code>) bir assembly-nin necə qurulacağını təsvir edir, <b>həll</b> (solution) layihələri bir yerə toplayır, <b>.NET SDK</b> (<code>dotnet</code> CLI) isə paketləri bərpa edir, onları qurur, test edir və dərc edir.
</div>

C# yazmaq işin yalnız yarısıdır. Kodun layihələrə necə təşkil olunduğunu, layihələrin bir-birinə və NuGet paketlərinə necə istinad etdiyini və `dotnet run` yazanda əslində nə baş verdiyini də bilmək lazımdır. Bu, real .NET kod bazasının xəritəsidir.

## Həyatdan bənzətmə

<div class="analogy">

**Həll** **tikinti sahəsidir**. Hər **layihə** orada öz layihə sənədi (`.csproj`) olan bir binadır. Bəzi binalar digərlərindən asılıdır: mağaza üçün əvvəlcə anbar tikilməlidir (**layihə istinadı**). Kənar təchizatçılardan sifariş olunan materiallar **NuGet paketləridir**. **SDK** isə bütün layihə sənədlərini oxuyan, materialları sifariş edən və hər şeyi düzgün ardıcıllıqla tikən tikinti şirkətidir.

</div>

## İzlə: `dotnet run` nə edir

<script setup>
const stages = [
  { title: 'Layihəni oxu', text: 'SDK <code>Shop.Api.csproj</code>-i oxuyur: hədəf framework, çıxış tipi, paket istinadları və layihə istinadları.', sample: '<Project Sdk="Microsoft.NET.Sdk.Web">\n  <PropertyGroup>\n    <TargetFramework>net10.0</TargetFramework>\n  </PropertyGroup>\n</Project>' },
  { title: 'Bərpa (restore)', text: 'Çatışmayan NuGet paketləri qlobal keşə (<code>~/.nuget/packages</code>) yüklənir və tam asılılıq qrafiki <code>obj/project.assets.json</code>-a yazılır.', sample: 'dotnet restore\n  → Serilog 4.x\n  → Shop.Domain (layihə)' },
  { title: 'Asılılıqları qur', text: 'İstinad olunan layihələr birinci qurulur. <code>Shop.Domain</code> <code>Shop.Domain.dll</code>-ə kompilyasiya olunur.', sample: 'Shop.Domain → bin/Debug/net10.0/Shop.Domain.dll' },
  { title: 'Kompilyasiya', text: 'Roslyn <code>.cs</code> fayllarınızı <code>Shop.Api.dll</code> daxilində IL-ə kompilyasiya edir. Mənbə generatorları da burada işləyir.', sample: 'Shop.Api → bin/Debug/net10.0/Shop.Api.dll' },
  { title: 'İşə sal', text: '<code>dotnet</code> hostu runtime-ı başladır, DLL-ləri yükləyir və metodlar çağırıldıqca JIT IL-i maşın koduna çevirir.', sample: 'dotnet bin/Debug/net10.0/Shop.Api.dll\nNow listening on: http://localhost:5000' }
]

const quiz = [
  { q: '<code>.sln</code> və ya <code>.slnx</code> faylında nə var?', options: ['Kompilyasiya olunmuş kod', 'Bir yerə aid olan layihələrin siyahısı', 'NuGet paketləri', 'Konfiqurasiya sirləri'], answer: 1, why: 'Həll sadəcə layihələrin qruplaşdırılmasıdır ki, IDE-lər və <code>dotnet build</code> hamısı ilə birdən işləyə bilsin.' },
  { q: 'API layihənizə eyni həlldəki <code>Shop.Domain</code>-dən siniflər lazımdır. Nə əlavə edirsiniz?', options: ['NuGet paket istinadı', 'Layihə istinadı', 'Faylların surəti', 'Yalnız using direktivi'], answer: 1, why: '<code>dotnet add reference ../Shop.Domain</code> ProjectReference yaradır, ona görə domen birinci qurulur və onun DLL-inə istinad olunur.' },
  { q: '<code>dotnet publish -c Release</code> nə yaradır?', options: ['NuGet paketi', 'Tətbiqiniz və asılılıqları ilə optimallaşdırılmış, yerləşdirməyə hazır qovluq', 'Unit test nəticələri', 'Həll faylı'], answer: 1, why: 'publish Release rejimində qurur və tətbiqin işləməsi üçün lazım olan hər şeyi bir qovluğa kopyalayır.' },
  { q: '<code>Nullable</code> və <code>LangVersion</code> kimi bütün layihələr üçün ortaq parametrlər harada olmalıdır?', options: ['Hər .csproj-a kopyalanmalı', 'Repozitoriyanın kökündə Directory.Build.props-da', 'appsettings.json-da', 'Həll faylında'], answer: 1, why: 'MSBuild Directory.Build.props-u ondan aşağıdakı hər layihəyə avtomatik import edir.' }
]
</script>

<FlowAnim title="dotnet run, addım-addım" :stages="stages" />

## Dərinə

### Tipik həll quruluşu

```text
Shop/
├─ Shop.slnx                 ← həll
├─ Directory.Build.props     ← bütün layihələrin ortaq parametrləri
├─ src/
│  ├─ Shop.Api/              ← veb tətbiq (Microsoft.NET.Sdk.Web)
│  ├─ Shop.Domain/           ← biznes məntiqi (sinif kitabxanası)
│  └─ Shop.Infrastructure/   ← verilənlər bazası, e-poçt, fayllar
└─ tests/
   ├─ Shop.Domain.Tests/
   └─ Shop.Api.Tests/
```

Asılılıqlar **içəriyə** yönəlir: Api → Infrastructure → Domain. Domain heç nəyə istinad etmir, ona görə test etmək asan qalır.

### `.csproj` faylı

Müasir layihə faylları qısadır, çünki SDK ağlabatan standartlar verir (qovluqdakı hər `.cs` faylı avtomatik daxil edilir):

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Serilog" Version="4.2.0" />
    <ProjectReference Include="..\Shop.Domain\Shop.Domain.csproj" />
  </ItemGroup>
</Project>
```

| Parametr | Mənası |
|---|---|
| `Sdk` | SDK növü: adi, `.Web`, `.Worker`, `.Razor` |
| `OutputType` | `Exe` (işə salına bilən) və ya `Library` (standart, başqaları üçün DLL) |
| `TargetFramework` | hansı .NET versiyası üçün qurulur (`net10.0`) |
| `Nullable` | null ola bilən istinad tipi xəbərdarlıqlarını aç |
| `ImplicitUsings` | `System` və `System.Linq` kimi ümumi namespace-ləri avtomatik import et |

### `dotnet` CLI

```bash
dotnet new list                         # mövcud şablonlar
dotnet new sln -n Shop                  # yeni həll
dotnet new webapi -o src/Shop.Api       # şablondan yeni layihə
dotnet sln add src/Shop.Api             # onu həllə əlavə et
dotnet add src/Shop.Api reference src/Shop.Domain
dotnet add src/Shop.Api package Serilog # NuGet paketi əlavə et
dotnet build                            # kompilyasiya
dotnet run --project src/Shop.Api       # qur və işə sal
dotnet watch                            # saxlayanda yenidən qur və hot-reload et
dotnet test                             # bütün testləri işə sal
dotnet publish -c Release -o out        # yerləşdirməyə hazır nəticə
```

### Assembly-lər və namespace-lər

Layihə **assembly**-yə (`.dll` və ya `.exe`) kompilyasiya olunur: bu, yerləşdirmə və versiyalaşdırma vahididir. **Namespace** isə assembly-lərin daxilində və arasında tipləri təşkil edən ad prefiksidir. Qaydaya görə o, qovluq quruluşunu əks etdirir:

```csharp
namespace Shop.Domain.Orders;   // fayl səviyyəli namespace

public class Order { }
```

`internal` üzvlər bütün assembly daxilində görünür, ondan kənarda isə yox.

### Mərkəzi paket idarəetməsi

Böyük həllərdə versiyaları bir `Directory.Packages.props`-da saxlayın ki, hər layihə hər paketin eyni versiyasından istifadə etsin:

```xml
<Project>
  <ItemGroup>
    <PackageVersion Include="Serilog" Version="4.2.0" />
  </ItemGroup>
</Project>
```

Layihələr sonra versiyasız `<PackageReference Include="Serilog" />` istinadı yazır.

### Debug və Release

`Debug` (`build`/`run` üçün standart) kodu addım-addım keçməyi asan saxlayır. `Release` kompilyator optimallaşdırmalarını açır. Performansı həmişə `-c Release` ilə ölçün və yerləşdirin.

## Tipik səhvlər

- **Dairəvi layihə istinadları.** A → B → A qurulmur. Ortaq tipləri üçüncü layihəyə köçürün.
- **`bin/` və `obj/`-u commit etmək.** Bunlar qurulma nəticəsidir. `.gitignore` əlavə edin (`dotnet new gitignore`).
- Layihələr arasında **uyğun gəlməyən paket versiyaları** çaşdırıcı icra zamanı xətalarına səbəb olur. Mərkəzi paket idarəetməsindən istifadə edin.
- **Hər şeyi bir nəhəng layihəyə yığmaq.** Kiçik tətbiqlər üçün normaldır, böyüklər üçün əziyyətlidir. Vəzifələrə görə bölün.
- **Debug qurulmalarını benchmark etmək və ya yerləşdirmək.** Onlar Release-dən xeyli yavaşdır.

<Quiz :questions="quiz" />

**Növbəti:** [Asılılıq inyeksiyası və hostinq →](/platform/dependency-injection)
