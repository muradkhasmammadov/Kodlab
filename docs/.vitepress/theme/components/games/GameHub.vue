<script setup>
/** GameHub — wallet, rank and the list of games. */
import { computed, onMounted } from 'vue'
import { games, ranks, rankFor, badges, dailyGame, today } from '../../games'
import { useLang } from '../../i18n'
import { progress, ready, loadProgress, coins, hasMark } from '../../progress'
import { cloud, openAccount } from '../../cloud'

const { lang, href } = useLang()
onMounted(loadProgress)
const T = {
  az: { wallet: 'Pul kisəsi', rank: 'Rütbə', toNext: (n, r) => `${r} rütbəsinə ${n} coin`, max: 'Ən yüksək rütbə', best: 'rekord', plays: 'oyun', new: 'yeni', play: 'Oyna',
        save: 'Coin-lərin yalnız bu brauzerdədir.', signIn: 'Daxil ol', synced: 'Coin-lərin hesabında saxlanılır.', ranks: 'Rütbələr',
        daily: 'Bugünkü çağırış', dailyHow: 'Bu oyunu bu gün oyna, coin-lər ikiqat olsun.', dailyDone: 'Bugünkü çağırış tamamlandı. Sabah yenisi gələcək.', badges: 'Nişanlar', locked: 'kilidli' },
  en: { wallet: 'Wallet', rank: 'Rank', toNext: (n, r) => `${n} coins to ${r}`, max: 'Top rank', best: 'best', plays: 'plays', new: 'new', play: 'Play',
        save: 'Your coins are only in this browser.', signIn: 'Sign in', synced: 'Your coins are saved to your account.', ranks: 'Ranks',
        daily: 'Today\'s challenge', dailyHow: 'Play this game today and your coins are doubled.', dailyDone: 'Today\'s challenge is done. A new one comes tomorrow.', badges: 'Badges', locked: 'locked' }
}
const s = computed(() => T[lang.value])
const c = computed(() => (ready.value ? coins.value : 0))
const r = computed(() => rankFor(c.value))
const daily = computed(() => games.find((x) => x.id === dailyGame()))
const dailyDone = computed(() => ready.value && hasMark('/games/daily/' + today()))
const won = (id) => ready.value && hasMark('/games/badge/' + id)
const wonN = computed(() => badges.filter((b) => won(b.id)).length)
const stat = (id) => (ready.value ? progress.pages['/games/' + id]?.game : null)
</script>

<template>
  <div class="g vp-raw">
    <section class="gh-wallet">
      <div class="gh-w-main">
        <span class="g-label light">{{ s.wallet }}</span>
        <div class="gh-w-coins"><i class="g-coin big"></i><b>{{ c }}</b></div>
      </div>
      <div class="gh-w-rank">
        <span class="g-label light">{{ s.rank }}</span>
        <b>{{ r.rank.name[lang] }}</b>
        <div class="gh-steps">
          <i v-for="(x, n) in ranks" :key="n" :class="{ on: n <= r.i }" :title="x.name[lang] + ' · ' + x.at"></i>
        </div>
        <small>{{ r.next ? s.toNext(r.next.at - c, r.next.name[lang]) : s.max }}</small>
      </div>
    </section>
    <p class="gh-acc">
      <template v-if="cloud.user">{{ s.synced }}</template>
      <template v-else>{{ s.save }} <button @click="openAccount">{{ s.signIn }}</button></template>
    </p>

    <a class="gh-daily" :class="{ done: dailyDone }" :href="href('/games/' + daily.id)">
      <span class="gh-daily-x" aria-hidden="true">×2</span>
      <span class="gh-daily-main">
        <span class="g-label">{{ s.daily }}</span>
        <b>{{ daily.title[lang] }}</b>
        <small>{{ dailyDone ? s.dailyDone : s.dailyHow }}</small>
      </span>
      <span class="gh-play">{{ s.play }} →</span>
    </a>

    <div class="gh-grid">
      <a v-for="(g, n) in games" :key="g.id" class="gh-game" :class="g.color" :href="href('/games/' + g.id)">
        <span class="gh-icon" aria-hidden="true">
          <svg v-if="g.id === 'stack-or-heap'" viewBox="0 0 40 40"><rect x="6" y="22" width="12" height="4" rx="1.5"/><rect x="6" y="28" width="12" height="4" rx="1.5"/><rect x="6" y="16" width="12" height="4" rx="1.5"/><circle cx="29" cy="14" r="4"/><circle cx="25" cy="27" r="3"/><circle cx="33" cy="25" r="3.5"/></svg>
          <svg v-else-if="g.id === 'output'" viewBox="0 0 40 40"><rect x="5" y="8" width="30" height="24" rx="4" fill="none" stroke-width="2.4"/><path d="M11 16l4 4-4 4M19 25h9" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <svg v-else-if="g.id === 'bug-hunt'" viewBox="0 0 40 40"><ellipse cx="20" cy="22" rx="7" ry="9"/><circle cx="20" cy="11" r="4"/><path d="M13 18l-6-3M13 24H6M13 29l-6 4M27 18l6-3M27 24h7M27 29l6 4" fill="none" stroke-width="2.2" stroke-linecap="round"/></svg>
          <svg v-else viewBox="0 0 40 40"><rect x="6" y="8" width="18" height="6" rx="2"/><rect x="11" y="17" width="18" height="6" rx="2"/><rect x="16" y="26" width="18" height="6" rx="2"/></svg>
        </span>
        <span class="gh-n">0{{ n + 1 }}</span>
        <span class="gh-t">{{ g.title[lang] }}</span>
        <span class="gh-b">{{ g.blurb[lang] }}</span>
        <span class="gh-foot">
          <span v-if="stat(g.id)" class="gh-stat">{{ s.best }} <b>{{ stat(g.id).best }}</b> · {{ stat(g.id).plays }} {{ s.plays }}</span>
          <span v-else class="gh-stat new">{{ s.new }}</span>
          <span class="gh-play">{{ s.play }} →</span>
        </span>
      </a>
    </div>

    <section class="gh-badges">
      <div class="gh-badges-head"><span class="g-label">{{ s.badges }}</span><span class="gh-count">{{ wonN }} / {{ badges.length }}</span></div>
      <div class="gh-shelf">
        <div v-for="b in badges" :key="b.id" class="gh-b-item" :class="{ won: won(b.id) }" :title="b.how[lang]">
          <span class="g-medal" aria-hidden="true"></span>
          <b>{{ b.name[lang] }}</b>
          <small>{{ won(b.id) ? b.how[lang] : s.locked + ' · ' + b.how[lang] }}</small>
        </div>
      </div>
    </section>
  </div>
</template>
