# Kodlab 🎬

**Learn C# and .NET by seeing how they work.**

Kodlab explains C# and .NET concepts in plain words, from your first variable down to the garbage collector. Each lesson has interactive animations you can step through, line by line.

🌐 **Live site:** https://muradkhasmammadov.github.io/Kodlab/

## What every lesson has

| | |
|---|---|
| 💡 **In one sentence** | the whole idea, summed up |
| 🌍 **Real-life analogy** | something everyday that works the same way |
| 🎬 **Animation** | step through code and watch the stack, heap and console |
| 🔍 **Deep dive** | what the compiler and runtime really do |
| ⚠️ **Common mistakes** | the traps everyone falls into |
| 🧠 **Quiz** | check that it stuck |

## Run it locally

```bash
npm install
npm run dev        # open http://localhost:5173/Kodlab/
```

`npm run build` creates the static site in `docs/.vitepress/dist`.

## Project structure

```
docs/
├── index.md, az/index.md        # home page (English / Azerbaijani)
├── roadmap.md                   # full curriculum
├── foundations/ memory/ linq/ async/   # lessons (Markdown)
└── .vitepress/
    ├── config.mts               # site config
    └── theme/
        ├── curriculum.ts        # modules + lessons (drives home page and sidebar)
        ├── i18n.ts              # EN / AZ interface text
        ├── custom.css           # design tokens + page styles
        └── components/
            ├── HomePage.vue, ProgramPanel.vue, LabPanel.vue, CurriculumList.vue
            ├── SiteBrand.vue, HeaderNav.vue, HeaderActions.vue
            ├── Stepper.vue      # code + stack + heap + console step-through
            ├── FlowAnim.vue     # process shown as animated stages
            ├── GcAnim.vue       # garbage-collector generations
            └── Quiz.vue         # end-of-lesson quiz
```

## Writing a new lesson

1. Create a Markdown file, e.g. `docs/oop/classes.md`.
2. Set its `link` in `docs/.vitepress/theme/curriculum.ts`. It then shows up on the home page, the curriculum and the sidebar.
3. Add an animation with a `<script setup>` block:

```md
<script setup>
const code = `int x = 1;
x++;`
const steps = [
  { line: 1, text: 'Create x', stack: [{ frame: 'Main', vars: [{ name: 'x', type: 'int', value: '1' }] }], heap: [] },
  { line: 2, text: 'Increment', stack: [{ frame: 'Main', vars: [{ name: 'x', type: 'int', value: '2' }] }], heap: [] }
]
</script>

<Stepper :code="code" :steps="steps" />
```

A reference variable uses `ref: '#1'` instead of `value`. The heap object with `id: '#1'` gets the same colour. Mark unreachable objects with `garbage: true`.

## Deployment

Every push to `main` builds the site and deploys it to GitHub Pages (`.github/workflows/deploy.yml`).
To turn it on once, go to **Settings → Pages → Source** in the repo and choose **GitHub Actions**.
