import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import Stepper from './components/Stepper.vue'
import FlowAnim from './components/FlowAnim.vue'
import GcAnim from './components/GcAnim.vue'
import Quiz from './components/Quiz.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    // Registered globally so every lesson (Markdown file) can use them directly.
    app.component('Stepper', Stepper)
    app.component('FlowAnim', FlowAnim)
    app.component('GcAnim', GcAnim)
    app.component('Quiz', Quiz)
  }
} satisfies Theme
