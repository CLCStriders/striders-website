<script setup lang="ts">
const showMap = ref(false)

const embedUrl = 'https://www.google.com/maps?q=CLC+Health+%26+Fitness+Centre%2C+Malvern+Road%2C+Cheltenham&output=embed'
</script>

<template>
  <section class="not-prose mb-12" aria-label="Club meeting details">
    <div class="grid items-start gap-4 md:grid-cols-2">
      <article class="meeting-card">
        <div class="meeting-card-body">
          <h2 class="meeting-card-label">
            <Icon name="lucide:map-pin" class="size-4 text-ink-3" aria-hidden="true" />
            Where we meet
          </h2>
          <p class="meeting-card-main">CLC Health &amp; Fitness Centre</p>
          <p class="meeting-card-copy">Malvern Road, Cheltenham</p>

          <button
            type="button"
            class="btn btn-sm btn-secondary mt-4"
            :aria-expanded="showMap"
            @click="showMap = !showMap"
          >
            {{ showMap ? 'Hide map' : 'View map' }}
          </button>
        </div>

        <div v-if="showMap" class="meeting-map-wrap">
          <iframe
            :src="embedUrl"
            class="meeting-map"
            title="CLC Health and Fitness Centre map"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
          />
        </div>
      </article>

      <article class="meeting-card">
        <div class="meeting-card-body">
          <h2 class="meeting-card-label">
            <Icon name="lucide:clock-3" class="size-4 text-ink-3" aria-hidden="true" />
            When we train
          </h2>
          <p class="meeting-card-main tabular-nums">Monday and Wednesday, 6:30pm</p>
          <p class="meeting-card-copy">Social run on Mondays, intervals on Wednesdays</p>

          <NuxtLink to="/training" class="btn btn-sm btn-secondary mt-4">
            Training sessions
          </NuxtLink>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.meeting-card {
  overflow: hidden;
  border-radius: 12px;
  background-color: var(--surface);
  box-shadow: inset 0 0 0 1px var(--line);
}

.meeting-card-body {
  padding: 20px;
}

.meeting-card-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 0.875rem;
  line-height: 20px;
  font-weight: 500;
  color: var(--ink-2);
}

.meeting-card-main {
  margin: 8px 0 0;
  font-size: 1.125rem;
  line-height: 28px;
  font-weight: 500;
  color: var(--ink);
}

.meeting-card-copy {
  margin: 4px 0 0;
  font-size: 0.9375rem;
  line-height: 24px;
  color: var(--ink-2);
}

.meeting-map-wrap {
  border-top: 1px solid var(--line);
}

.meeting-map {
  width: 100%;
  height: 240px;
  border: 0;
  display: block;
}
</style>
