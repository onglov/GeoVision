<template>
  <div class="view-toolbar">
    <div class="tool-group">
      <button :class="{ active: layerEnabled }" @click="$emit('toggle-layer')">分层</button>
      <button :class="{ active: explodeEnabled }" @click="$emit('toggle-explode')">爆炸</button>
    </div>
    <div class="tool-group view-group" aria-label="快捷视角">
      <button v-for="view in cameraViews" :key="view.name" @click="$emit('set-camera-view', view.name)">
        {{ view.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CameraViewName } from '../../renderer/three/cameraControls';

defineProps<{
  layerEnabled: boolean;
  explodeEnabled: boolean;
}>();

defineEmits<{
  'toggle-layer': [];
  'toggle-explode': [];
  'set-camera-view': [viewName: CameraViewName];
}>();

const cameraViews: { name: CameraViewName; label: string }[] = [
  { name: 'front', label: '正面' },
  { name: 'back', label: '背面' },
  { name: 'left', label: '左侧' },
  { name: 'right', label: '右侧' },
  { name: 'top', label: '俯视' },
  { name: 'bottom', label: '仰视' },
  { name: 'iso', label: '等轴' },
];
</script>

<style scoped>
.view-toolbar {
  position: absolute;
  top: 16px;
  left: 16px;
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 8px;
  z-index: 2;
}

.tool-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.view-group {
  max-width: min(430px, calc(100vw - 420px));
}

button {
  height: 36px;
  padding: 0 13px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  box-shadow: 0 8px 20px rgba(21, 48, 68, 0.08);
  font-size: 13px;
  font-weight: 700;
}

button.active {
  color: white;
  background: var(--color-primary);
  border-color: var(--color-primary);
}

@media (max-width: 900px) {
  .view-toolbar {
    right: 16px;
  }

  .view-group {
    max-width: 100%;
  }
}

@media (min-width: 768px) and (max-width: 1199px) {
  .view-toolbar {
    top: 12px;
    left: 12px;
    right: 12px;
    gap: 6px;
  }

  .tool-group {
    gap: 6px;
  }

  button {
    height: 38px;
    padding: 0 11px;
    font-size: 12px;
  }
}

@media (max-width: 767px) {
  .view-toolbar {
    top: 10px;
    left: 10px;
    right: 10px;
    gap: 6px;
  }

  .tool-group {
    gap: 6px;
  }

  .view-group {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    width: 100%;
  }

  button {
    height: 40px;
    padding: 0 7px;
    font-size: 12px;
  }
}
</style>
