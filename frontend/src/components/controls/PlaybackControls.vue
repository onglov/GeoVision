<template>
  <footer class="playback" :class="`playback-${appMode}`">
    <div class="playback-left">
      <button @click="$emit('previous')">上一步</button>
      <button class="primary" @click="$emit('toggle-play')">{{ isPlaying ? '暂停' : '自动播放' }}</button>
      <button @click="$emit('next')">下一步</button>
      <button v-if="isScanningSurface" @click="$emit('reset-surface-scan')">重置扫描</button>
      <button @click="$emit('reset')">重置</button>
    </div>

    <div class="playback-tools">
      <div class="segmented">
        <button
          v-for="mode in scanModes"
          :key="mode.value"
          :class="{ active: scanMode === mode.value && isScanningSurface }"
          @click="$emit('select-scan-mode', mode.value)"
        >
          {{ mode.label }}
        </button>
      </div>
      <div class="segmented speed">
        <span>速度</span>
        <button
          v-for="speed in scanSpeeds"
          :key="speed.value"
          :class="{ active: scanSpeed === speed.value }"
          @click="$emit('update:scanSpeed', speed.value)"
        >
          {{ speed.label }}
        </button>
      </div>
      <label>
        <input
          type="checkbox"
          :checked="followScanLayer"
          @change="$emit('update:followScanLayer', ($event.target as HTMLInputElement).checked)"
        />
        扫描跟随
      </label>
      <div class="segmented follow-axis">
        <span>扫描跟随视图</span>
        <button
          v-for="axis in followAxes"
          :key="axis.value"
          :class="{ active: scanFollowAxis === axis.value }"
          @click="$emit('update:scanFollowAxis', axis.value)"
        >
          {{ axis.label }}
        </button>
      </div>
      <label>
        <input type="checkbox" :checked="layerEnabled" @change="$emit('toggle-layer')" />
        分层查看
      </label>
      <label>
        <input type="checkbox" :checked="explodeEnabled" @change="$emit('toggle-explode')" />
        爆炸视图
      </label>
      <label>
        <input
          type="checkbox"
          :checked="surfaceContributionEnabled"
          @change="$emit('update:surfaceContributionEnabled', ($event.target as HTMLInputElement).checked)"
        />
        显示表面积贡献
      </label>
      <div class="range-field">
        <span>散开程度</span>
        <input
          type="range"
          min="0"
          max="1.4"
          step="0.05"
          :value="explodeAmount"
          :disabled="!explodeEnabled"
          @input="$emit('update:explodeAmount', Number(($event.target as HTMLInputElement).value))"
        />
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import type { SurfaceScanMode } from '../../core/geometry/surfaceScanTrace';
import type { Axis } from '../../core/operations/operationTypes';

defineProps<{
  appMode: 'learn' | 'edit';
  isPlaying: boolean;
  layerEnabled: boolean;
  explodeEnabled: boolean;
  explodeAmount: number;
  surfaceContributionEnabled: boolean;
  isScanningSurface: boolean;
  scanMode: SurfaceScanMode;
  scanSpeed: number;
  followScanLayer: boolean;
  scanFollowAxis: Axis;
}>();

defineEmits<{
  previous: [];
  next: [];
  reset: [];
  'select-scan-mode': [mode: SurfaceScanMode];
  'reset-surface-scan': [];
  'toggle-play': [];
  'toggle-layer': [];
  'toggle-explode': [];
  'update:explodeAmount': [value: number];
  'update:surfaceContributionEnabled': [value: boolean];
  'update:scanSpeed': [value: number];
  'update:followScanLayer': [value: boolean];
  'update:scanFollowAxis': [value: Axis];
}>();

const scanModes: Array<{ value: SurfaceScanMode; label: string }> = [
  { value: 'quick_summary', label: '快速统计' },
  { value: 'counted_only', label: '重点扫描' },
  { value: 'full_scan', label: '精讲扫描' },
];

const scanSpeeds = [
  { value: 1000, label: '慢' },
  { value: 500, label: '中' },
  { value: 200, label: '快' },
  { value: 60, label: '极快' },
];

const followAxes: Array<{ value: Axis; label: string }> = [
  { value: 'x', label: '左右层' },
  { value: 'y', label: '上下层' },
  { value: 'z', label: '前后层' },
];
</script>

<style scoped>
.playback {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: var(--playback-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 14px 24px;
  background: rgba(255, 255, 255, 0.94);
  border-top: 1px solid var(--color-border);
  box-shadow: 0 -16px 40px rgba(21, 48, 68, 0.1);
  backdrop-filter: blur(16px);
  z-index: 10;
}

.playback-learn {
  min-height: calc(var(--playback-height) + 12px);
  padding: 16px 28px;
}

.playback-left,
.playback-tools {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-wrap: wrap;
}

button {
  flex: 0 0 auto;
  height: 42px;
  padding: 0 16px;
  border-radius: var(--radius-control);
  color: var(--color-text);
  background: #eef6fb;
  font-size: 14px;
  font-weight: 750;
}

.playback-learn button {
  min-width: 88px;
  height: 52px;
  padding: 0 20px;
  border-radius: 16px;
  font-size: 16px;
}

.playback-learn .primary {
  min-width: 118px;
}

button.primary {
  color: white;
  background: var(--color-primary);
  box-shadow: 0 12px 26px rgba(22, 119, 200, 0.24);
}

button.active {
  color: white;
  background: #0f5c9b;
}

label {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--color-text);
  white-space: nowrap;
  font-size: 14px;
  font-weight: 700;
}

.range-field {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--color-muted);
  font-size: 13px;
  font-weight: 700;
}

.segmented {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
  background: #eef6fb;
}

.segmented span {
  padding: 0 6px;
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 800;
}

.segmented button {
  height: 32px;
  padding: 0 10px;
  border-radius: 10px;
  background: transparent;
  box-shadow: none;
  font-size: 13px;
  white-space: nowrap;
}

.segmented button.active {
  color: white;
  background: var(--color-primary);
}

.range-field input {
  width: 150px;
  accent-color: var(--color-primary);
}

.playback-learn .speed,
.playback-learn .follow-axis {
  display: none;
}

.playback-learn label {
  min-height: 44px;
  font-size: 15px;
}

@media (max-width: 900px) {
  .playback {
    position: static;
    height: auto;
    min-height: 0;
    align-items: flex-start;
    flex-direction: column;
    padding: 12px 14px calc(12px + env(safe-area-inset-bottom));
  }

  .playback-left,
  .playback-tools {
    width: 100%;
    flex-wrap: wrap;
  }
}

@media (min-width: 901px) and (max-width: 1199px) {
  .playback {
    position: static;
    height: auto;
    min-height: 0;
    align-items: flex-start;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
  }

  .playback-left {
    flex: 0 0 auto;
  }

  .playback-tools {
    justify-content: flex-end;
  }

  button {
    min-height: 44px;
  }
}

@media (max-width: 767px) {
  .playback {
    gap: 12px;
  }

  .playback-left {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .playback-left button {
    width: 100%;
    min-width: 0;
    height: 48px;
    padding: 0 10px;
    font-size: 15px;
  }

  .playback-left .primary {
    grid-column: span 2;
    min-width: 0;
  }

  .playback-tools {
    gap: 8px;
  }

  .segmented {
    width: 100%;
    flex-wrap: wrap;
  }

  .segmented button {
    flex: 1 1 86px;
    min-height: 38px;
  }

  label {
    min-height: 44px;
    padding: 0 8px;
  }

  .range-field {
    width: 100%;
    align-items: stretch;
    flex-direction: column;
  }

  .range-field input {
    width: 100%;
  }
}
</style>
