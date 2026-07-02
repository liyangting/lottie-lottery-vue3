<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from "vue";
import type { LottieRenderer } from "../types";

interface DotLottieInstance {
  addEventListener(type: string, listener: (event?: unknown) => void): void;
  destroy(): void;
}

type DotLottieConstructor = new (config: Record<string, unknown>) => DotLottieInstance;

const props = withDefaults(
  defineProps<{
    src?: string;
    animationData?: Record<string, unknown>;
    autoplay?: boolean;
    loop?: boolean;
    speed?: number;
    renderer?: LottieRenderer;
  }>(),
  {
    autoplay: true,
    loop: false,
    speed: 1,
    renderer: "canvas",
  },
);

const emit = defineEmits<{
  (event: "ready"): void;
  (event: "complete"): void;
  (event: "error", error: unknown): void;
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
let player: DotLottieInstance | null = null;
let initializationId = 0;

const destroyPlayer = () => {
  player?.destroy();
  player = null;
};

const getConstructor = async (): Promise<DotLottieConstructor> => {
  if (props.renderer === "webgl") {
    const module = await import("@lottiefiles/dotlottie-web/webgl");
    return module.DotLottie as unknown as DotLottieConstructor;
  }
  if (props.renderer === "webgpu") {
    const module = await import("@lottiefiles/dotlottie-web/webgpu");
    return module.DotLottie as unknown as DotLottieConstructor;
  }
  const module = await import("@lottiefiles/dotlottie-web");
  return module.DotLottie as unknown as DotLottieConstructor;
};

const initialize = async () => {
  const currentId = ++initializationId;
  destroyPlayer();
  await nextTick();

  const canvas = canvasRef.value;
  if (!canvas || (!props.src && !props.animationData)) return;

  try {
    const DotLottie = await getConstructor();
    if (currentId !== initializationId || !canvasRef.value) return;

    const config: Record<string, unknown> = {
      canvas,
      autoplay: props.autoplay,
      loop: props.loop,
      speed: props.speed,
      renderConfig: {
        autoResize: true,
        devicePixelRatio: window.devicePixelRatio || 1,
      },
    };

    if (props.animationData) {
      config.data = JSON.stringify(props.animationData);
    } else if (props.src) {
      config.src = props.src;
    }

    const instance = new DotLottie(config);
    instance.addEventListener("load", () => emit("ready"));
    instance.addEventListener("complete", () => emit("complete"));
    instance.addEventListener("loadError", (event) => emit("error", event));
    player = instance;
  } catch (error) {
    emit("error", error);
  }
};

watch(
  () => [props.src, props.animationData, props.autoplay, props.loop, props.speed, props.renderer],
  initialize,
  { deep: true, immediate: true },
);

onBeforeUnmount(() => {
  initializationId += 1;
  destroyPlayer();
});
</script>

<template>
  <canvas ref="canvasRef" class="lottie-player" aria-hidden="true" />
</template>

<style scoped>
.lottie-player {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
