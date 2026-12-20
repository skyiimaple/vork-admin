<script setup lang="ts">
import { useRouter } from 'vue-router'
import { VButton } from 'vork-ui'

const router = useRouter()
</script>

<template>
  <section class="flex min-h-[60vh] flex-col items-center justify-center text-center">
    <p
      class="text-muted-foreground/30 mb-3 text-7xl font-semibold tracking-tighter"
      aria-hidden="true"
    >
      403
    </p>
    <h1>没有权限</h1>
    <p class="text-muted-foreground mt-3 max-w-sm text-sm leading-relaxed">
      当前账号不能打开这个页面。如需访问，请联系管理员分配角色。
    </p>
    <div class="mt-6 flex flex-wrap justify-center gap-2">
      <v-button variant="primary" @click="router.push('/articles')">返回文章</v-button>
      <v-button variant="outline" @click="router.push('/dashboard')">去看板</v-button>
    </div>
  </section>
</template>
