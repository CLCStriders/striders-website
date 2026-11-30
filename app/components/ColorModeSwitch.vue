<script setup lang="ts">
const colorMode = useColorMode()
const onClick = () => (colorMode.value === 'light' ? (colorMode.preference = 'dark') : (colorMode.preference = 'light'))
</script>

<template>
  <button
    type="button"
    aria-label="Color Mode"
    class="icon-btn"
    @click="onClick"
  >
    <ColorScheme placeholder="">
      <template v-if="colorMode.value === 'dark'">
        <Icon
          name="i-lucide-moon"
          class="size-4.5"
        />
        <span class="sr-only">Dark Mode</span>
      </template>
      <template v-else>
        <Icon
          name="i-lucide-sun"
          class="size-4.5"
        />
        <span class="sr-only">Light Mode</span>
      </template>
    </ColorScheme>
  </button>
</template>
