<script setup lang="ts">
defineProps<{ active: boolean }>();
</script>

<template>
  <Transition name="overlay-fade">
    <div v-if="active" class="overlay-mask" aria-hidden="true" />
  </Transition>
</template>

<style scoped>
.overlay-mask {
  position: absolute;
  inset: 0;
  z-index: 4;
  border-radius: 28px;
  background: rgba(7, 27, 24, 0.52);
  backdrop-filter: blur(5px);
}

.overlay-fade-enter-active,
.overlay-fade-leave-active {
  transition: opacity 240ms ease;
}

.overlay-fade-enter-from,
.overlay-fade-leave-to {
  opacity: 0;
}
</style>
