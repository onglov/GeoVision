<template>
  <header class="app-header">
    <div class="brand">
      <div class="brand-mark">G</div>
      <div>
        <h1>GeoVision</h1>
        <p>立体几何可视化学习平台</p>
      </div>
    </div>
    <div class="header-status">
      <span>当前题目</span>
      <strong>{{ title }}</strong>
    </div>
    <div class="mode-switch" aria-label="模式切换">
      <button :class="{ active: appMode === 'learn' }" @click="$emit('update:appMode', 'learn')">学习模式</button>
      <button :class="{ active: appMode === 'edit' }" @click="$emit('update:appMode', 'edit')">编辑模式</button>
    </div>
  </header>
</template>

<script setup lang="ts">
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
.app-header {
  height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 28px;
  background: rgba(247, 251, 255, 0.9);
  border-bottom: 1px solid var(--color-border);
  backdrop-filter: blur(12px);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-mark {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  color: white;
  font-weight: 800;
  background: linear-gradient(145deg, #1677c8, #24a0d8);
  box-shadow: 0 10px 24px rgba(22, 119, 200, 0.28);
}

h1 {
  margin: 0;
  font-size: 22px;
  line-height: 1.05;
  letter-spacing: 0;
}

p {
  margin: 4px 0 0;
  color: var(--color-muted);
  font-size: 13px;
}

.header-status {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--color-muted);
  font-size: 13px;
}

.header-status strong {
  color: var(--color-text);
}

.mode-switch {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: #e8f4fc;
}

.mode-switch button {
  height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  color: var(--color-primary-dark);
  background: transparent;
  font-size: 13px;
  font-weight: 850;
}

.mode-switch button.active {
  color: white;
  background: var(--color-primary);
  box-shadow: 0 8px 20px rgba(22, 119, 200, 0.22);
}

@media (max-width: 900px) {
  .app-header {
    padding: 0 16px;
  }

  .header-status {
    display: none;
  }

  .mode-switch button {
    padding: 0 11px;
  }
}

@media (min-width: 768px) and (max-width: 1199px) {
  .app-header {
    height: var(--header-height);
  }

  .mode-switch button {
    min-width: 78px;
    height: 38px;
  }
}

@media (max-width: 520px) {
  .app-header {
    height: auto;
    min-height: var(--header-height);
    align-items: flex-start;
    gap: 10px;
    padding: 10px;
  }

  .brand-mark {
    width: 38px;
    height: 38px;
    border-radius: 13px;
  }

  h1 {
    font-size: 20px;
  }

  p {
    max-width: 210px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mode-switch {
    flex: 0 0 auto;
  }

  .mode-switch button {
    min-width: 72px;
    height: 38px;
    padding: 0 9px;
  }
}
</style>
