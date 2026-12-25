<script setup>
/** AccountButton — header button + panel for the optional cloud save (see cloud.ts). */
import { computed, onMounted, onBeforeUnmount, ref, watch, nextTick } from 'vue'
import { t, useLang } from '../i18n'
import { cloud, initCloud, signIn, signOutUser, deleteCloudData, linkMethod, unlinkMethod, switchToConflict } from '../cloud'
import { xp, progress, isDone } from '../progress'
import { allLessonKeys } from '../lesson'

const { lang, href } = useLang()
const a = computed(() => t[lang.value].acc)
const root = ref(null)
const panel = ref(null)
const imgOk = ref(true)

const initials = computed(() => (cloud.user?.name || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join(''))
const NAME = { google: 'Google', github: 'GitHub' }
const other = (m) => (m === 'google' ? 'github' : 'google')
const has = (m) => !!cloud.user?.methods.includes(m)
const doneN = computed(() => allLessonKeys().filter(isDone).length)
const statusText = computed(() => a.value.status[cloud.status] || '')

const toggle = () => { cloud.open = !cloud.open }
const close = () => { cloud.open = false }
const onDoc = (e) => { if (cloud.open && root.value && !root.value.contains(e.target)) close() }
const onKey = (e) => { if (e.key === 'Escape' && cloud.open) close() }
const remove = async () => { if (confirm(a.value.delConfirm)) { await deleteCloudData(); close() } }
const go = (p) => signIn(p, lang.value)
const link = (m) => linkMethod(m, lang.value)

watch(() => cloud.open, async (o) => { if (o) { if (!cloud.busy) cloud.error = ''; await nextTick(); panel.value?.querySelector('button')?.focus({ preventScroll: true }) } })
watch(() => cloud.user?.photo, () => { imgOk.value = true })

onMounted(() => { initCloud(); document.addEventListener('pointerdown', onDoc); document.addEventListener('keydown', onKey) })
onBeforeUnmount(() => { document.removeEventListener('pointerdown', onDoc); document.removeEventListener('keydown', onKey) })
</script>

<template>
  <div ref="root" class="acc">
    <button class="acc-btn" :class="{ in: cloud.user }" :aria-label="cloud.user ? a.account : a.signIn" :aria-expanded="cloud.open" @click="toggle">
      <template v-if="cloud.user">
        <img v-if="cloud.user.photo && imgOk" :src="cloud.user.photo" alt="" referrerpolicy="no-referrer" @error="imgOk = false" />
        <span v-else class="acc-ini">{{ initials }}</span>
        <i class="acc-dot" :class="cloud.status"></i>
      </template>
      <svg v-else width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.8 19.5c1.3-3.3 4-5 7.2-5s5.9 1.7 7.2 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
    </button>

    <Transition name="acc-pop">
      <div v-if="cloud.open" class="acc-layer">
        <div class="acc-backdrop" @click="close"></div>
        <div ref="panel" class="acc-panel" role="dialog" :aria-label="cloud.user ? a.account : a.title">
          <span class="acc-grab" aria-hidden="true"></span>

          <!-- signed out -->
          <template v-if="!cloud.user">
            <div class="acc-title">{{ a.title }}</div>
            <p class="acc-lead">{{ a.lead }}</p>
            <button class="acc-prov" :class="{ hint: cloud.pending === 'github' }" :disabled="cloud.busy" @click="go('google')">
              <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              {{ a.google }}
            </button>
            <button class="acc-prov dark" :class="{ hint: cloud.pending === 'google' }" :disabled="cloud.busy" @click="go('github')">
              <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
              {{ a.github }}
            </button>
            <p v-if="cloud.pending" class="acc-info" role="alert">{{ a.pending(NAME[cloud.pending], NAME[other(cloud.pending)]) }}</p>
            <p v-else-if="cloud.error" class="acc-err" role="alert">{{ a.errors[cloud.error] }}</p>
            <p class="acc-note">{{ a.stored }}</p>
            <a v-if="xp > 0" class="acc-plink" :href="href('/progress')" @click="close">{{ lang === 'az' ? 'Bütün irəliləyişimə bax' : 'See all my progress' }} →</a>

          </template>

          <!-- signed in -->
          <template v-else>
            <div class="acc-who">
              <img v-if="cloud.user.photo && imgOk" :src="cloud.user.photo" alt="" referrerpolicy="no-referrer" @error="imgOk = false" />
              <span v-else class="acc-ini big">{{ initials }}</span>
              <div class="acc-id">
                <b>{{ cloud.user.name }}</b>
                <span v-if="cloud.user.email && cloud.user.email !== cloud.user.name">{{ cloud.user.email }}</span>
              </div>
            </div>
            <div class="acc-methods">
              <div class="acc-h">{{ a.methods }}</div>
              <div v-for="m in ['google', 'github']" :key="m" class="acc-m">
                <span class="acc-m-n">{{ NAME[m] }}</span>
                <template v-if="has(m)">
                  <span class="acc-m-on">{{ a.connected }}</span>
                  <button v-if="cloud.user.methods.length > 1" class="acc-m-btn ghost" :disabled="cloud.busy" @click="unlinkMethod(m)">{{ a.disconnect }}</button>
                </template>
                <button v-else class="acc-m-btn" :disabled="cloud.busy" @click="link(m)">{{ a.connect }}</button>
              </div>
              <p v-if="cloud.user.methods.length < 2 && !cloud.error" class="acc-m-hint">{{ a.methodsHint }}</p>
              <p v-if="cloud.error" class="acc-err" role="alert">{{ a.errors[cloud.error] }}</p>
              <button v-if="cloud.conflict" class="acc-prov" :disabled="cloud.busy" @click="switchToConflict">{{ a.switchTo(NAME[cloud.conflict]) }}</button>
            </div>
            <div class="acc-status" :class="cloud.status"><i></i>{{ statusText }}</div>
            <div class="acc-stats">
              <div><b>{{ doneN }}</b><span>/ {{ allLessonKeys().length }}</span></div>
              <div><b>{{ xp }}</b><span>XP</span></div>
              <div><b>{{ progress.days.length }}</b><span>{{ lang === 'az' ? 'gün' : 'days' }}</span></div>
            </div>
            <a class="acc-plink" :href="href('/progress')" @click="close">{{ lang === 'az' ? 'Bütün irəliləyişimə bax' : 'See all my progress' }} →</a>
            <button class="acc-prov" :disabled="cloud.busy" @click="signOutUser().then(close)">{{ a.signOut }}</button>
            <button class="acc-link" :disabled="cloud.busy" @click="remove">{{ a.del }}</button>
          </template>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.acc { position: relative; }
.acc-btn { position: relative; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; padding: 0; cursor: pointer;
  border: 1px solid var(--k-line-2); background: #fff; color: var(--k-ink-2); transition: border-color .15s, transform .12s; }
@media (hover: hover) { .acc-btn:hover { border-color: var(--k-purple); color: var(--k-purple); } }
.acc-btn:active { transform: scale(.94); }
.acc-btn.in { border-color: transparent; background: var(--k-purple); }
.acc-btn img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
.acc-ini { font-family: var(--k-sans); font-weight: 800; font-size: 15px; color: #fff; }
.acc-ini.big { width: 48px; height: 48px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--k-purple); font-size: 18px; }
.acc-dot { position: absolute; right: -1px; bottom: -1px; width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--k-bg); background: #b9b6c4; }
.acc-dot.synced { background: var(--k-lime-dot); }
.acc-dot.syncing, .acc-dot.loading { background: #e3b341; }
.acc-dot.error { background: #d65a63; }

.acc-backdrop { display: none; }
.acc-panel { position: absolute; z-index: 80; top: calc(100% + 12px); right: 0; width: 360px; padding: 22px; border-radius: 26px; background: #fff;
  border: 1px solid var(--k-line-2); box-shadow: 0 30px 60px -28px rgba(23, 21, 31, .45); white-space: normal; text-align: left; }
.acc-grab { display: none; }
.acc-title { font-size: 20px; font-weight: 800; color: var(--k-ink); letter-spacing: -.01em; }
.acc-lead { margin: 8px 0 16px; font-size: 14.5px; line-height: 1.55; color: var(--k-ink-2); }
.acc-prov { width: 100%; min-height: 48px; display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 8px; border-radius: 14px; cursor: pointer;
  border: 1.5px solid var(--k-line-2); background: #fff; font-family: var(--k-sans); font-size: 15px; font-weight: 700; color: var(--k-ink); transition: border-color .15s, transform .12s, opacity .2s; }
@media (hover: hover) { .acc-prov:hover:not(:disabled) { border-color: var(--k-purple); } }
.acc-prov:active:not(:disabled) { transform: scale(.98); }
.acc-prov:disabled { opacity: .5; cursor: default; }
.acc-prov.dark { background: var(--k-ink); border-color: var(--k-ink); color: #fff; }
.acc-err { margin: 12px 0 0; padding: 10px 12px; border-radius: 12px; background: #fdf1f2; color: #9d2a33; font-size: 14px; line-height: 1.45; }
.acc-note { margin: 14px 0 0; font-size: 12.5px; line-height: 1.5; color: var(--k-muted); }

.acc-who { display: flex; align-items: center; gap: 12px; }
.acc-who img { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; flex: none; }
.acc-id { display: flex; flex-direction: column; min-width: 0; }
.acc-id b { font-size: 16px; color: var(--k-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.acc-id span { font-size: 13.5px; color: var(--k-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.acc-id small { font-family: var(--k-mono); font-size: 11.5px; color: var(--k-muted); margin-top: 2px; }
.acc-status { display: flex; align-items: center; gap: 8px; margin: 16px 0 0; font-size: 13.5px; color: var(--k-ink-2); min-height: 20px; }
.acc-status i { width: 8px; height: 8px; border-radius: 50%; background: #b9b6c4; flex: none; }
.acc-status.synced i { background: var(--k-lime-dot); }
.acc-status.syncing i, .acc-status.loading i { background: #e3b341; }
.acc-status.error i { background: #d65a63; }
.acc-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0 6px; }
.acc-stats div { padding: 10px 12px; border-radius: 14px; background: var(--k-bg); display: flex; align-items: baseline; gap: 5px; }
.acc-stats b { font-size: 20px; font-weight: 800; color: var(--k-ink); }
.acc-stats span { font-family: var(--k-mono); font-size: 12px; color: var(--k-muted); }
.acc-plink { display: block; margin: 6px 0 10px; font-size: 14px; font-weight: 700; color: var(--k-purple) !important; text-decoration: none; }
.acc-note + .acc-plink { margin: 12px 0 0; }
.acc-prov.hint { box-shadow: 0 0 0 3px var(--k-lime); }
.acc-info { margin: 12px 0 0; padding: 10px 12px; border-radius: 12px; background: #f1ecfa; color: var(--k-purple-2); font-size: 14px; line-height: 1.45; }
.acc-methods { margin-top: 16px; padding: 12px 14px; border-radius: 16px; border: 1px solid var(--k-line); }
.acc-h { font-family: var(--k-mono); font-size: 11.5px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--k-muted); margin-bottom: 6px; }
.acc-m { display: flex; align-items: center; gap: 10px; min-height: 40px; }
.acc-m-n { flex: 1; font-weight: 700; font-size: 14.5px; color: var(--k-ink); }
.acc-m-on { font-family: var(--k-mono); font-size: 12px; color: #3d6b12; background: var(--k-lime); padding: 3px 9px; border-radius: 999px; }
.acc-m-btn { min-height: 34px; padding: 0 14px; border-radius: 999px; border: 0; background: var(--k-ink); color: #fff; font-family: var(--k-sans); font-weight: 700; font-size: 13.5px; cursor: pointer; }
.acc-m-btn.ghost { background: none; color: var(--k-muted); padding: 0 6px; text-decoration: underline; text-underline-offset: 3px; font-weight: 600; }
.acc-m-btn:disabled { opacity: .5; cursor: default; }
.acc-m-hint { margin: 6px 0 2px; font-size: 12.5px; line-height: 1.45; color: var(--k-muted); }
.acc-methods .acc-err { margin-top: 8px; }
.acc-link { display: block; margin: 12px auto 0; border: 0; background: none; cursor: pointer; font-family: var(--k-sans); font-size: 13px; color: #9d2a33; text-decoration: underline; text-underline-offset: 3px; }

.acc-pop-enter-active, .acc-pop-leave-active { transition: opacity .18s; }
.acc-pop-enter-active .acc-panel, .acc-pop-leave-active .acc-panel { transition: transform .2s ease-out; }
.acc-pop-enter-from, .acc-pop-leave-to { opacity: 0; }
.acc-pop-enter-from .acc-panel, .acc-pop-leave-to .acc-panel { transform: translateY(-6px); }

/* phones: a bottom sheet */
@media (max-width: 767px) {
  .acc-btn { width: 40px; height: 40px; }
  .acc-layer { position: fixed; inset: 0; z-index: 120; }
  .acc-backdrop { display: block; position: absolute; inset: 0; background: rgba(23, 21, 31, .42); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }
  .acc-panel { position: absolute; top: auto; left: 0; right: 0; bottom: 0; width: auto; border-radius: 26px 26px 0 0; padding: 12px 20px calc(22px + env(safe-area-inset-bottom)); max-height: 90dvh; overflow-y: auto; }
  .acc-grab { display: block; width: 40px; height: 5px; border-radius: 3px; background: var(--k-line-2); margin: 0 auto 14px; }
  .acc-pop-enter-from .acc-panel, .acc-pop-leave-to .acc-panel { transform: translateY(40px); }
}
</style>
