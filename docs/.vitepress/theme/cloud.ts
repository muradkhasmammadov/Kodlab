/**
 * Optional cloud save for learning progress: Firebase Authentication (Google / GitHub)
 * plus one Firestore document per reader, users/{uid}. Only progress is stored there
 * (pages read and watched, quiz scores, study days, last page): no name or email.
 *
 * The Firebase SDK is loaded only for readers who have signed in, or when someone opens
 * sign-in, so everyone else downloads nothing extra. localStorage stays the working copy;
 * the cloud copy is merged in on sign-in and whenever the tab becomes visible again.
 *
 * The config below is public by design: it only names the project. Access is controlled
 * by the security rules in firestore.rules (each reader can reach only their own document).
 */
import { reactive, watch } from 'vue'
import { progress, snapshot, replaceProgress, mergeProgress, clearProgress, loadProgress, type State } from './progress'

const firebaseConfig = {
  apiKey: 'AIzaSyDTfbLhyqR4bUEjy_fwSATle0WrNKBf0EU',
  authDomain: 'kodlab-3aac0.firebaseapp.com',
  projectId: 'kodlab-3aac0',
  storageBucket: 'kodlab-3aac0.firebasestorage.app',
  messagingSenderId: '777031060690',
  appId: '1:777031060690:web:236691ef07df3d0eccb10b'
}

/** Set while signed in (or mid-redirect), so the SDK is loaded on the next visit. */
const FLAG = 'kodlab-auth'

export type Status = 'off' | 'loading' | 'syncing' | 'synced' | 'offline' | 'error'
export type Method = 'google' | 'github'
export type ErrorKey = '' | 'otherMethod' | 'network' | 'generic' | 'unauthorizedDomain' | 'inUse' | 'linkFailed'
export interface CloudUser { name: string; email: string; photo: string; provider: Method | 'other'; methods: Method[] }

export const cloud = reactive({
  user: null as CloudUser | null,
  status: 'off' as Status,
  error: '' as ErrorKey,
  busy: false,
  /** Signing in with this method hit an account that uses the other one; it is connected after the next sign-in. */
  pending: '' as '' | Method,
  /** Linking failed because this method already has its own Kodlab account (offer to switch to it). */
  conflict: '' as '' | Method,
  /** The account panel in the header; other components may open it. */
  open: false,
  syncedAt: 0
})

export const openAccount = () => { cloud.open = true }

// ---------------------------------------------------------------- SDK (lazy)
type Sdk = Awaited<ReturnType<typeof loadSdk>>
/** Local tests only: stands in for the sign-in pop-up. */
let testCred: ((which: 'google' | 'github') => any) | null = null
let sdkPromise: Promise<Sdk> | null = null

async function loadSdk() {
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore/lite')
  ])
  const app = initializeApp(firebaseConfig)
  const a = auth.getAuth(app)
  const db = fs.getFirestore(app)
  // Local testing only (`npm run dev` + Firebase emulators); removed from the production build.
  if (import.meta.env.DEV && localStorage.getItem('kodlab-emulator')) {
    auth.connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true })
    fs.connectFirestoreEmulator(db, '127.0.0.1', 8085)
    // The emulator accepts made-up identities, so tests can stand in for the pop-up.
    if ((window as any).__kodlabIds) {
      testCred = (which: Method) => {
        const id = (window as any).__kodlabIds[which]
        const tok = JSON.stringify({ sub: id.sub, email: id.email, email_verified: id.verified !== false, name: id.email.split('@')[0] })
        return which === 'google' ? auth.GoogleAuthProvider.credential(tok) : new auth.OAuthProvider('github.com').credential({ idToken: tok })
      }
    }
  }
  return { auth, fs, a, db }
}

function sdk() {
  if (!sdkPromise) {
    cloud.status = cloud.user ? cloud.status : 'loading'
    sdkPromise = loadSdk().then((s) => {
      // Finish a sign-in that fell back to a full-page redirect.
      s.auth.getRedirectResult(s.a).catch((e) => setError(e))
      s.auth.onAuthStateChanged(s.a, onUser)
      return s
    })
    sdkPromise.catch(() => { sdkPromise = null; cloud.status = 'offline' })
  }
  return sdkPromise
}

/** Call once on the client. Loads Firebase only if this browser has signed in before. */
export function initCloud() {
  if (typeof window === 'undefined') return
  loadProgress()
  if (localStorage.getItem(FLAG)) sdk()
  document.addEventListener('visibilitychange', () => {
    if (!cloud.user) return
    if (document.visibilityState === 'hidden') flush()
    else if (Date.now() - lastPull > 20_000) pull()
  })
  addEventListener('online', () => { if (cloud.user) pull() })
}

// ---------------------------------------------------------------- sign-in / out
const PID: Record<Method, string> = { google: 'google.com', github: 'github.com' }
function providerFor(s: Sdk, which: Method) {
  if (which === 'github') return new s.auth.GithubAuthProvider()
  const p = new s.auth.GoogleAuthProvider()
  p.setCustomParameters({ prompt: 'select_account' })
  return p
}
const credFromError = (s: Sdk, which: Method, e: unknown) =>
  which === 'google' ? s.auth.GoogleAuthProvider.credentialFromError(e as any) : s.auth.GithubAuthProvider.credentialFromError(e as any)

/** A credential waiting to be connected once the reader signs in with their existing method. */
let pendingCred: any = null
/** A credential for an account that already exists separately (see cloud.conflict). */
let conflictCred: any = null

export async function signIn(which: 'google' | 'github', lang: 'az' | 'en') {
  cloud.error = ''
  cloud.busy = true
  try {
    const s = await sdk()
    s.a.languageCode = lang
    const provider = providerFor(s, which)
    try {
      if (testCred) await s.auth.signInWithCredential(s.a, testCred(which))
      else await s.auth.signInWithPopup(s.a, provider)
    } catch (e: any) {
      if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-environment') {
        localStorage.setItem(FLAG, 'pending')
        await s.auth.signInWithRedirect(s.a, provider)
        return
      }
      if (e?.code === 'auth/account-exists-with-different-credential') {
        // Same email, other method: remember this one and connect it after they sign in with the other.
        pendingCred = credFromError(s, which, e)
        cloud.pending = pendingCred ? which : ''
      }
      throw e
    }
  } catch (e) {
    setError(e)
  } finally {
    cloud.busy = false
  }
}

/** Connect another sign-in method to the signed-in account. */
export async function linkMethod(which: Method, lang: 'az' | 'en') {
  cloud.error = ''
  cloud.conflict = ''
  cloud.busy = true
  try {
    const s = await sdk()
    const u = s.a.currentUser
    if (!u) return
    s.a.languageCode = lang
    const used = testCred ? testCred(which) : null
    try {
      if (used) await s.auth.linkWithCredential(u, used)
      else await s.auth.linkWithPopup(u, providerFor(s, which))
    } catch (e: any) {
      if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-environment') {
        localStorage.setItem(FLAG, 'pending')
        await s.auth.linkWithRedirect(u, providerFor(s, which))
        return
      }
      if (e?.code === 'auth/credential-already-in-use' || e?.code === 'auth/email-already-in-use') {
        conflictCred = credFromError(s, which, e) || used
        cloud.conflict = conflictCred ? which : ''
        cloud.error = 'inUse'
        return
      }
      if (e?.code === 'auth/provider-already-linked') return
      throw e
    }
  } catch (e) {
    setError(e, 'linkFailed')
  } finally {
    await refreshUser()
    cloud.busy = false
  }
}

/** Remove a sign-in method; the account always keeps at least one. */
export async function unlinkMethod(which: Method) {
  const s = await sdk()
  const u = s.a.currentUser
  if (!u || (cloud.user?.methods.length ?? 0) < 2) return
  cloud.busy = true
  try { await s.auth.unlink(u, PID[which]) } catch (e) { setError(e, 'linkFailed') } finally { await refreshUser(); cloud.busy = false }
}

/**
 * The method the reader tried to connect already has its own Kodlab account.
 * Switch to that account; this browser's progress is merged into it on the way.
 */
export async function switchToConflict() {
  if (!conflictCred) return
  cloud.busy = true
  try {
    await flush()
    const s = await sdk()
    stopPush()
    await s.auth.signInWithCredential(s.a, conflictCred)
  } catch (e) {
    setError(e)
  } finally {
    conflictCred = null
    cloud.conflict = ''
    cloud.busy = false
  }
}

async function refreshUser() {
  const s = await sdk()
  if (s.a.currentUser) describeUser(s.a.currentUser)
}

export async function signOutUser() {
  if (!sdkPromise) return
  cloud.busy = true
  try {
    await flush()
    const s = await sdk()
    await s.auth.signOut(s.a)
  } finally {
    cloud.busy = false
  }
}

/** Delete the reader's cloud copy and the copy in this browser, then sign out. */
export async function deleteCloudData() {
  const s = await sdk()
  const u = s.a.currentUser
  if (!u) return
  cloud.busy = true
  try {
    stopPush()
    await s.fs.deleteDoc(s.fs.doc(s.db, 'users', u.uid))
    clearProgress()
    await s.auth.signOut(s.a)
  } catch (e) {
    setError(e)
  } finally {
    cloud.busy = false
  }
}

function setError(e: any, fallback: ErrorKey = 'generic') {
  const code: string = e?.code || ''
  if (!code || code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') return
  cloud.error = code === 'auth/account-exists-with-different-credential' ? 'otherMethod'
    : code === 'auth/network-request-failed' ? 'network'
    : code === 'auth/unauthorized-domain' ? 'unauthorizedDomain'
    : fallback
  if (typeof console !== 'undefined') console.warn('[kodlab] sign-in:', code)
}

function onUser(u: any) {
  if (u) {
    describeUser(u)
    cloud.error = ''
    localStorage.setItem(FLAG, '1')
    pull().then(startPush)
    if (pendingCred) connectPending(u)
  } else {
    const wasSignedIn = !!cloud.user
    cloud.user = null
    cloud.status = 'off'
    stopPush()
    if (localStorage.getItem(FLAG) !== 'pending') localStorage.removeItem(FLAG)
    // Signing out leaves nothing behind on a shared computer; the cloud copy stays.
    if (wasSignedIn) clearProgress()
  }
}

function describeUser(u: any) {
  const ids: string[] = (u.providerData || []).map((p: any) => p.providerId)
  const methods = (Object.keys(PID) as Method[]).filter((m) => ids.includes(PID[m]))
  const first = ids[0]
  cloud.user = {
    name: u.displayName || u.email || '',
    email: u.email || '',
    photo: u.photoURL || cloud.user?.photo || '',
    provider: first === 'google.com' ? 'google' : first === 'github.com' ? 'github' : 'other',
    methods
  }
}

/** After a same-email clash: the reader signed in with their existing method, so connect the new one. */
async function connectPending(u: any) {
  const cred = pendingCred
  pendingCred = null
  cloud.pending = ''
  try {
    const s = await sdk()
    await s.auth.linkWithCredential(u, cred)
  } catch (e) {
    setError(e, 'linkFailed')
  } finally {
    await refreshUser()
  }
}

// ---------------------------------------------------------------- sync
/** JSON with sorted keys, so two copies of the same data compare equal. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']'
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter((k) => (v as any)[k] !== undefined).map((k) => JSON.stringify(k) + ':' + stable((v as any)[k])).join(',') + '}'
  return JSON.stringify(v)
}
const clean = (d: any): State | undefined => (d ? { pages: d.pages || {}, days: d.days || [], ...(d.last ? { last: d.last, lastAt: d.lastAt || 0 } : {}) } : undefined)

let lastSynced = ''
let lastPull = 0

async function pull() {
  const s = await sdk()
  const u = s.a.currentUser
  if (!u) return
  cloud.status = 'syncing'
  lastPull = Date.now()
  try {
    const snap = await s.fs.getDoc(s.fs.doc(s.db, 'users', u.uid))
    const remote = clean(snap.exists() ? snap.data() : undefined)
    const local = snapshot()
    const merged = mergeProgress(local, remote)
    if (stable(merged) !== stable(local)) replaceProgress(merged)
    if (!remote || stable(remote) !== stable(merged)) await write(merged)
    else { lastSynced = stable(merged); markSynced() }
  } catch (e) {
    cloud.status = navigator.onLine ? 'error' : 'offline'
  }
}

async function write(data: State) {
  const s = await sdk()
  const u = s.a.currentUser
  if (!u) return
  cloud.status = 'syncing'
  const body = JSON.parse(JSON.stringify(data))
  await s.fs.setDoc(s.fs.doc(s.db, 'users', u.uid), { ...body, updatedAt: s.fs.serverTimestamp() })
  lastSynced = stable(data)
  markSynced()
}
const markSynced = () => { cloud.status = 'synced'; cloud.syncedAt = Date.now() }

/** Save now if anything changed since the last save. */
async function flush() {
  clearTimeout(timer)
  if (!cloud.user) return
  const now = snapshot()
  if (stable(now) === lastSynced) return
  try { await write(now) } catch { cloud.status = navigator.onLine ? 'error' : 'offline' }
}

let timer: ReturnType<typeof setTimeout> | undefined
let stopWatch: (() => void) | null = null
function startPush() {
  if (stopWatch) return
  // Changes are grouped: one save a couple of seconds after the reader stops doing things.
  stopWatch = watch(progress, () => { clearTimeout(timer); timer = setTimeout(flush, 2000) }, { deep: true })
}
function stopPush() { clearTimeout(timer); stopWatch?.(); stopWatch = null; lastSynced = '' }
