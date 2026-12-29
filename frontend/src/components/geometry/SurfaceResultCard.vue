<template>
  <section class="panel result-card">
    <p>最终表面积</p>
    <strong>{{ total }}</strong>
    <div class="result-grid">
      <span>剩余小方块：{{ visibleVoxelCount }}</span>
      <span>挖掉小方块：{{ removedVoxelCount }}</span>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  total: number;
  visibleVoxelCount: number;
  removedVoxelCount: number;
}>();
</script>

<style scoped>
.result-card {
  padding: 18px;
  background: linear-gradient(150deg, #ffffff, #edf8ff);
}

p {
  margin: 0 0 6px;
  color: var(--color-muted);
  font-size: 13px;
  font-weight: 700;
}

strong {
  display: block;
  color: var(--color-primary-dark);
  font-size: 42px;
  line-height: 1;
}

.result-grid {
  display: grid;
  gap: 6px;
  margin-top: 14px;
  color: var(--color-muted);
  font-size: 13px;
}

@media (max-width: 1199px) {
  .result-card {
    padding: 14px;
  }

  strong {
    font-size: 36px;
  }
}

@media (max-width: 767px) {
  .result-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
