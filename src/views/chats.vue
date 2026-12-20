<script setup lang="ts">
import { ref } from 'vue'
import { VButton, VInput } from 'vork-ui'

interface Thread {
  id: string
  title: string
  preview: string
  messages: string[]
}

const threads = ref<Thread[]>([
  {
    id: 'edit',
    title: '编辑协作',
    preview: '关于发布流程…',
    messages: ['先把草稿审一下再发布。', '好，我晚上改。'],
  },
  { id: 'system', title: '系统通知', preview: '新用户已开通', messages: ['编辑账号已开通。'] },
])
const activeId = ref('edit')
const draft = ref('')
const active = () => threads.value.find((item) => item.id === activeId.value)

function send() {
  const text = draft.value.trim()
  const thread = active()
  if (!text || !thread) return
  thread.messages.push(text)
  thread.preview = text
  draft.value = ''
}
</script>

<template>
  <div class="mb-3">
    <h1 class="text-xl font-semibold tracking-tight">Chats</h1>
    <p class="text-muted-foreground mt-1">
      会话预览：此处的演示消息仅保存在当前页面，不会发送或同步。
    </p>
  </div>
  <section class="chat-workspace bg-card flex min-h-[460px] overflow-hidden rounded-[10px] border">
    <aside class="w-36 shrink-0 space-y-1 border-r p-2 sm:w-56">
      <v-button
        v-for="thread in threads"
        :key="thread.id"
        :variant="thread.id === activeId ? 'secondary' : 'ghost'"
        block
        style="justify-content: flex-start; height: auto; padding: 10px 12px"
        @click="activeId = thread.id"
      >
        <div class="min-w-0 text-left">
          <div class="text-[14px] font-medium">{{ thread.title }}</div>
          <div class="text-muted-foreground mt-0.5 truncate text-xs font-normal">
            {{ thread.preview }}
          </div>
        </div>
      </v-button>
    </aside>
    <div class="flex min-w-0 flex-1 flex-col">
      <div class="flex flex-1 flex-col gap-2 overflow-auto p-4">
        <div
          v-for="(message, index) in active()?.messages"
          :key="index"
          class="bg-muted max-w-[90%] rounded-lg px-3 py-2 text-sm sm:max-w-[70%]"
        >
          {{ message }}
        </div>
      </div>
      <form class="flex gap-2 border-t p-3" @submit.prevent="send">
        <div class="min-w-0 flex-1">
          <v-input v-model="draft" placeholder="输入消息…" />
        </div>
        <v-button variant="primary" size="md" type="submit" icon="send">发送</v-button>
      </form>
    </div>
  </section>
</template>
