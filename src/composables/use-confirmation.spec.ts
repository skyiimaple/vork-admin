import { effectScope } from 'vue'
import { expect, it } from 'vitest'
import { useConfirmation } from './use-confirmation'

it('only accepts an explicit confirmation and cancels pending requests on disposal', async () => {
  const scope = effectScope()
  const dialog = scope.run(() => useConfirmation())!
  const cancelled = dialog.requestConfirmation('删除第一条？')
  expect(dialog.confirmation.open).toBe(true)
  dialog.resolveConfirmation(false)
  expect(await cancelled).toBe(false)
  const accepted = dialog.requestConfirmation('删除第二条？')
  dialog.resolveConfirmation(true)
  expect(await accepted).toBe(true)
  expect(dialog.confirmation.open).toBe(false)
  const abandoned = dialog.requestConfirmation('离开页面时取消')
  scope.stop()
  expect(await abandoned).toBe(false)
})
it('cancels the previous request when a new confirmation replaces it', async () => {
  const scope = effectScope()
  const dialog = scope.run(() => useConfirmation())!
  const first = dialog.requestConfirmation('第一条')
  const second = dialog.requestConfirmation('第二条')
  expect(await first).toBe(false)
  expect(dialog.confirmation.message).toBe('第二条')
  dialog.resolveConfirmation(false)
  expect(await second).toBe(false)
  scope.stop()
})
