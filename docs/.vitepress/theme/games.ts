/**
 * Games: catalogue, ranks and content. Every item links to the lesson that explains it.
 * Coins are earned per run (see each game component) and kept in progress (recordGame).
 */
type T2 = { en: string; az: string }
const t = (en: string, az: string): T2 => ({ en, az })

export type GameId = 'stack-or-heap' | 'output' | 'bug-hunt' | 'order'
export const games: { id: GameId; title: T2; blurb: T2; how: T2; color: string }[] = [
  {
    id: 'stack-or-heap', color: 'lime',
    title: t('Stack or Heap?', 'Stack yoxsa Heap?'),
    blurb: t('60 seconds, 3 lives. Decide where each value lives. Streaks multiply your coins.', '60 saniyə, 3 can. Hər dəyərin harada yaşadığını seç. Ardıcıl düzgün cavablar coin-i artırır.'),
    how: t('5 coins per right answer, ×2 after 5 in a row, ×3 after 10.', 'Hər düzgün cavab 5 coin, 5 ardıcıldan sonra ×2, 10-dan sonra ×3.')
  },
  {
    id: 'output', color: 'purple',
    title: t('What does it print?', 'Nə çap edəcək?'),
    blurb: t('8 short snippets, 4 answers each. The faster you answer, the more you earn.', '8 qısa kod, hərəsinin 4 cavabı. Nə qədər tez cavab versən, o qədər çox qazanırsan.'),
    how: t('10 coins per right answer plus a speed bonus of up to 10.', 'Hər düzgün cavab 10 coin, üstəlik 10-a qədər sürət bonusu.')
  },
  {
    id: 'bug-hunt', color: 'ink',
    title: t('Bug hunt', 'Bug ovu'),
    blurb: t('6 snippets, each with one bug. Tap the line that is wrong.', '6 kod, hər birində bir bug. Səhv olan sətrə toxun.'),
    how: t('15 coins per bug found plus a speed bonus of up to 15.', 'Tapılan hər bug 15 coin, üstəlik 15-ə qədər sürət bonusu.')
  },
  {
    id: 'order', color: 'sand',
    title: t('Put it in order', 'Sıraya düz'),
    blurb: t('Tap the printed lines in the order they really appear: async, finally, LINQ, constructors.', 'Çap olunan sətirlərə həqiqətən çıxdıqları sıra ilə toxun: async, finally, LINQ, constructor-lar.'),
    how: t('20 coins per puzzle, minus 5 for each wrong tap (at least 5).', 'Hər tapmaca 20 coin, hər səhv toxunuş üçün 5 çıxılır (ən azı 5).')
  }
]

export const ranks: { at: number; name: T2 }[] = [
  { at: 0, name: t('Newcomer', 'Yeni başlayan') },
  { at: 150, name: t('Debugger', 'Debugger') },
  { at: 500, name: t('Refactorer', 'Refactorer') },
  { at: 1200, name: t('Architect', 'Architect') },
  { at: 2500, name: t('Compiler', 'Compiler') }
]
export function rankFor(c: number) {
  let i = 0
  while (i < ranks.length - 1 && c >= ranks[i + 1].at) i++
  return { i, rank: ranks[i], next: ranks[i + 1] || null }
}

export const shuffle = <X>(a: X[]): X[] => {
  const b = [...a]
  for (let k = b.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [b[k], b[j]] = [b[j], b[k]] }
  return b
}

// ---------------------------------------------------------------- Stack or Heap?
export interface SHItem { code: string; what: T2; heap: boolean; why: T2; link: string }
const sh = (code: string, whatEn: string, whatAz: string, heap: boolean, whyEn: string, whyAz: string, link = '/memory/value-vs-reference'): SHItem =>
  ({ code, what: t(whatEn, whatAz), heap, why: t(whyEn, whyAz), link })

export const stackHeap: SHItem[] = [
  sh('int count = 3;', 'the value 3 of a local int', 'local int-in 3 dəyəri', false, 'A local value-type variable lives in the method\'s stack frame.', 'Local value type variable method-un stack çərçivəsində yaşayır.'),
  sh('var order = new Order();', 'the Order object', 'Order object-i', true, 'new on a class always creates the object on the heap.', 'Class üçün new həmişə object-i heap-də yaradır.'),
  sh('var order = new Order();', 'the variable order (the reference)', 'order variable-ı (reference)', false, 'The local variable is on the stack; it only holds the address of the heap object.', 'Local variable stack-dədir; o, yalnız heap object-inin ünvanını saxlayır.'),
  sh('string name = "Aysel";', 'the text "Aysel"', '"Aysel" mətni', true, 'string is a class: the characters live in a string object on the heap.', 'string class-dır: simvollar heap-dəki string object-indədir.'),
  sh('int[] scores = new int[3];', 'the three ints inside the array', 'array-in içindəki üç int', true, 'An array is an object; its elements live inside it, on the heap, even if they are ints.', 'Array object-dir; elementləri int olsa belə onun içində, heap-də yaşayır.'),
  sh('var p = new Point(1, 2); // struct', 'the local struct p', 'local struct p', false, 'new on a struct does not allocate: a local struct sits in the stack frame.', 'Struct üçün new allocation etmir: local struct stack çərçivəsində durur.'),
  sh('class Shape { Point center; } // Point is a struct', 'center, inside a Shape object', 'Shape object-inin içindəki center', true, 'A struct field is stored inside its containing object, which is on the heap.', 'Struct field-i onu saxlayan object-in içindədir, o isə heap-dədir.'),
  sh('object box = 42;', 'the 42 after boxing', 'boxing-dən sonrakı 42', true, 'Boxing copies the value into a new object on the heap.', 'Boxing dəyəri heap-də yeni object-ə kopyalayır.', '/memory/boxing'),
  sh('int total = 0;\nnums.ForEach(n => total += n);', 'total, captured by the lambda', 'lambda-nın tutduğu total', true, 'A captured local moves into a closure object on the heap so the lambda can reach it.', 'Tutulan local, lambda ona çata bilsin deyə heap-dəki closure object-inə köçür.', '/data/delegates-events-lambdas'),
  sh('void Add(int x) { ... }', 'the parameter x', 'x parametri', false, 'Value-type parameters are copied into the callee\'s stack frame.', 'Value type parametrlər çağırılan method-un stack çərçivəsinə kopyalanır.', '/foundations/methods-and-call-stack'),
  sh('var html = await http.GetStringAsync(url);\nint len = html.Length;', 'len, a local in an async method after await', 'await-dən sonra async method-da local len', true, 'Locals that live across an await move into the state machine object on the heap.', 'await-dən keçən local-lar heap-dəki state machine object-inə köçür.', '/async/async-await'),
  sh('var items = new List<int> { 1, 2 };', 'the List object', 'List object-i', true, 'List<T> is a class, and its items are in an array on the heap too.', 'List<T> class-dır, elementləri də heap-dəki array-dədir.'),
  sh('Span<byte> buf = stackalloc byte[64];', 'the 64 bytes', '64 bayt', false, 'stackalloc reserves memory in the stack frame, and Span can point to it.', 'stackalloc yaddaşı stack çərçivəsində ayırır və Span ona işarə edə bilir.', '/performance/span-and-memory'),
  sh('var r = new Person("Aysel", 30); // record class', 'the record object', 'record object-i', true, 'A record (class) is a reference type, so it lives on the heap.', 'Record (class) reference type-dır, ona görə heap-də yaşayır.', '/oop/records-structs-enums'),
  sh('var m = new Money(5, "AZN"); // record struct', 'the local record struct', 'local record struct', false, 'A record struct is a value type: a local one is in the stack frame.', 'Record struct value type-dır: local olanı stack çərçivəsindədir.', '/oop/records-structs-enums'),
  sh('DateTime now = DateTime.Now;', 'the local DateTime', 'local DateTime', false, 'DateTime is a struct, so a local one is stored in the frame.', 'DateTime struct-dır, local olanı çərçivədə saxlanılır.'),
  sh('Action hello = () => Console.WriteLine("hi");', 'the delegate', 'delegate', true, 'A delegate is an object on the heap.', 'Delegate heap-dəki object-dir.', '/data/delegates-events-lambdas'),
  sh('throw new InvalidOperationException("no");', 'the exception', 'exception', true, 'Exceptions are classes: new creates them on the heap.', 'Exception-lar class-dır: new onları heap-də yaradır.', '/errors/exceptions'),
  sh('bool done = false;', 'the local bool', 'local bool', false, 'A local bool is a value type in the stack frame.', 'Local bool stack çərçivəsində value type-dır.'),
  sh('Task<int> t = CountAsync();', 'the Task object', 'Task object-i', true, 'Task is a class; the task object lives on the heap.', 'Task class-dır; task object-i heap-də yaşayır.', '/async/async-await'),
  sh('static int visits = 0;', 'the static field', 'static field', true, 'Static fields belong to the type and live for the whole program, in heap memory the runtime keeps for that type, never in a stack frame.', 'Static field-lər tipə aiddir və bütün proqram boyu yaşayır: runtime-ın həmin tip üçün saxladığı heap yaddaşında, heç vaxt stack çərçivəsində yox.', '/oop/static-and-extension-methods'),
  sh('IEnumerable<int> Gen() { int i = 0; while (true) yield return i++; }', 'i, a local of an iterator', 'iterator-un local-ı i', true, 'Iterator locals move into the compiler-generated iterator object on the heap.', 'Iterator local-ları compiler-in yaratdığı heap-dəki iterator object-inə köçür.', '/data/iterators-and-yield'),
  sh('double price = 9.99;', 'the local double', 'local double', false, 'A local double is a value type in the frame.', 'Local double çərçivədə value type-dır.'),
  sh('var sb = new StringBuilder();', 'the StringBuilder', 'StringBuilder', true, 'StringBuilder is a class, and its buffer is a char array on the heap.', 'StringBuilder class-dır, buffer-i də heap-dəki char array-dir.', '/foundations/strings')
]

// ---------------------------------------------------------------- What does it print?
export interface OutItem { code: string; options: string[]; answer: number; why: T2; link: string }
const out = (code: string, options: string[], answer: number, whyEn: string, whyAz: string, link: string): OutItem => ({ code, options, answer, why: t(whyEn, whyAz), link })

export const outputs: OutItem[] = [
  out('int a = 5;\nint b = a++;\nConsole.Write($"{a} {b}");', ['6 5', '5 6', '6 6', '5 5'], 0, 'a++ returns the old value (5) and then increments a to 6.', 'a++ köhnə dəyəri (5) qaytarır, sonra a-nı 6 edir.', '/foundations/variables-and-types'),
  out('string s = "abc";\ns.ToUpper();\nConsole.Write(s);', ['abc', 'ABC', 'Abc', 'compile error'], 0, 'Strings are immutable: ToUpper returns a new string, which is thrown away here.', 'String-lər immutable-dır: ToUpper yeni string qaytarır, burada o atılır.', '/foundations/strings'),
  out('Console.Write(7 / 2);', ['3', '3.5', '4', '3.0'], 0, 'Both operands are int, so this is integer division.', 'Hər iki operand int-dir, ona görə bu tam ədəd bölməsidir.', '/foundations/variables-and-types'),
  out('Console.Write(0.1 + 0.2 == 0.3);', ['False', 'True', '0.3', 'compile error'], 0, 'double cannot store 0.1 or 0.2 exactly, so the sum is 0.30000000000000004.', 'double 0.1 və 0.2-ni dəqiq saxlaya bilmir, cəm 0.30000000000000004 olur.', '/foundations/variables-and-types'),
  out('var list = new List<int> { 1, 2, 3 };\nvar q = list.Select(x => x * 10);\nlist.Add(4);\nConsole.Write(q.Count());', ['4', '3', '0', '40'], 0, 'The query runs when Count() enumerates it, after 4 was added.', 'Query Count() onu enumerate edəndə, 4 əlavə olunandan sonra işləyir.', '/linq/deferred-execution'),
  out('int? x = null;\nConsole.Write(x ?? 42);', ['42', 'null', '0', 'exception'], 0, '?? gives the right side when the left side is null.', '?? sol tərəf null olanda sağ tərəfi verir.', '/foundations/variables-and-types'),
  out('var p1 = new P { X = 1 };\nvar p2 = p1;\np2.X = 9;\nConsole.Write(p1.X);\n\nstruct P { public int X; }', ['1', '9', '0', '10'], 0, 'P is a struct: p2 is a copy, so p1 is unchanged.', 'P struct-dır: p2 surətdir, ona görə p1 dəyişmir.', '/memory/value-vs-reference'),
  out('var p1 = new P { X = 1 };\nvar p2 = p1;\np2.X = 9;\nConsole.Write(p1.X);\n\nclass P { public int X; }', ['9', '1', '0', '10'], 0, 'P is a class: both variables point to the same object.', 'P class-dır: hər iki variable eyni object-ə işarə edir.', '/memory/value-vs-reference'),
  out('Console.Write(3 + 2 + "5");', ['55', '325', '10', '3+2+5'], 0, 'Left to right: 3 + 2 is 5 (numbers), then 5 + "5" joins as text.', 'Soldan sağa: 3 + 2 = 5 (ədəd), sonra 5 + "5" mətn kimi birləşir.', '/foundations/strings'),
  out('object a = 5;\nobject b = 5;\nConsole.Write(a == b);', ['False', 'True', '10', 'compile error'], 0, 'Each 5 is boxed into its own object, and == on object compares references.', 'Hər 5 ayrı object-ə boxing olunur, object üçün == reference-ləri müqayisə edir.', '/memory/boxing'),
  out('string a = "hi";\nstring b = "h" + "i";\nConsole.Write(a == b);', ['True', 'False', 'hi', 'compile error'], 0, 'string overloads == to compare the text.', 'string == operatorunu mətni müqayisə etmək üçün dəyişir.', '/oop/classes-and-objects'),
  out('try { Console.Write("A"); throw new Exception(); }\ncatch { Console.Write("B"); }\nfinally { Console.Write("C"); }', ['ABC', 'AC', 'AB', 'BC'], 0, 'The catch handles the exception, then finally always runs.', 'catch exception-ı tutur, sonra finally həmişə işləyir.', '/errors/exceptions'),
  out('A x = new B();\nConsole.Write(x.Name());\n\nclass A { public string Name() => "A"; }\nclass B : A { public new string Name() => "B"; }', ['A', 'B', 'AB', 'compile error'], 0, 'new hides the method instead of overriding it, so the variable type A decides.', 'new method-u override etmir, gizlədir, ona görə variable-ın tipi A qərar verir.', '/oop/inheritance-polymorphism'),
  out('var arr = new int[3];\nConsole.Write(arr[1]);', ['0', 'null', 'exception', '1'], 0, 'New arrays are filled with default values; for int that is 0.', 'Yeni array default dəyərlərlə dolur; int üçün bu 0-dır.', '/foundations/variables-and-types'),
  out('int m = int.MaxValue;\nm++;\nConsole.Write(m < 0);', ['True', 'False', 'OverflowException', 'compile error'], 0, 'By default int arithmetic is unchecked and wraps around to int.MinValue.', 'Default olaraq int hesabı unchecked-dir və int.MinValue-ya dövr edir.', '/foundations/variables-and-types'),
  out('string? s = null;\nConsole.Write(s?.Length ?? -1);', ['-1', '0', 'null', 'NullReferenceException'], 0, 's?.Length is null because s is null, so ?? gives -1.', 's null olduğu üçün s?.Length null-dır, ?? isə -1 verir.', '/foundations/variables-and-types'),
  out('Console.Write(Math.Round(2.5));', ['2', '3', '2.5', '2.0'], 0, 'Math.Round uses banker\'s rounding by default: .5 goes to the even number.', 'Math.Round default olaraq "bankir yuvarlaqlaşdırması" edir: .5 cüt ədədə gedir.', '/foundations/variables-and-types'),
  out('var d = new Dictionary<string, int>();\nd["a"] = 1;\nd["a"] = 2;\nConsole.Write(d.Count);', ['1', '2', 'exception', '0'], 0, 'The indexer replaces the value for an existing key (Add would throw).', 'Indexer mövcud açarın dəyərini əvəz edir (Add exception atardı).', '/linq/deferred-execution'),
  out('var g = Gen();\nConsole.Write("M");\nforeach (var x in g) Console.Write(x);\n\nIEnumerable<int> Gen()\n{\n    Console.Write("G");\n    yield return 1;\n}', ['MG1', 'GM1', 'M1G', 'G1M'], 0, 'An iterator does nothing until it is enumerated, so G prints after M.', 'Iterator enumerate olunana qədər heç nə etmir, ona görə G M-dən sonra çap olunur.', '/data/iterators-and-yield'),
  out('int n = 7;\nConsole.Write(n switch\n{\n    < 5 => "small",\n    < 10 => "mid",\n    _ => "big"\n});', ['mid', 'small', 'big', 'compile error'], 0, 'Arms are tried top to bottom; 7 is not < 5 but is < 10.', 'Hallar yuxarıdan aşağı yoxlanılır; 7 < 5 deyil, amma < 10-dur.', '/data/pattern-matching'),
  out('char c = \'A\';\nc++;\nConsole.Write(c);', ['B', 'A1', '66', 'compile error'], 0, 'char is a number underneath; ++ moves to the next character.', 'char əslində ədəddir; ++ növbəti simvola keçir.', '/foundations/strings'),
  out('var fs = new List<Func<int>>();\nforeach (var i in new[] { 1, 2, 3 })\n    fs.Add(() => i);\nConsole.Write(fs[0]());', ['1', '3', '0', '6'], 0, 'foreach gives each iteration its own variable (since C# 5), so the first lambda captured 1.', 'foreach hər iterasiyaya öz variable-ını verir (C# 5-dən bəri), ilk lambda 1-i tutub.', '/data/delegates-events-lambdas')
]

// ---------------------------------------------------------------- Bug hunt
export interface BugItem { code: string; bug: number; why: T2; link: string }   // bug: 1-based line
const bug = (code: string, line: number, whyEn: string, whyAz: string, link: string): BugItem => ({ code, bug: line, why: t(whyEn, whyAz), link })

export const bugs: BugItem[] = [
  bug('int[] nums = { 4, 8, 15 };\nint sum = 0;\nfor (int i = 0; i <= nums.Length; i++)\n    sum += nums[i];\nConsole.WriteLine(sum);', 3,
    'i <= nums.Length goes one step too far and throws IndexOutOfRangeException. Use <.', 'i <= nums.Length bir addım çox gedir və IndexOutOfRangeException atır. < istifadə et.', '/foundations/control-flow'),
  bug('string name = "  Aysel  ";\nname.Trim();\nConsole.WriteLine($"[{name}]");', 2,
    'Trim returns a new string; the result is ignored. Write name = name.Trim();', 'Trim yeni string qaytarır; nəticə atılır. name = name.Trim(); yaz.', '/foundations/strings'),
  bug('public async void LoadData()\n{\n    var data = await api.GetAsync();\n    Show(data);\n}', 1,
    'async void cannot be awaited and its exceptions crash the app. Return Task.', 'async void await oluna bilmir və exception-ları tətbiqi çökdürür. Task qaytar.', '/async/async-await'),
  bug('var list = new List<int> { 1, 2, 3, 4 };\nforeach (var n in list)\n    if (n % 2 == 0)\n        list.Remove(n);', 4,
    'Changing a list while foreach walks it throws InvalidOperationException. Use list.RemoveAll(n => n % 2 == 0).', 'foreach gəzərkən list-i dəyişmək InvalidOperationException atır. list.RemoveAll(n => n % 2 == 0) istifadə et.', '/linq/deferred-execution'),
  bug('var reader = new StreamReader("data.txt");\nstring text = reader.ReadToEnd();\nConsole.WriteLine(text.Length);', 1,
    'The file handle is never released. Write using var reader = ...', 'Fayl handle-ı heç vaxt buraxılmır. using var reader = ... yaz.', '/memory/garbage-collection'),
  bug('string? city = user.Address?.City;\nConsole.WriteLine(city.Length);', 2,
    'city can be null (that is what ?. allows), so .Length can throw NullReferenceException.', 'city null ola bilər (?. buna imkan verir), ona görə .Length NullReferenceException ata bilər.', '/foundations/variables-and-types'),
  bug('int done = 3, total = 4;\ndouble percent = done / total * 100;\nConsole.WriteLine(percent); // expected 75', 2,
    'done / total is integer division (0), so the result is 0. Use done * 100.0 / total.', 'done / total tam ədəd bölməsidir (0), nəticə 0 olur. done * 100.0 / total istifadə et.', '/foundations/variables-and-types'),
  bug('int count = 0;\nParallel.For(0, 1000, i => count++);\nConsole.WriteLine(count);', 2,
    'count++ from many threads is a race: updates get lost. Use Interlocked.Increment(ref count).', 'Çoxlu thread-dən count++ race-dir: yeniləmələr itir. Interlocked.Increment(ref count) istifadə et.', '/concurrency/threads-and-locks'),
  bug('class Widget\n{\n    public Widget() => Clock.Tick += OnTick;\n    void OnTick() { }\n}', 3,
    'Subscribing to a static event and never unsubscribing keeps every Widget alive: a memory leak.', 'Static event-ə subscribe olub heç vaxt unsubscribe olmamaq hər Widget-i yaşadır: memory leak.', '/testing/debugging-and-diagnostics'),
  bug('app.MapGet("/rate", async () =>\n{\n    using var http = new HttpClient();\n    return await http.GetStringAsync(url);\n});', 3,
    'A new HttpClient per request can exhaust sockets. Use IHttpClientFactory.', 'Hər request üçün yeni HttpClient socket-ləri tükəndirə bilər. IHttpClientFactory istifadə et.', '/platform/dependency-injection'),
  bug('try { Save(); }\ncatch (Exception ex)\n{\n    Log(ex);\n    throw ex;\n}', 5,
    'throw ex; resets the stack trace. Use throw; to keep it.', 'throw ex; stack trace-i sıfırlayır. Saxlamaq üçün throw; istifadə et.', '/errors/exceptions'),
  bug('double total = 0.1 + 0.2;\nif (total == 0.3)\n    Console.WriteLine("ok");', 2,
    'Comparing doubles with == fails because of rounding. Compare with a tolerance, or use decimal for money.', 'double-ları == ilə müqayisə yuvarlaqlaşdırma səbəbindən alınmır. Tolerantlıqla müqayisə et və ya pul üçün decimal istifadə et.', '/foundations/variables-and-types')
]

// ---------------------------------------------------------------- Put it in order
export interface OrderItem { code: string; lines: string[]; why: T2; link: string }   // lines in the real order
const ord = (code: string, lines: string[], whyEn: string, whyAz: string, link: string): OrderItem => ({ code, lines, why: t(whyEn, whyAz), link })

export const orders: OrderItem[] = [
  ord('Console.WriteLine("A");\nvar t = WorkAsync();\nConsole.WriteLine("C");\nawait t;\nConsole.WriteLine("E");\n\nasync Task WorkAsync()\n{\n    Console.WriteLine("B");\n    await Task.Delay(100);\n    Console.WriteLine("D");\n}',
    ['A', 'B', 'C', 'D', 'E'],
    'WorkAsync runs synchronously until its first await (B), then returns; the caller prints C and waits; D comes after the delay.',
    'WorkAsync ilk await-ə qədər sinxron işləyir (B), sonra qayıdır; çağıran C-ni çap edib gözləyir; D gecikmədən sonra gəlir.', '/async/async-await'),
  ord('Console.WriteLine(Run());\n\nstring Run()\n{\n    try { Console.WriteLine("try"); return "ret"; }\n    finally { Console.WriteLine("finally"); }\n}',
    ['try', 'finally', 'ret'],
    'return computes "ret", then finally runs before the method really returns, then the caller prints the value.',
    'return "ret"-i hesablayır, method həqiqətən qayıtmazdan əvvəl finally işləyir, sonra çağıran dəyəri çap edir.', '/errors/exceptions'),
  ord('var nums = new[] { 1, 2 };\nvar q = nums.Select(n => { Console.WriteLine($"map {n}"); return n; });\nConsole.WriteLine("start");\nforeach (var n in q) Console.WriteLine($"use {n}");',
    ['start', 'map 1', 'use 1', 'map 2', 'use 2'],
    'Select is deferred and streams: each item is mapped just before the loop uses it.',
    'Select deferred-dir və axınla işləyir: hər element loop onu istifadə etməzdən dərhal əvvəl map olunur.', '/linq/deferred-execution'),
  ord('new B();\n\nclass A { public A() => Console.WriteLine("A ctor"); }\nclass B : A\n{\n    int x = Log("B field");\n    public B() => Console.WriteLine("B ctor");\n    static int Log(string s) { Console.WriteLine(s); return 0; }\n}',
    ['B field', 'A ctor', 'B ctor'],
    'Field initializers of B run first, then the base constructor, then B\'s constructor body.',
    'Əvvəl B-nin field initializer-ləri, sonra base constructor, sonra B-nin constructor gövdəsi işləyir.', '/oop/inheritance-polymorphism'),
  ord('using var a = new Res("a");\nusing var b = new Res("b");\nConsole.WriteLine("work");\n\nclass Res(string n) : IDisposable\n{\n    public void Dispose() => Console.WriteLine($"dispose {n}");\n}',
    ['work', 'dispose b', 'dispose a'],
    'using var disposes at the end of the scope, in reverse order of creation.',
    'using var scope-un sonunda, yaranma sırasının əksinə dispose edir.', '/memory/garbage-collection'),
  ord('foreach (var x in Gen().Take(2)) Console.WriteLine($"got {x}");\n\nIEnumerable<int> Gen()\n{\n    Console.WriteLine("gen 1"); yield return 1;\n    Console.WriteLine("gen 2"); yield return 2;\n    Console.WriteLine("gen 3"); yield return 3;\n}',
    ['gen 1', 'got 1', 'gen 2', 'got 2'],
    'The iterator runs one step per item, and Take(2) stops asking after two, so "gen 3" never prints.',
    'Iterator hər element üçün bir addım işləyir, Take(2) ikidən sonra istəməyi dayandırır, ona görə "gen 3" heç vaxt çap olunmur.', '/data/iterators-and-yield'),
  ord('try\n{\n    try { throw new Exception("x"); }\n    finally { Console.WriteLine("inner finally"); }\n}\ncatch { Console.WriteLine("outer catch"); }\nConsole.WriteLine("end");',
    ['inner finally', 'outer catch', 'end'],
    'The inner finally runs as the exception leaves the inner try, before the outer catch handles it.',
    'Daxili finally exception daxili try-dan çıxarkən, xarici catch onu tutmazdan əvvəl işləyir.', '/errors/exceptions')
]

// ---------------------------------------------------------------- badges
export type BadgeId = 'first-run' | 'streak-10' | 'perfect-output' | 'perfect-bugs' | 'flawless-order' | 'all-games' | 'coins-500' | 'daily'
export const badges: { id: BadgeId; name: T2; how: T2 }[] = [
  { id: 'first-run', name: t('Hello, World', 'Hello, World'), how: t('Finish your first game.', 'İlk oyununu bitir.') },
  { id: 'streak-10', name: t('Stack Overflow', 'Stack Overflow'), how: t('10 right in a row in Stack or Heap.', 'Stack yoxsa Heap-də ardıcıl 10 düzgün.') },
  { id: 'perfect-output', name: t('Human Compiler', 'İnsan compiler'), how: t('All 8 right in What does it print?', 'Nə çap edəcək?-də 8-in 8-i.') },
  { id: 'perfect-bugs', name: t('Exterminator', 'Bug ovçusu'), how: t('Find all 6 bugs in one run.', 'Bir oyunda 6 bug-ın hamısını tap.') },
  { id: 'flawless-order', name: t('In Order', 'Tam sırada'), how: t('Solve all 5 puzzles without a wrong tap.', '5 tapmacanı bir səhv toxunuş olmadan həll et.') },
  { id: 'all-games', name: t('Full Stack', 'Full Stack'), how: t('Play all four games.', 'Dörd oyunun hamısını oyna.') },
  { id: 'coins-500', name: t('Garbage Collector', 'Garbage Collector'), how: t('Collect 500 coins.', '500 coin topla.') },
  { id: 'daily', name: t('Daily Build', 'Gündəlik build'), how: t('Complete a daily challenge.', 'Gündəlik çağırışı tamamla.') }
]

// ---------------------------------------------------------------- daily challenge
/** Today's date in the form progress uses, and the game picked for it (same for everyone). */
export const today = () => new Date().toISOString().slice(0, 10)
export function dailyGame(date = today()): GameId {
  let h = 0
  for (const ch of date) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return games[h % games.length].id
}
