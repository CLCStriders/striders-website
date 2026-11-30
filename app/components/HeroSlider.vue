<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const currentSlide = ref(0)
const isPaused = ref(false)
let intervalId: ReturnType<typeof setInterval> | null = null

const runtimeConfig = useRuntimeConfig()
const images = computed(() => {
  const configuredImages = runtimeConfig.public.sliderImages
  return Array.isArray(configuredImages) ? configuredImages : []
})
const currentImage = computed(() => images.value[currentSlide.value] ?? '')

// Slider file names describe the photo, e.g. "2025-08-09-Bugatti-10k.jpg" -> "Bugatti 10k".
const currentAlt = computed(() => {
  const name = currentImage.value.split('/').pop() ?? ''
  const caption = name
    .replace(/\.[a-z]+$/i, '')
    .replace(/^\d{4}-\d{2}-\d{2}-/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
  return caption ? `CLC Striders: ${caption}` : 'CLC Striders'
})

const nextSlide = () => {
  if (!images.value.length) {
    return
  }

  currentSlide.value = (currentSlide.value + 1) % images.value.length
}

const previousSlide = () => {
  if (!images.value.length) {
    return
  }

  currentSlide.value = (currentSlide.value - 1 + images.value.length) % images.value.length
}

const goToSlide = (index: number) => {
  if (index < 0 || index >= images.value.length) {
    return
  }

  currentSlide.value = index

  if (!isPaused.value) {
    stopAutoAdvance()
    startAutoAdvance()
  }
}

const pauseSlider = () => {
  isPaused.value = true
  stopAutoAdvance()
}

const resumeSlider = () => {
  isPaused.value = false
  startAutoAdvance()
}

const togglePause = () => {
  if (isPaused.value) {
    resumeSlider()
    return
  }

  pauseSlider()
}

const stopAutoAdvance = () => {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
}

const startAutoAdvance = () => {
  if (intervalId || images.value.length < 2 || isPaused.value) {
    return
  }

  intervalId = setInterval(() => {
    if (images.value.length < 2) {
      stopAutoAdvance()
      return
    }

    nextSlide()
  }, 5000)
}

watch(
  images,
  () => {
    currentSlide.value = 0
    stopAutoAdvance()

    if (import.meta.client && !isPaused.value) {
      startAutoAdvance()
    }
  },
  { immediate: true },
)

onMounted(() => {
  startAutoAdvance()
})

onUnmounted(() => {
  stopAutoAdvance()
})
</script>

<template>
  <div class="not-prose block w-full mb-8">
    <div class="relative isolate block w-full h-[28rem] md:h-[32rem] overflow-hidden rounded-xl bg-black">
      <Transition name="fade">
        <img
          v-if="currentImage"
          :key="currentImage"
          :src="currentImage"
          :alt="currentAlt"
          class="absolute inset-0 w-full h-full object-cover pointer-events-none"
          loading="eager"
          decoding="async"
        >
      </Transition>

      <!-- Darken only the lower part, where the text sits, so faces stay clear -->
      <div class="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 via-55% to-black/0" />

      <div class="absolute inset-x-0 bottom-0 p-6 md:p-10 text-white">
        <h1 class="nav-header max-w-3xl text-4xl md:text-6xl lg:text-7xl leading-none text-balance">
          CLC Striders Running Club
        </h1>
        <p class="mt-3 max-w-xl text-base md:text-lg text-white/85">
          Road, track and cross country running in Cheltenham since 2008
        </p>

        <div class="mt-6 flex flex-wrap items-center gap-3">
          <NuxtLink to="/membership" class="btn btn-lg btn-primary">
            Join us
          </NuxtLink>
          <NuxtLink to="/about" class="btn btn-lg btn-on-photo">
            About the club
          </NuxtLink>
        </div>
      </div>

      <div class="absolute top-4 right-4 md:top-auto md:bottom-10 md:right-10 z-10 flex items-center gap-4">
        <div
          class="hidden sm:flex items-center"
          role="tablist"
          aria-label="Select hero image"
        >
          <button
            v-for="(_, index) in images"
            :key="`slide-select-${index}`"
            type="button"
            :class="['hero-dot', { 'hero-dot-active': index === currentSlide }]"
            role="tab"
            :aria-selected="index === currentSlide"
            :aria-label="`Show hero image ${index + 1}`"
            @click="goToSlide(index)"
          />
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="hero-control"
            :disabled="images.length < 2"
            aria-label="Show previous slide"
            @click="previousSlide"
          >
            <Icon name="lucide:chevron-left" class="size-4" />
          </button>
          <button
            type="button"
            class="hero-control"
            :disabled="images.length < 2"
            :aria-label="isPaused ? 'Resume slideshow' : 'Pause slideshow'"
            @click="togglePause"
          >
            <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="size-4" />
          </button>
          <button
            type="button"
            class="hero-control"
            :disabled="images.length < 2"
            aria-label="Show next slide"
            @click="nextSlide"
          >
            <Icon name="lucide:chevron-right" class="size-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 1s var(--ease-out);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-to,
.fade-leave-from {
  opacity: 1;
}

.btn-on-photo {
  background-color: rgb(0 0 0 / 0.4);
  color: rgb(255 255 255);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.35);
}

.btn-on-photo:hover {
  background-color: rgb(0 0 0 / 0.6);
}

.hero-control {
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: rgb(255 255 255);
  background-color: rgb(0 0 0 / 0.45);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.25);
  transition: background-color 150ms var(--ease-out);
}

.hero-control:hover:enabled {
  background-color: rgb(0 0 0 / 0.65);
}

.hero-control:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* A 16px wide hit area around a short bar */
.hero-dot {
  width: 16px;
  height: 24px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.hero-dot::before {
  content: '';
  width: 12px;
  height: 3px;
  border-radius: 2px;
  background-color: rgb(255 255 255 / 0.45);
  transition: background-color 150ms var(--ease-out);
}

.hero-dot:hover::before {
  background-color: rgb(255 255 255 / 0.75);
}

.hero-dot-active::before,
.hero-dot-active:hover::before {
  background-color: var(--color-club-green-500);
}
</style>
