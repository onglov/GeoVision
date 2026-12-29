<template>
  <div class="app-shell" :class="`app-shell-${appMode}`">
    <AppHeader :title="title" :app-mode="appMode" @update:app-mode="$emit('update:appMode', $event)" />
    <main class="app-main">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import AppHeader from './AppHeader.vue';

withDefaults(
  defineProps<{
    title?: string;
    appMode?: 'learn' | 'edit';
  }>(),
  {
    title: '立体几何题',
    appMode: 'learn',
  },
);

defineEmits<{
  'update:appMode': [mode: 'learn' | 'edit'];
}>();
</script>

<style scoped>
.app-shell {
  min-height: 100%;
  padding-bottom: var(--playback-height);
}

.app-shell-learn {
  padding-bottom: calc(var(--playback-height) + 18px);
}

.app-main {
  height: calc(100dvh - var(--header-height) - var(--playback-height));
  min-height: 560px;
  padding: 18px 22px;
}

@media (max-width: 1199px) {
  .app-shell,
  .app-shell-learn {
    min-height: 100dvh;
    padding-bottom: 0;
  }

  .app-main {
    height: auto;
    min-height: calc(100dvh - var(--header-height));
    padding: 14px;
  }
}

@media (max-width: 767px) {
  .app-main {
    min-height: auto;
    padding: 10px;
  }
}
</style>
