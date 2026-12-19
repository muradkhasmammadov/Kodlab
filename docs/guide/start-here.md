# Start here 👋

Welcome to **Kodlab**. This site has one goal: you should **understand** C# and .NET, not just memorize them.

## How every lesson is built

Every lesson follows the same simple pattern, so you always know where you are:

1. **💡 In one sentence**: the whole idea in a single sentence.
2. **🌍 Real-life analogy**: something from everyday life that works the same way.
3. **🎬 Animation**: watch the code run step by step.
4. **🔍 Deep dive**: what really happens inside the runtime.
5. **⚠️ Common mistakes**: the traps that catch everyone.
6. **🧠 Check yourself**: a short quiz.

## How to use the animations

Try it right here. Press **▶ Play**, or use **Next ▶** to move one step at a time.

<script setup>
const code = `int apples = 3;
apples = apples + 2;
Console.WriteLine(apples);`

const steps = [
  { line: 0, text: 'Here is a tiny program. The <b>yellow line</b> shows which line is running. The panels on the right show the computer\'s memory.', stack: [{ frame: 'Main', vars: [] }], heap: [], output: [] },
  { line: 1, text: 'We create a variable called <code>apples</code> and put the number <b>3</b> inside it. Think of a variable as a <b>labelled box</b>.', stack: [{ frame: 'Main', vars: [{ name: 'apples', type: 'int', value: '3' }] }], heap: [], output: [] },
  { line: 2, text: 'We read the box (3), add 2, and put the result back in the <b>same box</b>. Things that change <b>flash yellow</b>.', stack: [{ frame: 'Main', vars: [{ name: 'apples', type: 'int', value: '5' }] }], heap: [], output: [] },
  { line: 3, text: 'We print the value to the console. 🎉 That\'s it! Every animation on this site works this way.', stack: [{ frame: 'Main', vars: [{ name: 'apples', type: 'int', value: '5' }] }], heap: [], output: ['5'] }
]
</script>

<Stepper :code="code" :steps="steps" :showHeap="false" />

::: tip Keyboard shortcuts
Click an animation, then use **←** and **→** to step and **Space** to play or pause.
:::

## Running the code yourself

Reading is good. Typing it yourself is better. To run any example:

1. Install the [.NET SDK](https://dotnet.microsoft.com/download).
2. In a terminal:
   ```bash
   dotnet new console -n Playground
   cd Playground
   dotnet run
   ```
3. Paste the example into `Program.cs` and run `dotnet run` again.

Ready? Start with **[How C# code runs →](/foundations/how-csharp-runs)**
