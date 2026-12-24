# Kodlab

**Learn C# and .NET by seeing how they work.**

Kodlab explains C# and .NET concepts in plain words, from your first variable down to the garbage collector. Each lesson has interactive animations you can step through, line by line. Every module ends with a quiz, and a final quiz covers the whole curriculum.

The site is in **Azerbaijani by default**, with a full **English** version under `/en/`.

**Live site:** https://muradkhasmammadov.github.io/Kodlab/ (English: https://muradkhasmammadov.github.io/Kodlab/en/)

## What every lesson has

| Part | What it is |
|---|---|
| **In one sentence** | the whole idea, summed up |
| **Real-life analogy** | something everyday that works the same way |
| **Animation** | step through code and watch the stack, heap and console |
| **Deep dive** | what the compiler and runtime really do |
| **Common mistakes** | the traps everyone falls into |
| **Quiz** | check that it stuck |

Around each lesson the theme adds a step strip (Read → Watch it run → Test yourself), a reading-progress line, a floating "test yourself" button and an end-of-lesson card with the next lesson. Progress, XP, best quiz scores and the day streak are kept in the reader's browser (`localStorage`, see `theme/progress.ts`); nothing is sent anywhere.

## Run it locally

```bash
npm install
npm run dev        # open http://localhost:5173/Kodlab/
```

`npm run build` creates the static site in `docs/.vitepress/dist`. The build fails on any dead link, which is a useful check.

## Project structure

```
docs/
├── index.md                     # home page (Azerbaijani, the default locale)
├── roadmap.md, guide/           # curriculum page, "start here"
├── foundations/ oop/ linq/ data/ memory/ async/ errors/
│   concurrency/ platform/ testing/ performance/   # lessons (Azerbaijani)
├── quiz/                        # module quizzes + final quiz (Azerbaijani)
├── en/                          # the same tree in English
└── .vitepress/
    ├── config.mts               # site config, locales (root = az, /en/ = en)
    └── theme/
        ├── curriculum.ts        # modules + lessons with EN and AZ titles (drives home page, curriculum and sidebar)
        ├── quizzes.ts           # questions for the module and final quizzes, in both languages
        ├── i18n.ts              # interface text in both languages
        ├── custom.css           # design tokens + page styles
        └── components/
            ├── HomePage.vue, ProgramPanel.vue, LabPanel.vue, CurriculumList.vue
            ├── SiteBrand.vue, HeaderNav.vue, HeaderActions.vue
            ├── Stepper.vue      # code + stack + heap + console step-through
            ├── FlowAnim.vue     # process shown as animated stages
            ├── GcAnim.vue       # garbage-collector generations
            ├── Quiz.vue         # end-of-lesson quiz
            └── ModuleQuiz.vue   # module and final quizzes
```

## Writing a new lesson

Every lesson exists twice: `docs/<module>/<slug>.md` (Azerbaijani) and `docs/en/<module>/<slug>.md` (English).

1. Add the lesson to `docs/.vitepress/theme/curriculum.ts` with its English title, Azerbaijani title and a language-neutral link such as `/oop/classes`. It then shows up on the home page, the curriculum and the sidebar in both languages. Use the same titles as the pages' `#` headings.
2. Write the Azerbaijani page at `docs/oop/classes.md` and the English page at `docs/en/oop/classes.md`. Links inside an English page start with `/en/`; links inside an Azerbaijani page don't.
3. Add an animation with a `<script setup>` block:

```md
<script setup>
const code = `int x = 1;
x++;`
const steps = [
  { line: 1, text: 'Create x', stack: [{ frame: 'Main', vars: [{ name: 'x', type: 'int', value: '1' }] }], heap: [] },
  { line: 2, text: 'Increment', stack: [{ frame: 'Main', vars: [{ name: 'x', type: 'int', value: '2' }] }], heap: [] }
]
const quiz = [
  { q: 'What is x now?', options: ['1', '2'], answer: 1, why: 'x++ adds one.' }
]
</script>

<Stepper :code="code" :steps="steps" />

<Quiz :questions="quiz" />
```

A reference variable uses `ref: '#1'` instead of `value`. The heap object with `id: '#1'` gets the same colour. Mark unreachable objects with `garbage: true`.

On Azerbaijani pages, keep programming terms in their original English form and attach the Azerbaijani suffix with a hyphen: `class-lar`, `stack-də`, `thread-in`, `property-ni`. Only plain words are translated.

Two Markdown traps: write generic types as `` `List<T>` `` or `List&lt;T&gt;` (a bare `<T>` is read as an HTML tag), and don't use `{{` outside code blocks.

4. To add questions to a module quiz, edit `quizzes.ts`. Each question has `en` and `az` text.

## Deployment

Every push to `main` builds the site and deploys it to GitHub Pages (`.github/workflows/deploy.yml`).
