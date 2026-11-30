<script setup lang="ts">
import { customNavigation } from '../config/navigation'

const route = useRoute()
const mobileMenuOpen = ref(false)

const isActiveLink = (path: string) => {
  return route.path === path
}

const isActiveGroup = (children: { title: string; path: string }[]) => {
  return children.some(child => route.path === child.path)
}

const activeText = 'text-club-green-700 dark:text-club-green-400'
</script>

<template>
  <div
    class="sticky top-0 z-30 flex justify-between items-center px-4 py-4 mx-auto sm:px-8 max-w-5xl mb-6 bg-surface ring-1 ring-line rounded-b-2xl md:rounded-2xl shadow-sm">
    <!-- Desktop Navigation -->
    <nav aria-label="Main" class="hidden md:flex items-center gap-6 nav-header text-ink text-xl lg:text-2xl">
      <template v-for="link in customNavigation" :key="link.title">
        <!-- Link with children (dropdown) -->
        <div v-if="link.children" class="relative group">
          <button
type="button" aria-haspopup="true" :class="[
            'nav-header relative transition-colors cursor-pointer',
            isActiveGroup(link.children) ? activeText : 'hover:text-club-green-700 dark:hover:text-club-green-400'
          ]">
            {{ link.title }}
          </button>
          <!-- Dropdown menu: padding rather than margin keeps the hover area unbroken -->
          <div
            class="absolute left-0 top-full pt-3 z-50 invisible opacity-0 translate-y-1 transition-[opacity,transform,visibility] duration-150 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0">
            <div class="min-w-40 p-1 bg-surface ring-1 ring-line rounded-xl shadow-lg">
              <NuxtLink
v-for="child in link.children" :key="child.path" :to="child.path"
                class="nav-header block px-3 py-2 rounded-lg text-lg transition-colors hover:bg-raised"
                :class="isActiveLink(child.path) ? activeText : 'text-ink'">
                {{ child.title }}
              </NuxtLink>
            </div>
          </div>
        </div>

        <!-- Desktop Home logo -->
        <NuxtLink
v-else-if="link.path === '/'" to="/" aria-label="CLC Striders home"
          class="flex items-center gap-3 transition-opacity hover:opacity-80">
          <span class="nav-header text-lg text-club-green-600 dark:text-club-green-400">CLC Striders</span>
          <img
src="/assets/img/striders-logo-light.png" alt="" class="h-10 w-auto block dark:hidden"
            loading="eager" decoding="async">
          <img
src="/assets/img/striders-logo-dark.png" alt="" class="h-10 w-auto hidden dark:block"
            loading="eager" decoding="async">
        </NuxtLink>

        <!-- Simple link (no children) -->
        <NuxtLink
v-else :to="link.path" :class="[
          'relative transition-colors',
          isActiveLink(link.path) ? activeText : 'hover:text-club-green-700 dark:hover:text-club-green-400'
        ]">
          {{ link.title }}
        </NuxtLink>
      </template>
    </nav>

    <!-- Mobile: Burger Menu Button -->
    <button
type="button" aria-label="Open menu" :aria-expanded="mobileMenuOpen" class="icon-btn md:hidden"
      @click="mobileMenuOpen = !mobileMenuOpen">
      <Icon name="lucide:menu" class="size-4.5" />
    </button>

    <NuxtLink
to="/" aria-label="CLC Striders home"
      class="md:hidden absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 transition-opacity hover:opacity-80">
      <span class="nav-header text-lg text-club-green-600 dark:text-club-green-400">CLC Striders</span>
      <img
src="/assets/img/striders-logo-light.png" alt="" class="h-8 w-auto block dark:hidden"
        loading="eager" decoding="async">
      <img
src="/assets/img/striders-logo-dark.png" alt="" class="h-8 w-auto hidden dark:block"
        loading="eager" decoding="async">
    </NuxtLink>

    <!-- Color Mode Switch -->
    <ColorModeSwitch />
  </div>

  <!-- Mobile Menu Overlay -->
  <Transition name="fade">
    <div v-if="mobileMenuOpen" class="fixed inset-0 bg-black/50 z-40 md:hidden" @click="mobileMenuOpen = false" />
  </Transition>

  <!-- Mobile Menu Drawer -->
  <Transition name="slide">
    <div
v-if="mobileMenuOpen"
      class="fixed top-0 left-0 h-full w-64 bg-surface ring-1 ring-line z-50 md:hidden overflow-y-auto">
      <div class="p-4">
        <div class="flex items-center mb-4">
          <button type="button" aria-label="Close menu" class="icon-btn" @click="mobileMenuOpen = false">
            <Icon name="lucide:x" class="size-4.5" />
          </button>
        </div>

        <nav aria-label="Main" class="space-y-1">
          <template v-for="link in customNavigation" :key="link.title">
            <!-- Link with children -->
            <div v-if="link.children" class="space-y-1">
              <p class="nav-header px-3 pt-5 pb-1 text-lg text-ink-3">
                {{ link.title }}
              </p>
              <NuxtLink
v-for="child in link.children" :key="child.path" :to="child.path"
                class="nav-header flex items-center h-11 px-6 text-lg rounded-lg transition-colors" :class="isActiveLink(child.path)
                  ? ['bg-raised', activeText]
                  : 'text-ink hover:bg-raised'"
                @click="mobileMenuOpen = false">
                {{ child.title }}
              </NuxtLink>
            </div>

            <!-- Simple link -->
            <NuxtLink
v-else :to="link.path" class="nav-header flex items-center h-11 px-3 text-lg rounded-lg transition-colors"
              :class="isActiveLink(link.path)
                ? ['bg-raised', activeText]
                : 'text-ink hover:bg-raised'"
              @click="mobileMenuOpen = false">
              {{ link.title }}
            </NuxtLink>
          </template>
        </nav>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms var(--ease-out);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 300ms var(--ease-out);
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(-100%);
}
</style>
