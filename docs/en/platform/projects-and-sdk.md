# Projects, solutions & SDK

<div class="tldr">
<b>In one sentence</b> A <b>project</b> (<code>.csproj</code>) describes how to build one assembly, a <b>solution</b> groups projects together, and the <b>.NET SDK</b> (<code>dotnet</code> CLI) restores packages, builds, tests and publishes them.
</div>

Writing C# is only half the job. You also need to know how code is organised into projects, how projects reference each other and NuGet packages, and what actually happens when you type `dotnet run`. This is the map of a real .NET codebase.

## Real-life analogy

<div class="analogy">

A **solution** is a **building site**. Each **project** is one building on it, with its own blueprint (the `.csproj`). Some buildings depend on others: the shop needs the warehouse finished first (a **project reference**). Materials ordered from outside suppliers are **NuGet packages**. The **SDK** is the construction company that reads all the blueprints, orders materials, and builds everything in the right order.

</div>

## Watch it: what `dotnet run` does

<script setup>
const stages = [
  { title: 'Read the project', text: 'The SDK reads <code>Shop.Api.csproj</code>: target framework, output type, package references and project references.', sample: '<Project Sdk="Microsoft.NET.Sdk.Web">\n  <PropertyGroup>\n    <TargetFramework>net10.0</TargetFramework>\n  </PropertyGroup>\n</Project>' },
  { title: 'Restore', text: 'Missing NuGet packages are downloaded into a global cache (<code>~/.nuget/packages</code>), and the full dependency graph is written to <code>obj/project.assets.json</code>.', sample: 'dotnet restore\n  → Serilog 4.x\n  → Shop.Domain (project)' },
  { title: 'Build dependencies', text: 'Referenced projects build first. <code>Shop.Domain</code> compiles to <code>Shop.Domain.dll</code>.', sample: 'Shop.Domain → bin/Debug/net10.0/Shop.Domain.dll' },
  { title: 'Compile', text: 'Roslyn compiles your <code>.cs</code> files into IL inside <code>Shop.Api.dll</code>. Source generators run here too.', sample: 'Shop.Api → bin/Debug/net10.0/Shop.Api.dll' },
  { title: 'Run', text: 'The <code>dotnet</code> host starts the runtime, loads the DLLs, and the JIT turns IL into machine code as methods are called.', sample: 'dotnet bin/Debug/net10.0/Shop.Api.dll\nNow listening on: http://localhost:5000' }
]

const quiz = [
  { q: 'What does a <code>.sln</code> or <code>.slnx</code> file contain?', options: ['Compiled code', 'A list of projects that belong together', 'NuGet packages', 'Configuration secrets'], answer: 1, why: 'A solution is just a grouping of projects, so IDEs and <code>dotnet build</code> can work on them all at once.' },
  { q: 'Your API project needs classes from <code>Shop.Domain</code> in the same solution. What do you add?', options: ['A NuGet package reference', 'A project reference', 'A copy of the files', 'A using directive only'], answer: 1, why: '<code>dotnet add reference ../Shop.Domain</code> creates a ProjectReference, so the domain builds first and its DLL is referenced.' },
  { q: 'What does <code>dotnet publish -c Release</code> produce?', options: ['A NuGet package', 'An optimised, deployable folder with your app and its dependencies', 'Unit test results', 'A solution file'], answer: 1, why: 'publish builds in Release mode and copies everything the app needs to run into one folder.' },
  { q: 'Where should shared settings for every project, like <code>Nullable</code> and <code>LangVersion</code>, go?', options: ['Copied into each .csproj', 'Directory.Build.props at the repository root', 'appsettings.json', 'The solution file'], answer: 1, why: 'MSBuild automatically imports Directory.Build.props into every project below it.' }
]
</script>

<FlowAnim title="dotnet run, step by step" :stages="stages" />

## Deep dive

### A typical solution layout

```text
Shop/
├─ Shop.slnx                 ← the solution
├─ Directory.Build.props     ← settings shared by all projects
├─ src/
│  ├─ Shop.Api/              ← web app (Microsoft.NET.Sdk.Web)
│  ├─ Shop.Domain/           ← business logic (class library)
│  └─ Shop.Infrastructure/   ← database, email, files
└─ tests/
   ├─ Shop.Domain.Tests/
   └─ Shop.Api.Tests/
```

Dependencies point **inward**: Api → Infrastructure → Domain. Domain references nothing, so it stays easy to test.

### The `.csproj` file

Modern project files are short, because the SDK supplies sensible defaults (every `.cs` file in the folder is included automatically):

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

| Setting | Meaning |
|---|---|
| `Sdk` | which SDK flavour: plain, `.Web`, `.Worker`, `.Razor` |
| `OutputType` | `Exe` (runnable) or `Library` (the default, a DLL for others) |
| `TargetFramework` | which .NET version to build for (`net10.0`) |
| `Nullable` | turn on nullable reference type warnings |
| `ImplicitUsings` | auto-import common namespaces like `System` and `System.Linq` |

### The `dotnet` CLI

```bash
dotnet new list                         # available templates
dotnet new sln -n Shop                  # new solution
dotnet new webapi -o src/Shop.Api       # new project from a template
dotnet sln add src/Shop.Api             # add it to the solution
dotnet add src/Shop.Api reference src/Shop.Domain
dotnet add src/Shop.Api package Serilog # add a NuGet package
dotnet build                            # compile
dotnet run --project src/Shop.Api       # build and run
dotnet watch                            # rebuild and hot-reload on save
dotnet test                             # run all tests
dotnet publish -c Release -o out        # deployable output
```

### Assemblies and namespaces

A project compiles to an **assembly** (`.dll` or `.exe`), the unit of deployment and versioning. A **namespace** is just a name prefix that organises types inside and across assemblies. By convention it mirrors the folder structure:

```csharp
namespace Shop.Domain.Orders;   // file-scoped namespace

public class Order { }
```

`internal` members are visible across the whole assembly, but not outside it.

### Central package management

In larger solutions, keep versions in one `Directory.Packages.props` so every project uses the same version of each package:

```xml
<Project>
  <ItemGroup>
    <PackageVersion Include="Serilog" Version="4.2.0" />
  </ItemGroup>
</Project>
```

Projects then reference `<PackageReference Include="Serilog" />` without a version.

### Debug vs Release

`Debug` (the default for `build`/`run`) keeps code easy to step through. `Release` turns on compiler optimisations. Always measure performance and deploy with `-c Release`.

## Common mistakes

- **Circular project references.** A → B → A won't build. Move the shared types into a third project.
- **Committing `bin/` and `obj/`.** They're build output. Add a `.gitignore` (`dotnet new gitignore`).
- **Mismatched package versions** across projects cause confusing runtime errors. Use central package management.
- **Putting everything in one giant project.** Fine for small apps, painful for large ones. Split by responsibility.
- **Benchmarking or deploying Debug builds.** They're much slower than Release.

<Quiz :questions="quiz" />

**Next:** [Dependency injection & hosting →](/en/platform/dependency-injection)
