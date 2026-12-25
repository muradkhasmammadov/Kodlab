<script setup>
/**
 * GameFrame — the arcade cabinet every game runs in: start screen, the game (default slot), and the
 * end screen with coins, daily bonus, badges and rank. The game calls finish(earned, review, badgeIds).
 */
import { computed, ref, nextTick, onMounted } from 'vue'
import { games, rankFor, badges, dailyGame, today } from '../../games'
import { useLang } from '../../i18n'
import { progress, ready, loadProgress, recordGame, coins, hasMark, setMark } from '../../progress'
import { cloud, openAccount } from '../../cloud'
import { sfx, burst, countUp, muted, toggleMute } from '../../gameFx'

const props = defineProps({ id: { type: String, required: true } })
const emit = defineEmits(['start'])
const { lang, href } = useLang()
onMounted(loadProgress)

const T = {
  az: { play: 'Başla', again: 'Yenidən oyna', back: 'Bütün oyunlar', best: 'Rekord', plays: 'oyun', earned: 'Qazandın', newBest: 'Yeni rekord!',
        review: 'Təkrarlamağa dəyər', revise: 'Dərsə bax', rank: 'Rütbə', toNext: (n, r) => `${r} rütbəsinə ${n} coin qalıb`, save: 'Coin-lərin yalnız bu brauzerdədir.', signIn: 'Daxil ol',
        daily: 'Bugünkü çağırış: coin-lər ×2', dailyDone: 'Gündəlik ×2 bonus', badge: 'Yeni nişan', sound: 'Səs', keys: 'Klaviatura' },
  en: { play: 'Start', again: 'Play again', back: 'All games', best: 'Best', plays: 'plays', earned: 'You earned', newBest: 'New best!',
        review: 'Worth revising', revise: 'Open the lesson', rank: 'Rank', toNext: (n, r) => `${n} coins to ${r}`, save: 'Your coins are only in this browser.', signIn: 'Sign in',
        daily: 'Today\'s challenge: coins ×2', dailyDone: 'Daily ×2 bonus', badge: 'New badge', sound: 'Sound', keys: 'Keyboard' }
}
const s = computed(() => T[lang.value])
const g = computed(() => games.find((x) => x.id === props.id))
const stats = computed(() => (ready.value ? progress.pages['/games/' + props.id]?.game : null))
const rank = computed(() => rankFor(ready.value ? coins.value : 0))
const isDaily = computed(() => ready.value && dailyGame() === props.id && !hasMark('/games/daily/' + today()))

const phase = ref('ready')     // ready | play | over
const result = ref({ earned: 0, newBest: false, review: [], daily: false, badges: [] })
const shown = ref(0)
const root = ref(null)
const resultEl = ref(null)
const top = async () => { await nextTick(); root.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }

function start() { sfx.tap(); phase.value = 'play'; emit('start'); top() }

/** review: [{ code, why, link }]; won: badge ids the run earned. */
async function finish(earned, review = [], won = []) {
  const before = stats.value?.best ?? 0
  let daily = false
  if (isDaily.value && earned > 0) { earned *= 2; daily = true; setMark('/games/daily/' + today()) }
  recordGame(props.id, earned)
  const got = ['first-run', ...won]
  if (games.every((x) => progress.pages['/games/' + x.id]?.game?.plays)) got.push('all-games')
  if (coins.value >= 500) got.push('coins-500')
  if (daily) got.push('daily')
  const fresh = got.filter((b) => setMark('/games/badge/' + b)).map((b) => badges.find((x) => x.id === b))
  result.value = { earned, newBest: earned > before && earned > 0, review, daily, badges: fresh }
  phase.value = 'over'
  shown.value = 0
  await top()
  setTimeout(() => {
    countUp(shown, earned)
    if (earned > 0) { sfx.win(); burst(resultEl.value, 34) }
    if (fresh.length) setTimeout(sfx.badge, 700)
  }, 250)
}
defineExpose({ finish, phase })
</script>

<template>
  <div ref="root" class="g vp-raw">
    <div class="g-cab" :class="[g.color, phase]">
      <button class="g-mute" :aria-pressed="!muted" :aria-label="s.sound" @click="toggleMute">
        <svg v-if="!muted" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        <svg v-else width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
      </button>

      <!-- start -->
      <section v-if="phase === 'ready'" class="g-start">
        <span class="g-badge">{{ g.title[lang] }}</span>
        <p class="g-blurb">{{ g.blurb[lang] }}</p>
        <p class="g-how">{{ g.how[lang] }}</p>
        <div v-if="isDaily" class="g-daily">{{ s.daily }}</div>
        <div class="g-start-foot">
          <button class="g-btn primary big g-pulse" @click="start">{{ s.play }} <span aria-hidden="true">▶</span></button>
          <span v-if="stats" class="g-meta">{{ s.best }}: <b>{{ stats.best }}</b> · {{ stats.plays }} {{ s.plays }}</span>
          <span class="g-wallet"><i class="g-coin"></i>{{ ready ? coins : 0 }}</span>
        </div>
      </section>

      <!-- game -->
      <section v-else-if="phase === 'play'" class="g-play">
        <slot />
      </section>

      <!-- end -->
      <section v-else class="g-over">
        <div ref="resultEl" class="g-result">
          <span class="g-label">{{ s.earned }}</span>
          <div class="g-earned"><i class="g-coin big spin"></i><b>+{{ shown }}</b></div>
          <div class="g-tags">
            <span v-if="result.daily" class="g-tag gold">{{ s.dailyDone }}</span>
            <span v-if="result.newBest" class="g-tag lime">{{ s.newBest }}</span>
          </div>
          <div v-for="b in result.badges" :key="b.id" class="g-badge-won">
            <span class="g-medal" aria-hidden="true"></span>
            <span><small>{{ s.badge }}</small><b>{{ b.name[lang] }}</b><em>{{ b.how[lang] }}</em></span>
          </div>
          <div class="g-rank">
            <div class="g-rank-row"><span>{{ s.rank }}: <b>{{ rank.rank.name[lang] }}</b></span><span class="g-wallet small"><i class="g-coin"></i>{{ coins }}</span></div>
            <div v-if="rank.next" class="g-rank-bar"><i :style="{ width: ((coins - rank.rank.at) / (rank.next.at - rank.rank.at)) * 100 + '%' }"></i></div>
            <small v-if="rank.next">{{ s.toNext(rank.next.at - coins, rank.next.name[lang]) }}</small>
          </div>
          <p v-if="!cloud.user && result.earned > 0" class="g-save">{{ s.save }} <button @click="openAccount">{{ s.signIn }}</button></p>
        </div>
        <div v-if="result.review.length" class="g-review">
          <div class="g-label">{{ s.review }}</div>
          <div v-for="(r, n) in result.review" :key="n" class="g-review-row">
            <pre v-if="r.code" class="g-mini-code">{{ r.code }}</pre>
            <p>{{ r.why }}</p>
            <a :href="href(r.link)">{{ s.revise }} →</a>
          </div>
        </div>
        <div class="g-end">
          <button class="g-btn primary" @click="start">{{ s.again }}</button>
          <a class="g-btn ghost" :href="href('/games/')">{{ s.back }}</a>
        </div>
      </section>
    </div>
  </div>
</template>
