<script setup lang="ts">
import type { Prize } from "../types";

defineProps<{
  prize: Prize;
  confirming?: boolean;
}>();

const emit = defineEmits<{
  (event: "confirm"): void;
}>();
</script>

<template>
  <Transition name="prize-pop" appear>
    <article class="prize-reveal" role="dialog" aria-modal="true" aria-labelledby="prize-title">
      <div class="prize-reveal__spark">✦</div>
      <img v-if="prize.imageUrl" class="prize-reveal__image" :src="prize.imageUrl" :alt="prize.name" />
      <div v-else class="prize-reveal__icon" aria-hidden="true">🎁</div>
      <span class="prize-reveal__eyebrow">YOU WON</span>
      <h3 id="prize-title">{{ prize.name }}</h3>
      <p v-if="prize.description">{{ prize.description }}</p>
      <button type="button" :disabled="confirming" @click="emit('confirm')">
        {{ confirming ? "Closing…" : "Awesome!" }}
      </button>
    </article>
  </Transition>
</template>

<style scoped>
.prize-reveal {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 6;
  width: min(82%, 330px);
  padding: 28px;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 24px 70px rgba(5, 47, 40, 0.3);
  text-align: center;
}

.prize-reveal__spark {
  position: absolute;
  top: 18px;
  right: 22px;
  color: #00c6a2;
  font-size: 24px;
}

.prize-reveal__image,
.prize-reveal__icon {
  width: 88px;
  height: 88px;
  margin: 0 auto 16px;
  border-radius: 22px;
  object-fit: cover;
}

.prize-reveal__icon {
  display: grid;
  place-items: center;
  background: linear-gradient(145deg, #d9fff7, #f2fffc);
  font-size: 42px;
}

.prize-reveal__eyebrow {
  color: #00a98d;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.18em;
}

h3 {
  margin: 8px 0;
  color: #102c28;
  font-size: 25px;
}

p {
  margin: 0 0 20px;
  color: #6b817d;
  line-height: 1.6;
}

button {
  width: 100%;
  border: 0;
  border-radius: 12px;
  padding: 13px 18px;
  color: #fff;
  background: #00b99a;
  box-shadow: 0 10px 24px rgba(0, 185, 154, 0.24);
  font-weight: 750;
  cursor: pointer;
}

button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.prize-pop-enter-active,
.prize-pop-leave-active {
  transition: opacity 260ms ease, transform 360ms cubic-bezier(0.2, 0.9, 0.2, 1.15);
}

.prize-pop-enter-from,
.prize-pop-leave-to {
  opacity: 0;
  transform: translate(-50%, -44%) scale(0.78);
}
</style>
