import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import Layout from './Layout.vue'
import HomePage from './components/HomePage.vue'
import CurriculumList from './components/CurriculumList.vue'
import Stepper from './components/Stepper.vue'
import FlowAnim from './components/FlowAnim.vue'
import GcAnim from './components/GcAnim.vue'
import Quiz from './components/Quiz.vue'
import ModuleQuiz from './components/ModuleQuiz.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    // Registered globally so every lesson (Markdown file) can use them directly.
    app.component('HomePage', HomePage)
    app.component('CurriculumList', CurriculumList)
    app.component('Stepper', Stepper)
    app.component('FlowAnim', FlowAnim)
    app.component('GcAnim', GcAnim)
    app.component('Quiz', Quiz)
    app.component('ModuleQuiz', ModuleQuiz)
  }
} satisfies Theme
