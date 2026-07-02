<script setup lang="ts">
import { computed, ref } from "vue";
import {
  LottieLottery,
  mockPrizes,
  type LotteryStatus,
  type Prize,
} from "./components/LottieLottery";

interface WinnerRecord {
  id: string;
  prize: Prize;
  completedAt: Date;
}

const lotteryRef = ref<InstanceType<typeof LottieLottery> | null>(null);
const latestPrize = ref<Prize | null>(null);
const records = ref<WinnerRecord[]>([]);
const message = ref("Ready for a little motion magic?");
const simulateError = ref(false);

const currentStatus = computed<LotteryStatus>(() => lotteryRef.value?.status ?? "idle");
const drawHandler = computed(() => {
  if (!simulateError.value) return undefined;
  return async (): Promise<Prize> => {
    throw new Error("Demo API error: the draw service is temporarily unavailable.");
  };
});

const handleStart = () => {
  latestPrize.value = null;
  message.value = "The animation is choosing your prize…";
};

const handleResult = (prize: Prize) => {
  latestPrize.value = prize;
  message.value = `Motion found a winner: ${prize.name}`;
};

const handleComplete = (prize: Prize) => {
  records.value.unshift({
    id: `${Date.now()}-${prize.id}`,
    prize,
    completedAt: new Date(),
  });
  message.value = "Completed. Ready to animate again.";
};

const handleError = (error: unknown) => {
  message.value = error instanceof Error ? error.message : "The lottery could not be completed.";
};
</script>

<template>
  <main class="demo-shell">
    <header class="hero">
      <div>
        <span class="hero__eyebrow"><i /> LOTTIE-DRIVEN LOTTERY</span>
        <h1>Motion makes<br /><em>winning</em> feel better.</h1>
        <p>A Lottie-based Vue 3 lottery animation component.</p>
      </div>

      <div class="hero__meta">
        <div>
          <span>Current state</span>
          <strong>{{ currentStatus }}</strong>
        </div>
        <div>
          <span>Animation core</span>
          <strong>dotLottie</strong>
        </div>
      </div>
    </header>

    <section class="demo-grid">
      <div class="demo-grid__player">
        <LottieLottery
          ref="lotteryRef"
          :prizes="mockPrizes"
          :draw="drawHandler"
          @start="handleStart"
          @result="handleResult"
          @complete="handleComplete"
          @error="handleError"
        />

        <label class="error-toggle">
          <input v-model="simulateError" type="checkbox" :disabled="currentStatus !== 'idle'" />
          <span>Simulate backend error on next draw</span>
        </label>
      </div>

      <aside class="activity-card">
        <div class="activity-card__heading">
          <div>
            <span>LIVE OUTPUT</span>
            <h2>Lottery activity</h2>
          </div>
          <span class="powered">Powered by Lottie</span>
        </div>

        <div class="current-result" :class="{ 'current-result--active': latestPrize }">
          <span>Latest result</span>
          <strong>{{ latestPrize?.name ?? "Waiting for motion" }}</strong>
          <p>{{ latestPrize?.description ?? message }}</p>
        </div>

        <div class="history">
          <div class="history__title">
            <h3>Winner history</h3>
            <span>{{ records.length }} completed</span>
          </div>

          <ul v-if="records.length">
            <li v-for="record in records" :key="record.id">
              <span class="history__icon">✦</span>
              <div>
                <strong>{{ record.prize.name }}</strong>
                <small>{{ record.completedAt.toLocaleTimeString() }}</small>
              </div>
            </li>
          </ul>
          <div v-else class="history__empty">
            <span>↗</span>
            <p>Completed draws will appear here.</p>
          </div>
        </div>
      </aside>
    </section>

    <footer>
      <span>Vue 3 · TypeScript · Vite</span>
      <span>No physics engine. Just vector motion.</span>
    </footer>
  </main>
</template>
