import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useTheme } from 'vork-ui'

const LEGACY_THEME_KEY = 'manage-theme'
const SIDEBAR_KEY = 'vork-admin:sidebar'
const LEGACY_SIDEBAR_KEY = 'manage-sidebar-collapsed'

function readInitialCollapsed(): boolean {
  try {
    const saved = localStorage.getItem(SIDEBAR_KEY) ?? localStorage.getItem(LEGACY_SIDEBAR_KEY)
    return saved === '1'
  } catch {
    return false
  }
}

export const useUiStore = defineStore('ui', () => {
  const { resolvedTheme, toggleTheme: toggleVorkTheme, setTheme } = useTheme('vork:theme')
  const dark = computed(() => resolvedTheme.value === 'dark')
  const collapsed = ref(readInitialCollapsed())
  const commandOpen = ref(false)

  function toggleTheme() {
    toggleVorkTheme()
    try {
      localStorage.setItem(LEGACY_THEME_KEY, dark.value ? 'dark' : 'light')
    } catch {
      // Ignore storage failures
    }
  }

  function setCollapsed(next: boolean) {
    collapsed.value = next
    try {
      localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0')
      localStorage.setItem(LEGACY_SIDEBAR_KEY, next ? '1' : '0')
    } catch {
      // Ignore storage failures
    }
  }

  function toggleCollapsed() {
    setCollapsed(!collapsed.value)
  }

  function setCommandOpen(open: boolean) {
    commandOpen.value = open
  }

  return {
    dark,
    resolvedTheme,
    collapsed,
    commandOpen,
    setTheme,
    toggleTheme,
    setCollapsed,
    toggleCollapsed,
    setCommandOpen,
  }
})
