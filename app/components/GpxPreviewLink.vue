<script setup lang="ts">
interface Props {
  src: string
  title?: string
  linkLabel?: string
  previewLabel?: string
  hideLabel?: string
  height?: number
}

withDefaults(defineProps<Props>(), {
  title: 'GPX route preview',
  linkLabel: 'GPX',
  previewLabel: 'Preview route',
  hideLabel: 'Hide preview',
  height: 320,
})

const isOpen = ref(false)
</script>

<template>
  <span class="not-prose gpx-preview-inline">
    <a :href="src" class="gpx-link" target="_blank" rel="noopener noreferrer">
      {{ linkLabel }}
    </a>
    <button type="button" class="btn btn-xs btn-secondary ml-2" :aria-expanded="isOpen" @click="isOpen = !isOpen">
      {{ isOpen ? hideLabel : previewLabel }}
    </button>
  </span>

  <div v-if="isOpen" class="not-prose gpx-preview-panel-wrap">
    <div class="gpx-preview-panel">
      <GpxRouteMap :src="src" :title="title" :height="height" />
    </div>
  </div>
</template>

<style scoped>
.gpx-preview-inline {
  display: inline-flex;
  align-items: center;
  vertical-align: baseline;
}

.gpx-link {
  color: var(--accent-ink);
  text-decoration: underline;
}

.gpx-link:hover {
  color: var(--ink);
}

.gpx-preview-panel-wrap {
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  padding-left: max(1rem, env(safe-area-inset-left));
  padding-right: max(1rem, env(safe-area-inset-right));
  margin-top: 12px;
}

.gpx-preview-panel {
  width: min(80vw, 56rem);
  max-width: 100%;
  margin-left: auto;
  margin-right: auto;
}
</style>
