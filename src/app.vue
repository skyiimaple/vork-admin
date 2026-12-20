<script setup lang="ts">
import { VConfirmDialog, VToastHost } from 'vork-ui'
</script>

<template>
  <router-view />
  <v-toast-host />
  <v-confirm-dialog />
  <footer class="icp-footer">
    <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer"
      >粤ICP备2026165355号</a
    >
  </footer>
</template>
