<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { mockPrizes } from "./mock";
import type { LottieLotteryProps, LotteryStatus, Prize } from "./types";
import LottiePlayer from "./components/LottiePlayer.vue";
import LotteryStage from "./components/LotteryStage.vue";
import OverlayMask from "./components/OverlayMask.vue";
import PrizeReveal from "./components/PrizeReveal.vue";

const props = withDefaults(defineProps<LottieLotteryProps>(), {
  prizes: () => mockPrizes,
  disabled: false,
  resetDelay: 0,
  fallbackDuration: 900,
});

const emit = defineEmits<{
  (event: "start"): void;
  (event: "result", prize: Prize): void;
  (event: "complete", prize: Prize): void;
  (event: "error", error: unknown): void;
  (event: "status-change", status: LotteryStatus): void;
}>();

const status = ref<LotteryStatus>("idle");
const activePrize = ref<Prize | null>(null);
const isRunning = ref(false);
const isConfirming = ref(false);
const isAdvancing = ref(false);
let flowId = 0;

const eligiblePrizes = computed(() => props.prizes.filter((prize) => (prize.stock ?? -1) !== 0));
const hasDrawSource = computed(() => Boolean(props.draw) || eligiblePrizes.value.length > 0);
const canStart = computed(() => !props.disabled && !isRunning.value && hasDrawSource.value);

watch(status, (value) => emit("status-change", value), { immediate: true });

const drawLocally = (): Prize | null => {
  const prizes = eligiblePrizes.value;
  const weights = prizes.map((prize) => Math.max(0, prize.weight ?? 1));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  if (totalWeight <= 0) return null;

  let hit = Math.random() * totalWeight;
  for (let index = 0; index < prizes.length; index += 1) {
    hit -= weights[index];
    if (hit <= 0) return prizes[index];
  }
  return prizes[prizes.length - 1] ?? null;
};

const reset = () => {
  flowId += 1;
  status.value = "idle";
  activePrize.value = null;
  isRunning.value = false;
  isConfirming.value = false;
  isAdvancing.value = false;
};

const fail = (error: unknown) => {
  emit("error", error);
  reset();
};

const start = async (): Promise<void> => {
  if (props.disabled || isRunning.value) return;
  if (!props.draw && eligiblePrizes.value.length === 0) {
    fail(new Error("没有可参与抽奖的奖品"));
    return;
  }

  const currentFlow = ++flowId;
  activePrize.value = null;
  isRunning.value = true;
  status.value = "shaking";
  emit("start");

  await Promise.resolve();
  if (currentFlow !== flowId) return;
};

const resolvePrize = async (currentFlow: number) => {
  try {
    const prize = props.draw ? await props.draw() : drawLocally();
    if (currentFlow !== flowId) return;
    if (!prize) throw new Error("抽奖没有返回有效奖品");

    activePrize.value = prize;
    emit("result", prize);
    status.value = "revealing";
  } catch (error) {
    if (currentFlow === flowId) fail(error);
  }
};

const handleStageComplete = async (completedStatus: LotteryStatus) => {
  if (completedStatus !== status.value || isAdvancing.value) return;
  isAdvancing.value = true;
  const currentFlow = flowId;

  if (completedStatus === "shaking") {
    status.value = "dropping";
  } else if (completedStatus === "dropping") {
    await resolvePrize(currentFlow);
  } else if (completedStatus === "revealing") {
    status.value = "open";
  }

  if (currentFlow === flowId) isAdvancing.value = false;
};

const confirm = async () => {
  if (!activePrize.value || isConfirming.value) return;
  isConfirming.value = true;
  const prize = activePrize.value;
  emit("complete", prize);

  if (props.resetDelay > 0) {
    await new Promise((resolve) => window.setTimeout(resolve, props.resetDelay));
  }
  reset();
};

defineExpose({ start, reset, status, activePrize });
</script>

<template>
  <section class="lottie-lottery" aria-label="Lottie lottery">
    <div class="lottie-lottery__header">
      <span class="lottie-lottery__label">MOTION DRAW</span>
      <span class="lottie-lottery__status"><i />{{ status }}</span>
    </div>

    <LotteryStage
      :status="status"
      :animations="animations"
      :fallback-duration="fallbackDuration"
      @complete="handleStageComplete"
      @animation-error="fail"
    />

    <button
      v-if="status === 'idle'"
      type="button"
      class="lottie-lottery__button"
      :disabled="!canStart"
      @click="start"
    >
      <span>Play lottery</span>
      <span aria-hidden="true">→</span>
    </button>

    <p v-if="!hasDrawSource" class="lottie-lottery__empty">暂无可抽取奖品</p>

    <OverlayMask :active="status === 'revealing' || status === 'open'" />

    <LottiePlayer
      v-if="status === 'open' && animations?.confetti"
      class="lottie-lottery__confetti"
      :src="typeof animations.confetti === 'string' ? animations.confetti : undefined"
      :animation-data="typeof animations.confetti === 'object' ? animations.confetti : undefined"
      :loop="true"
    />

    <PrizeReveal
      v-if="status === 'open' && activePrize"
      :prize="activePrize"
      :confirming="isConfirming"
      @confirm="confirm"
    />
  </section>
</template>

<style scoped>
.lottie-lottery {
  position: relative;
  width: min(100%, 520px);
  overflow: hidden;
  border: 1px solid #e3eeeb;
  border-radius: 28px;
  padding: 22px;
  background: #fff;
  box-shadow: 0 26px 80px rgba(18, 67, 59, 0.1);
}

.lottie-lottery__header {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.lottie-lottery__label {
  color: #70827f;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.16em;
}

.lottie-lottery__status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid #d9efea;
  border-radius: 999px;
  padding: 6px 10px;
  color: #167d6b;
  background: #f3fffc;
  font-size: 12px;
  font-weight: 700;
}

.lottie-lottery__status i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #00c9a7;
  box-shadow: 0 0 0 4px rgba(0, 201, 167, 0.12);
}

.lottie-lottery__button {
  position: relative;
  z-index: 2;
  display: flex;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  border: 0;
  border-radius: 15px;
  padding: 15px 18px;
  color: #fff;
  background: #00b99a;
  box-shadow: 0 12px 28px rgba(0, 185, 154, 0.2);
  font-weight: 800;
  cursor: pointer;
  transition: transform 180ms ease, box-shadow 180ms ease;
}

.lottie-lottery__button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 16px 34px rgba(0, 185, 154, 0.27);
}

.lottie-lottery__button:disabled {
  cursor: not-allowed;
  opacity: 0.46;
}

.lottie-lottery__empty {
  margin: 12px 0 0;
  color: #9a6b6b;
  text-align: center;
  font-size: 13px;
}

.lottie-lottery__confetti {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
}
</style>
