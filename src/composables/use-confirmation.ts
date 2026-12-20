import { onScopeDispose, reactive } from 'vue'

export function useConfirmation() {
  const confirmation = reactive({ open: false, message: '' })
  let pending: ((accepted: boolean) => void) | undefined

  function resolveConfirmation(accepted: boolean) {
    confirmation.open = false
    const resolve = pending
    pending = undefined
    resolve?.(accepted)
  }

  function requestConfirmation(message: string) {
    resolveConfirmation(false)
    confirmation.message = message
    confirmation.open = true
    return new Promise<boolean>((resolve) => {
      pending = resolve
    })
  }

  onScopeDispose(() => resolveConfirmation(false))
  return { confirmation, requestConfirmation, resolveConfirmation }
}
