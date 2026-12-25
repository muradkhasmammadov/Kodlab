# async/await & Tasks

<div class="tldr">
<b>In one sentence</b> <code>await</code> means <b>"while this slow thing finishes, let the thread go and do other work; come back here when it's done"</b>. It is about <b>not waiting idly</b>, not about running things in parallel.
</div>

## Real-life analogy

<div class="compare">
<div>

### Blocking (synchronous)
A waiter takes your order, walks to the kitchen and **stands there for 15 minutes** staring at the chef until your pizza is ready. Every other table waits. To serve more guests, you have to hire more waiters (threads). That is expensive.

</div>
<div>

### async / await
The waiter gives your order to the kitchen and **goes to serve other tables**. When the pizza is ready, the kitchen rings a bell, and **any free waiter** brings it to you. A few waiters can serve a whole restaurant.

</div>
</div>

The **waiter** is a thread. The **kitchen** is the slow I/O: a web request, a database, a file. The **bell** is the `Task` completing.

## The journey of an `await`

<script setup>
const stages = [
  { title: 'Method starts', text: 'An <code>async</code> method starts running <b>synchronously</b>, on the caller\'s thread, just like a normal method, until it reaches the first <code>await</code>.' },
  { title: 'Start slow I/O', text: '<code>client.GetStringAsync(url)</code> sends the request to the network card and immediately returns a <b>Task</b>: a promise of a future result. <b>No thread is waiting for the network.</b> The operating system will signal when data arrives.' },
  { title: 'await: pause', text: 'The Task isn\'t finished yet, so the method <b>saves its local variables and its position</b> (in a compiler-generated state machine), registers "continue me later", and <b>returns</b> to the caller. The thread is now <b>free</b>.' },
  { title: 'Thread does other work', text: 'In a web server, that thread goes on to handle other requests. In a UI app, the window stays responsive and keeps redrawing. Nothing is stuck.' },
  { title: 'I/O completes', text: 'The data arrives. The OS signals .NET, and the Task is marked complete. The continuation ("the rest of the method") is scheduled on the thread pool (or back on the UI thread in UI apps).' },
  { title: 'Method resumes', text: 'The method continues <b>right after the <code>await</code></b>, with all its local variables restored, and <code>await</code> gives you the result. It may be on a <b>different thread</b> than before. You don\'t notice, because the code reads top to bottom like normal code.' }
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
  { line: 9, badge: 'Thread #1 busy', text: 'The caller calls the async method. It runs <b>synchronously</b> on Thread #1 at first.', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [] }], heap: [], output: [] },
  { line: 3, badge: 'Thread #1 busy', text: 'This first line runs straight away, on the caller\'s thread.', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [] }], heap: [], output: ['1. start'] },
  { line: 4, badge: 'Thread #1 busy', text: 'The HTTP request is sent and a <b>Task</b> comes back. It is <b>not complete</b>, so we hit the <code>await</code>… The first <b>Task</b> object appears on the heap: it is the placeholder for the future result.', stack: [{ frame: 'Main', vars: [] }, { frame: 'GetLengthAsync', vars: [{ name: 'html', type: 'string', value: '?' }] }], heap: [HT('running')], output: ['1. start'] },
  { line: 9, badge: 'GetLengthAsync paused', text: '…so the method <b>pauses</b>. Its state is saved on the heap, its frame leaves the stack, and it <b>returns an unfinished Task</b> to the caller. No thread is blocked waiting for the network! Look at the heap: the paused method\'s variables and its "where was I" marker moved into a <b>state machine</b> object (#2).', stack: [{ frame: 'Main', vars: [{ name: 't', type: 'Task<int>', ref: '#3' }] }], heap: [HT('running'), SM(), TI('running')], output: ['1. start'] },
  { line: 10, badge: 'Thread #1 free for other work', text: 'The caller <b>keeps running</b> while the download happens in the background (in the network hardware, with no thread involved).', stack: [{ frame: 'Main', vars: [{ name: 't', type: 'Task<int>', ref: '#3' }] }], heap: [HT('running'), SM(), TI('running')], output: ['1. start', '2. caller keeps going'] },
  { line: 11, badge: 'Thread #1 free for other work', text: 'Useful work happens at the same time as the download. This is the whole point of async.', stack: [{ frame: 'Main', vars: [{ name: 't', type: 'Task<int>', ref: '#3' }] }], heap: [HT('running'), SM(), TI('running')], output: ['1. start', '2. caller keeps going', '3. doing other work…'] },
  { line: 12, badge: 'Main paused', text: 'Now the caller really needs the result. It <code>await</code>s <code>t</code>, so <b>Main pauses too</b>, and the thread goes back to the pool. Main\'s state moves to the heap as well (#4).', stack: [], heap: [HT('running'), SM(), TI('running'), MS()], output: ['1. start', '2. caller keeps going', '3. doing other work…'] },
  { line: 5, badge: 'Thread #4 resumed it', text: 'The download finishes! A thread-pool thread (maybe a <b>different one</b>, here #4) resumes <code>GetLengthAsync</code> <b>right after its await</b>, with <code>html</code> filled in.', stack: [{ frame: 'GetLengthAsync', vars: [{ name: 'html', type: 'string', ref: '#5' }] }], heap: [HT('done', true), SM(true), TI('running'), MS(), HTML], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed'] },
  { line: 6, badge: 'Thread #4', text: 'The method returns. Its Task is completed with the value <b>1256</b>.', stack: [{ frame: 'GetLengthAsync', vars: [{ name: 'html', type: 'string', ref: '#5' }] }], heap: [HT('done', true), SM(true), TI('done', '1256'), MS(), HTML], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed'] },
  { line: 13, badge: 'Thread #4', text: 'That completion resumes <code>Main</code>. <code>await t</code> hands over the value 1256. The code reads top to bottom, even though it was paused and resumed twice. Nothing references the finished state machines any more, so they become garbage.', stack: [{ frame: 'Main', vars: [{ name: 'len', type: 'int', value: '1256' }] }], heap: [TI('done', '1256'), MS(true)], output: ['1. start', '2. caller keeps going', '3. doing other work…', '4. resumed', '5. length = 1256'] }
]

const quiz = [
  { q: 'What does <code>await</code> do when the Task is not finished yet?', options: ['Blocks the thread until it finishes', 'Starts a new thread', 'Pauses the method and frees the thread, then resumes later', 'Throws an exception'], answer: 2, why: 'That\'s the core idea: the thread is given back instead of sitting idle.' },
  { q: 'Does <code>async</code> by itself make code run on a background thread?', options: ['Yes', 'No: it runs synchronously until the first incomplete <code>await</code>'], answer: 1, why: 'The <code>async</code> keyword only allows <code>await</code> inside the method. Use <code>Task.Run</code> to move CPU-heavy work to another thread.' },
  { q: 'Why is <code>.Result</code> / <code>.Wait()</code> on a Task dangerous?', options: ['It is slower to type', 'It blocks a thread, and in UI or old ASP.NET apps it can deadlock', 'It skips exceptions', 'It is not allowed by the compiler'], answer: 1, why: 'Blocking on async code wastes a thread and can deadlock if the continuation needs the very thread you are blocking. Use "async all the way".' }
]
</script>

<FlowAnim title="What happens at an await" :stages="stages" />

## Step through the code

Watch the **order** of the console lines and the **badge** that shows which thread is doing what.

<Stepper :code="code" :steps="steps" :speed="2600" />

## Deep dive

### What is a `Task`?

A `Task` (or `Task<T>`) is an object that represents **work that will finish in the future**. Think of it as a receipt. You can:

- check whether it's done (`IsCompleted`),
- `await` it to get the result (or the exception),
- combine several: `await Task.WhenAll(t1, t2)` runs them **concurrently**.

### The compiler rewrites your method

`async` methods are turned into a **state machine**, a struct with a `MoveNext()` method. Each `await` becomes a numbered "checkpoint":

```csharp
// Roughly what the compiler generates for GetLengthAsync
switch (state)
{
    case 0: Log("1. start");
            awaiter = http.GetStringAsync(url).GetAwaiter();
            if (!awaiter.IsCompleted) { state = 1; /* register MoveNext as callback */ return; }
            goto case 1;
    case 1: html = awaiter.GetResult();
            Log("4. resumed");
            SetResult(html.Length);
            break;
}
```

Your local variables become **fields** of the state machine, which is how they survive while the method is paused.

### I/O-bound vs CPU-bound

| Kind of work | Example | What to use |
|---|---|---|
| **I/O-bound** (waiting) | HTTP, database, files | `await` the async API: **no thread** used while waiting |
| **CPU-bound** (computing) | image processing, big math | `await Task.Run(() => Compute())` to move it off the UI thread |

### Concurrency for free

```csharp
// Sequential: ~2 seconds
var a = await GetAsync("A");   // 1 s
var b = await GetAsync("B");   // 1 s

// Concurrent: ~1 second
var ta = GetAsync("A");
var tb = GetAsync("B");
await Task.WhenAll(ta, tb);
```

## Common mistakes

- **`async void`.** Use it only for event handlers. Otherwise return `Task`, or exceptions can crash the process and nobody can await the method.
- **Blocking with `.Result` / `.Wait()`.** This can cause deadlocks. Go "async all the way".
- **Thinking `async` means parallel.** It means *non-blocking*.
- **Forgetting to `await`.** The method runs "fire-and-forget", and its exceptions get lost.

<Quiz :questions="quiz" />

**Next:** [Exceptions & error handling →](/en/errors/exceptions)
