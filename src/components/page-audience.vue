<script setup lang="ts">
import { VButton } from 'vork-ui'
import { regionLabel, type PageAudience } from '@/api/analytics'
import { usePageAudience } from '@/composables/use-page-audience'
import { guestLabel, visitorLabel } from '@/utils/visitor-label'

const props = defineProps<{ site: string; path: string; days: number; initial?: PageAudience }>()
const { rows, total, loading, error, more, collapse } = usePageAudience(props)
</script>

<template>
  <div v-if="rows.length" class="bg-muted/30 mt-3 space-y-2 rounded-md p-3 text-xs">
    <p class="text-muted-foreground">访客 / 登录账号 / 地区</p>
    <div v-for="(row, index) in rows" :key="index" class="flex items-start justify-between gap-3">
      <div class="min-w-0 space-y-1 break-words">
        <p>
          {{ guestLabel(row.visitorId) }} ·
          {{ row.account ? visitorLabel(row.account, row.visitorId) : '未登录' }}
        </p>
        <p class="text-muted-foreground">{{ regionLabel(row) }}</p>
      </div>
      <span class="shrink-0 tabular-nums">{{ row.pageViews }} PV</span>
    </div>
    <p v-if="error" role="alert" class="text-destructive">{{ error }}</p>
    <div v-if="total > 3" class="flex flex-wrap gap-2">
      <v-button
        v-if="rows.length < total"
        size="sm"
        variant="ghost"
        :disabled="loading"
        @click="more"
      >
        {{ loading ? '加载中…' : `查看更多（${rows.length}/${total}）` }}
      </v-button>
      <v-button v-if="rows.length > 3" size="sm" variant="ghost" @click="collapse">收起</v-button>
    </div>
  </div>
</template>
