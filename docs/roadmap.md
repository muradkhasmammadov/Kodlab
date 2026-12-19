# 🗺️ The full roadmap

This is the whole journey, from your first line of C# to the runtime's internals. Topics with a link are ready. The others are coming next.

<span class="lvl b">BEGINNER</span> <span class="lvl i">INTERMEDIATE</span> <span class="lvl a">ADVANCED</span>

## 1 · Foundations <span class="lvl b">BEGINNER</span>
- ✅ [How C# code runs](/foundations/how-csharp-runs): source → IL → JIT → machine code
- ✅ [Variables & types](/foundations/variables-and-types)
- <span class="soon">Operators & expressions</span>
- <span class="soon">Control flow: `if`, `switch`, loops</span>
- <span class="soon">Methods, parameters, `ref` / `out` / `in`</span>
- <span class="soon">Strings & string interpolation (and why strings are immutable)</span>
- <span class="soon">Arrays</span>
- <span class="soon">Exceptions: `try` / `catch` / `finally`</span>
- <span class="soon">Namespaces, projects & assemblies</span>

## 2 · Memory & the type system <span class="lvl i">INTERMEDIATE</span>
- ✅ [Value vs reference types: stack & heap](/memory/value-vs-reference)
- ✅ [Boxing & unboxing](/memory/boxing)
- ✅ [Garbage collection & generations](/memory/garbage-collection)
- <span class="soon">Nullable value types & nullable reference types</span>
- <span class="soon">`struct` vs `class` vs `record`: which one to use</span>
- <span class="soon">Equality: `==`, `Equals`, `GetHashCode`</span>
- <span class="soon">`IDisposable`, `using` & finalizers</span>

## 3 · Object-oriented programming <span class="lvl b">BEGINNER</span> → <span class="lvl i">INTERMEDIATE</span>
- <span class="soon">Classes & objects</span>
- <span class="soon">Encapsulation & properties</span>
- <span class="soon">Inheritance & `virtual` / `override` (with a v-table animation)</span>
- <span class="soon">Interfaces & abstract classes</span>
- <span class="soon">Polymorphism</span>
- <span class="soon">`static` members</span>
- <span class="soon">SOLID principles, explained simply</span>

## 4 · Generics & collections <span class="lvl i">INTERMEDIATE</span>
- <span class="soon">Generics `<T>` and constraints</span>
- <span class="soon">`List<T>`: how it grows (animated resizing)</span>
- <span class="soon">`Dictionary<TKey,TValue>`: hashing & buckets (animated)</span>
- <span class="soon">`HashSet`, `Queue`, `Stack`, `LinkedList`</span>
- <span class="soon">Big-O for everyday collections</span>
- <span class="soon">Covariance & contravariance</span>

## 5 · Delegates, events & lambdas <span class="lvl i">INTERMEDIATE</span>
- <span class="soon">Delegates: methods as values</span>
- <span class="soon">`Func`, `Action`, `Predicate`</span>
- <span class="soon">Lambdas & closures (what gets captured?)</span>
- <span class="soon">Events & the observer pattern</span>

## 6 · LINQ <span class="lvl i">INTERMEDIATE</span>
- ✅ [Deferred execution: how a LINQ query really runs](/linq/deferred-execution)
- <span class="soon">`IEnumerable` & `yield return`</span>
- <span class="soon">The common operators: `Where`, `Select`, `GroupBy`, `Join`…</span>
- <span class="soon">`IEnumerable` vs `IQueryable`</span>

## 7 · Async & concurrency <span class="lvl i">INTERMEDIATE</span> → <span class="lvl a">ADVANCED</span>
- ✅ [async / await: what actually happens](/async/async-await)
- <span class="soon">`Task` vs `Thread` vs `ThreadPool`</span>
- <span class="soon">The async state machine (what the compiler generates)</span>
- <span class="soon">`ConfigureAwait`, `SynchronizationContext` & deadlocks</span>
- <span class="soon">Cancellation with `CancellationToken`</span>
- <span class="soon">Locks, race conditions & `Interlocked`</span>
- <span class="soon">`Parallel`, PLINQ & channels</span>

## 8 · Modern C# features <span class="lvl i">INTERMEDIATE</span>
- <span class="soon">Pattern matching</span>
- <span class="soon">Records & `with` expressions</span>
- <span class="soon">Tuples & deconstruction</span>
- <span class="soon">Primary constructors, collection expressions</span>
- <span class="soon">Extension methods</span>

## 9 · Runtime deep dive <span class="lvl a">ADVANCED</span>
- <span class="soon">The CLR: type loading, method tables, the JIT tiers</span>
- <span class="soon">`Span<T>`, `Memory<T>` & stackalloc</span>
- <span class="soon">Reflection & attributes</span>
- <span class="soon">Source generators</span>
- <span class="soon">Performance: allocations, benchmarking with BenchmarkDotNet</span>
- <span class="soon">Native AOT</span>

## 10 · Building real apps with .NET <span class="lvl i">INTERMEDIATE</span>
- <span class="soon">Dependency injection (animated container)</span>
- <span class="soon">Configuration & logging</span>
- <span class="soon">ASP.NET Core: the request pipeline & middleware (animated)</span>
- <span class="soon">Entity Framework Core: change tracking</span>
- <span class="soon">Unit testing with xUnit</span>
