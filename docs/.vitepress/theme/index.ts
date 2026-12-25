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
import ProgressPage from './components/ProgressPage.vue'
import MockInterview from './components/MockInterview.vue'
import GameHub from './components/games/GameHub.vue'
import StackHeap from './components/games/StackHeap.vue'
import OutputGuess from './components/games/OutputGuess.vue'
import BugHunt from './components/games/BugHunt.vue'
import OrderUp from './components/games/OrderUp.vue'
import './custom.css'
import './games.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app, router }) {
    // Replay a short fade-in on every page change, so navigation feels like an app.
    if (typeof window !== 'undefined') {
      router.onAfterRouteChange = () => {
        const el = document.documentElement
        el.classList.remove('k-page-enter')
        void el.offsetWidth
        el.classList.add('k-page-enter')
      }
    }
    // Registered globally so every lesson (Markdown file) can use them directly.
    app.component('HomePage', HomePage)
    app.component('CurriculumList', CurriculumList)
    app.component('Stepper', Stepper)
    app.component('FlowAnim', FlowAnim)
    app.component('GcAnim', GcAnim)
    app.component('Quiz', Quiz)
    app.component('ModuleQuiz', ModuleQuiz)
    app.component('ProgressPage', ProgressPage)
    app.component('MockInterview', MockInterview)
    for (const [n, c] of Object.entries({ GameHub, StackHeap, OutputGuess, BugHunt, OrderUp })) app.component(n, c)
  }
} satisfies Theme
