<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VButton, VCheckbox, VIcon, VInput, VThemeToggle } from 'vork-ui'
import { errorMessage } from '@/api/client'
import FormDialog from '@/components/form-dialog.vue'
import { useAuthStore } from '@/stores/auth-store'

const REMEMBER_KEY = 'manage-remembered-username'
const SLIDER_THUMB = 32
const SLIDER_INSET = 4
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const registrationOpen = ref(false)
const username = ref(localStorage.getItem(REMEMBER_KEY) ?? '')
const password = ref('')
const remember = ref(Boolean(username.value))
const verified = ref(false)
const dragging = ref(false)
const offset = ref(0)
const track = ref<HTMLElement | null>(null)
const error = ref('')
const pending = ref(false)
const resetOpen = ref(false)
const registerOpen = computed(() => route.path === '/register')
const regUsername = ref('')
const regDisplayName = ref('')
const regPassword = ref('')
const regError = ref('')
const regPending = ref(false)

onMounted(async () => {
  try {
    registrationOpen.value = (await auth.setup()).registrationOpen
  } catch (reason) {
    error.value = errorMessage(reason)
  }
})

function maxOffset() {
  if (!track.value) return 0
  return Math.max(0, track.value.clientWidth - SLIDER_THUMB - SLIDER_INSET * 2)
}

function onDown(event: PointerEvent) {
  if (verified.value) return
  dragging.value = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onMove(event: PointerEvent) {
  if (!dragging.value || !track.value) return
  const trackLeft = track.value.getBoundingClientRect().left + track.value.clientLeft
  offset.value = Math.min(
    maxOffset(),
    Math.max(0, event.clientX - trackLeft - SLIDER_INSET - SLIDER_THUMB / 2),
  )
}

function onUp() {
  if (!dragging.value) return
  dragging.value = false
  const max = maxOffset()
  if (offset.value > max * 0.9) {
    offset.value = max
    verified.value = true
  } else {
    offset.value = 0
  }
}

function advanceVerification(complete = false) {
  offset.value = complete ? maxOffset() : Math.min(maxOffset(), offset.value + maxOffset() / 10)
  verified.value = offset.value >= maxOffset() * 0.9
}

async function submitRegister() {
  regError.value = ''
  regPending.value = true
  try {
    await auth.register(regUsername.value.trim(), regPassword.value, regDisplayName.value.trim())
    await router.push('/dashboard')
  } catch (reason) {
    regError.value = errorMessage(reason)
  } finally {
    regPending.value = false
  }
}

async function submit() {
  error.value = ''
  if (!verified.value) {
    error.value = '请先按住滑块拖到右侧'
    return
  }
  pending.value = true
  try {
    await auth.login(username.value.trim(), password.value)
    if (remember.value) localStorage.setItem(REMEMBER_KEY, username.value.trim())
    else localStorage.removeItem(REMEMBER_KEY)
    const requested = route.query.redirect
    const redirect =
      typeof requested === 'string' && requested.startsWith('/') && !requested.startsWith('//')
        ? requested
        : '/dashboard'
    await router.push(redirect)
  } catch (reason) {
    error.value = errorMessage(reason)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="auth-layout">
    <section class="auth-art" aria-label="vork manage 写作台">
      <div class="auth-orbit" aria-hidden="true" />
      <router-link to="/login" class="auth-brand"
        ><span class="brand-mark">v</span>vork manage</router-link
      >
      <div class="auth-story">
        <div class="auth-topline">中文写作台</div>
        <h2>写稿、发布、管权限<br />一套 CMS 工作台</h2>
        <p>为 vork 打造的管理后台：文章草稿与发布、访问统计、角色菜单权限，登录后即进入写作台。</p>
        <div class="auth-tags"><span>Markdown</span><span>访问统计</span><span>RBAC</span></div>
      </div>
      <p class="auth-footnote">vork · manage · Asia/Shanghai</p>
    </section>
    <section class="auth-form-panel">
      <div class="absolute top-6 right-6">
        <v-theme-toggle size="sm" />
      </div>
      <div class="auth-form">
        <div class="auth-mobile-brand"><span class="brand-mark">v</span>vork manage</div>
        <h1>{{ registerOpen ? '注册管理员' : '登录' }}</h1>
        <p class="text-muted-foreground mt-2 mb-7 text-sm">
          {{ registerOpen ? '第一位注册的人会成为管理员。' : '输入用户名和密码进入写作台。' }}
        </p>
        <form v-if="registerOpen" class="grid gap-4" @submit.prevent="submitRegister">
          <label class="grid gap-1.5 text-[13px] font-medium"
            >用户名<v-input
              v-model="regUsername"
              autocomplete="username"
              placeholder="设置用户名"
              required
          /></label>
          <label class="grid gap-1.5 text-[13px] font-medium"
            >显示名<v-input
              v-model="regDisplayName"
              autocomplete="name"
              placeholder="文章作者显示的名字"
              required
          /></label>
          <label class="grid gap-1.5 text-[13px] font-medium"
            >密码<v-input
              v-model="regPassword"
              type="password"
              autocomplete="new-password"
              minlength="8"
              placeholder="至少 8 位"
              required
          /></label>
          <p v-if="regError" class="text-destructive text-sm" role="alert">{{ regError }}</p>
          <v-button variant="primary" block class="mt-1" type="submit" :disabled="regPending">{{
            regPending ? '正在创建…' : '注册管理员'
          }}</v-button>
          <p class="text-muted-foreground mt-2 text-center text-[13px]">
            已有账号？
            <router-link class="text-brand underline underline-offset-4" to="/login"
              >返回登录</router-link
            >
          </p>
        </form>
        <form v-else class="grid gap-4" @submit.prevent="submit">
          <label class="grid gap-1.5 text-[13px] font-medium"
            >用户名<v-input
              v-model="username"
              autocomplete="username"
              placeholder="用户名"
              required
          /></label>
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label for="login-password" class="text-[13px] font-medium">密码</label>
              <v-button variant="ghost" size="sm" @click="resetOpen = true">忘记密码</v-button>
            </div>
            <v-input
              id="login-password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              placeholder="密码"
              required
            />
          </div>
          <div
            ref="track"
            class="auth-slider"
            :class="{ 'is-dragging': dragging, 'is-verified': verified }"
            @pointermove="onMove"
            @pointerup="onUp"
            @pointercancel="onUp"
          >
            <div
              class="auth-slider__fill"
              :style="verified ? undefined : { width: `${SLIDER_INSET + offset + SLIDER_THUMB}px` }"
            />
            <button
              type="button"
              class="auth-slider__thumb"
              role="slider"
              aria-label="拖动验证，按右方向键或 End 完成"
              :aria-valuemin="0"
              :aria-valuemax="100"
              :aria-valuenow="
                verified ? 100 : Math.round((offset / Math.max(maxOffset(), 1)) * 100)
              "
              :style="{ left: `${SLIDER_INSET + offset}px` }"
              @pointerdown="onDown"
              @keydown.right.prevent="advanceVerification()"
              @keydown.end.prevent="advanceVerification(true)"
            >
              <v-icon :name="verified ? 'check' : 'chevrons-right'" :size="16" />
            </button>
            <span class="auth-slider__label" aria-live="polite">{{
              verified ? '验证通过' : '按住滑块拖动'
            }}</span>
          </div>
          <v-checkbox v-model="remember" label="记住用户名" />
          <p v-if="error" class="text-destructive text-sm" role="alert">{{ error }}</p>
          <v-button variant="primary" block class="mt-1" type="submit" :disabled="pending">{{
            pending ? '正在登录…' : '登录'
          }}</v-button>
          <p v-if="registrationOpen" class="text-muted-foreground mt-2 text-center text-[13px]">
            首次部署？
            <router-link class="text-brand underline underline-offset-4" to="/register"
              >注册管理员</router-link
            >
          </p>
        </form>
      </div>
    </section>
    <form-dialog :open="resetOpen" title="忘记密码" @update:open="resetOpen = $event">
      <p class="text-muted-foreground text-sm leading-relaxed">
        请联系管理员重置密码。管理员可以在用户管理中为你设置新密码。
      </p>
      <template #submit
        ><v-button variant="primary" type="button" @click="resetOpen = false"
          >知道了</v-button
        ></template
      >
    </form-dialog>
  </main>
</template>
