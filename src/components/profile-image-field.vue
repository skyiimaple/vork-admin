<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { VButton, VInput, useToast } from 'vork-ui'
import { apiBase, errorMessage } from '@/api/client'
import { uploadAdminAsset } from '@/api/files'
import { IMAGE_ACCEPT, resolvePublicMediaUrl, validateImageUploadFile } from '@/utils/files'

const props = withDefaults(
  defineProps<{
    modelValue: string
    title: string
    hint?: string
    placeholder?: string
    previewShape?: 'avatar' | 'qr'
    canUpload?: boolean
    uploadLabel?: string
    folder?: string
    bizType?: string
    bizId?: string
  }>(),
  {
    hint: '',
    placeholder: '上传自动填入，也可粘贴图片地址',
    previewShape: 'qr',
    canUpload: true,
    uploadLabel: '上传图片',
    folder: 'blog-profile',
    bizType: 'blog_profile',
    bizId: '',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const toast = useToast()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const previewError = ref(false)

const previewSrc = computed(() => resolvePublicMediaUrl(props.modelValue, apiBase()))

watch(previewSrc, () => {
  previewError.value = false
})

function triggerUpload() {
  if (!props.canUpload || uploading.value) return
  fileInput.value?.click()
}

function clearValue() {
  emit('update:modelValue', '')
}

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const reason = validateImageUploadFile(file)
  if (reason) {
    toast.error(reason)
    input.value = ''
    return
  }

  uploading.value = true
  try {
    const uploaded = await uploadAdminAsset({
      file,
      folder: props.folder,
      bizType: props.bizType,
      bizId: props.bizId || undefined,
    })
    emit('update:modelValue', uploaded.url)
    toast.success('图片已上传，点击右上角「保存配置」即可在博客生效')
  } catch (err) {
    toast.error(errorMessage(err))
  } finally {
    uploading.value = false
    input.value = ''
  }
}
</script>

<template>
  <div class="flex h-full flex-col gap-3 rounded-xl border p-4">
    <div>
      <div class="text-sm font-medium">{{ title }}</div>
      <p v-if="hint" class="text-muted-foreground mt-0.5 text-xs">{{ hint }}</p>
    </div>

    <div class="flex items-center gap-3.5">
      <div
        v-if="previewSrc && !previewError"
        :class="
          previewShape === 'avatar'
            ? 'h-24 w-24 shrink-0 overflow-hidden rounded-xl border'
            : 'flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white p-1.5'
        "
      >
        <img
          :src="previewSrc"
          :alt="title"
          :class="
            previewShape === 'avatar'
              ? 'h-full w-full object-cover'
              : 'h-full w-full object-contain'
          "
          @error="previewError = true"
        />
      </div>
      <div
        v-else
        class="text-muted-foreground flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed p-2 text-center text-xs"
      >
        {{ previewError ? '加载失败' : '未上传' }}
      </div>

      <div class="flex min-w-0 flex-1 flex-col items-start justify-center gap-2">
        <input
          ref="fileInput"
          type="file"
          class="hidden"
          :accept="IMAGE_ACCEPT"
          @change="handleFileChange"
        />
        <v-button
          variant="outline"
          size="sm"
          class="whitespace-nowrap"
          :loading="uploading"
          :disabled="!canUpload || uploading"
          @click="triggerUpload"
        >
          {{ uploadLabel }}
        </v-button>
        <v-button
          v-if="modelValue"
          variant="ghost"
          size="sm"
          class="whitespace-nowrap"
          @click="clearValue"
        >
          清除
        </v-button>
        <p v-if="!canUpload" class="text-muted-foreground text-xs">
          缺少 <code>file:write</code> 权限，请直接粘贴地址。
        </p>
      </div>
    </div>

    <label class="flex flex-col gap-1 text-xs font-medium">
      图片地址
      <v-input
        :model-value="modelValue"
        :placeholder="placeholder"
        @update:model-value="emit('update:modelValue', String($event))"
      />
    </label>

    <slot name="extra" />
  </div>
</template>
