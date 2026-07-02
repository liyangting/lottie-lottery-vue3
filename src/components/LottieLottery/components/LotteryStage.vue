<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";
import idleAnimation from "../animations/idle.json";
import shakingAnimation from "../animations/shaking.json";
import droppingAnimation from "../animations/dropping.json";
import revealingAnimation from "../animations/revealing.json";
import openAnimation from "../animations/open.json";
import type { LottieAnimationSource, LottieLotteryAnimations, LotteryStatus } from "../types";
import LottiePlayer from "./LottiePlayer.vue";

const props = withDefaults(
  defineProps<{
    status: LotteryStatus;
    animations?: LottieLotteryAnimations;
    fallbackDuration?: number;
  }>(),
  {
    fallbackDuration: 900,
  },
);

const emit = defineEmits<{
  (event: "complete", status: LotteryStatus): void;
  (event: "animation-error", error: unknown): void;
}>();

const builtInAnimations: Record<LotteryStatus, LottieAnimationSource> = {
  idle: idleAnimation,
  shaking: shakingAnimation,
  dropping: droppingAnimation,
  revealing: revealingAnimation,
  open: openAnimation,
};

const currentAnimation = computed<LottieAnimationSource | undefined>(() => {
  if (props.animations !== undefined) return props.animations[props.status];
  return builtInAnimations[props.status];
});

const shouldLoop = computed(() => props.status === "idle" || props.status === "open");
const isTransient = computed(() => ["shaking", "dropping", "revealing"].includes(props.status));
let fallbackTimer: number | undefined;

const clearFallback = () => {
  if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
  fallbackTimer = undefined;
};

watch(
  () => [props.status, currentAnimation.value, props.fallbackDuration] as const,
  () => {
    clearFallback();
    if (!currentAnimation.value && isTransient.value) {
      const targetStatus = props.status;
      fallbackTimer = window.setTimeout(
        () => emit("complete", targetStatus),
        Math.max(0, props.fallbackDuration),
      );
    }
  },
  { immediate: true },
);

const handleComplete = () => {
  if (isTransient.value) emit("complete", props.status);
};

onBeforeUnmount(clearFallback);
</script>

<template>
  <div class="lottery-stage" :class="`lottery-stage--${status}`">
    <LottiePlayer
      v-if="currentAnimation"
      :key="status"
      class="lottery-stage__animation"
      :src="typeof currentAnimation === 'string' ? currentAnimation : undefined"
      :animation-data="typeof currentAnimation === 'object' ? currentAnimation : undefined"
      :autoplay="true"
      :loop="shouldLoop"
      @complete="handleComplete"
      @error="emit('animation-error', $event)"
    />

    <div v-else class="lottery-stage__fallback" :data-state="status" aria-hidden="true">
      <div class="fallback-orbit">
        <span />
        <span />
        <span />
      </div>
      <div class="fallback-core">✦</div>
    </div>
  </div>
</template>

<style scoped>
.lottery-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 1.12;
  min-height: 330px;
}

.lottery-stage__animation {
  position: absolute;
  inset: 0;
}

.lottery-stage__fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.fallback-core {
  position: relative;
  z-index: 1;
  display: grid;
  width: 110px;
  height: 110px;
  place-items: center;
  border-radius: 32px;
  color: #fff;
  background: linear-gradient(145deg, #00d7b3, #00a98d);
  box-shadow: 0 18px 45px rgba(0, 185, 154, 0.24);
  font-size: 36px;
}

.fallback-orbit {
  position: absolute;
  width: 220px;
  height: 220px;
  border: 1px dashed #8fe8d8;
  border-radius: 50%;
  animation: orbit 2.4s linear infinite;
}

.fallback-orbit span {
  position: absolute;
  width: 18px;
  height: 18px;
  border-radius: 7px;
  background: #00c9a7;
}

.fallback-orbit span:nth-child(1) { top: 8px; left: 56px; }
.fallback-orbit span:nth-child(2) { right: -2px; top: 96px; background: #6c63ff; }
.fallback-orbit span:nth-child(3) { bottom: 15px; left: 32px; background: #ffbd59; }

[data-state="shaking"] .fallback-core { animation: shake 160ms ease-in-out infinite alternate; }
[data-state="dropping"] .fallback-core { animation: drop 700ms ease-in infinite; }
[data-state="revealing"] .fallback-core { animation: reveal 700ms ease-out infinite alternate; }

@keyframes orbit { to { transform: rotate(360deg); } }
@keyframes shake { to { transform: rotate(5deg) scale(1.03); } }
@keyframes drop { from { transform: translateY(-55px); } to { transform: translateY(45px) rotate(180deg); } }
@keyframes reveal { to { transform: scale(1.2); filter: brightness(1.12); } }
</style>
