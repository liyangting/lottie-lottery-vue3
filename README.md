# lottie-lottery

**A Lottie-based Vue 3 lottery animation component.**

`lottie-lottery` 是一个独立的 Vue 3 抽奖动画组件项目。它使用 `@lottiefiles/dotlottie-web` 播放矢量动画，并通过 Lottie 的 `complete` 事件驱动抽奖状态流转。


## 技术栈

- Vue 3
- TypeScript
- Vite
- `@lottiefiles/dotlottie-web`
- Lottie JSON / dotLottie 动画

## 安装

```bash
cd lottie-lottery
npm install
```

## 启动与构建

```bash
npm run dev
npm run type-check
npm run build
npm run preview
```

## 基础使用

```vue
<script setup lang="ts">
import {
  LottieLottery,
  type LottieLotteryAnimations,
  type Prize,
} from "./components/LottieLottery";

const prizes: Prize[] = [
  { id: "grand", name: "一等奖", stock: 1, weight: 5 },
  { id: "lucky", name: "幸运奖", stock: -1, weight: 95 },
];

const animations: LottieLotteryAnimations = {
  idle: "/animations/idle.json",
  shaking: "/animations/shaking.json",
  dropping: "/animations/dropping.json",
  revealing: "/animations/revealing.json",
  open: "/animations/open.json",
  confetti: "/animations/confetti.json",
};
</script>

<template>
  <LottieLottery
    :prizes="prizes"
    :animations="animations"
    @start="handleStart"
    @result="handleResult"
    @complete="handleComplete"
    @error="handleError"
  />
</template>
```

如果不传 `animations`，组件会使用模块内置的五个轻量占位 Lottie JSON，项目可以开箱运行。

## Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `prizes` | `Prize[]` | `mockPrizes` | 本地权重抽奖使用的奖品列表 |
| `draw` | `() => Prize \| null \| Promise<Prize \| null>` | 无 | 自定义或后端抽奖函数，优先级高于本地抽奖 |
| `disabled` | `boolean` | `false` | 禁用抽奖 |
| `animations` | `LottieLotteryAnimations` | 内置占位动画 | 各状态对应的 Lottie URL 或 JSON 对象 |
| `resetDelay` | `number` | `0` | 用户确认后延迟复位的毫秒数 |
| `fallbackDuration` | `number` | `900` | 某个瞬时状态没有动画资源时的兜底时长 |

## Events

| 事件 | 参数 | 触发时机 |
| --- | --- | --- |
| `start` | 无 | 抽奖正式开始 |
| `result` | `Prize` | 已获得中奖结果，准备播放揭晓动画 |
| `complete` | `Prize` | 用户确认中奖结果 |
| `error` | `unknown` | 奖品不可用、接口失败或动画加载失败 |

组件另外发出 `status-change`，参数为当前 `LotteryStatus`，方便 Demo 或业务页面同步显示状态。

## 暴露方法

```ts
start(): Promise<void>
reset(): void
status: LotteryStatus
activePrize: Prize | null
```

可通过模板 `ref` 主动开始或复位：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LottieLottery } from "./components/LottieLottery";

const lotteryRef = ref<InstanceType<typeof LottieLottery> | null>(null);
</script>

<template>
  <LottieLottery ref="lotteryRef" />
  <button @click="lotteryRef?.start()">Start externally</button>
</template>
```

## Prize 数据结构

```ts
interface Prize {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  stock?: number;
  weight?: number;
  showInLuckyWinners?: boolean;
  [key: string]: unknown;
}
```

规则：

- `stock === 0` 不参与本地抽奖；
- `stock === -1` 或未填写 `stock` 视为可参与；
- `weight` 默认值为 `1`；
- 负数权重按 `0` 处理；
- 组件不会自动扣减库存。

## animations 配置

```ts
interface LottieLotteryAnimations {
  idle?: string | object;
  shaking?: string | object;
  dropping?: string | object;
  revealing?: string | object;
  open?: string | object;
  confetti?: string | object;
  loading?: string | object;
  error?: string | object;
}
```

字符串可以是 `.json` 或 `.lottie` URL，对象可以是直接导入的 Lottie JSON。

传入自定义 `animations` 后，缺失的 `shaking`、`dropping` 或 `revealing` 动画会使用轻量 CSS fallback，并在 `fallbackDuration` 后推进状态。`idle` 和 `open` 不自动推进。

## 本地抽奖

未传 `draw` 时使用本地权重算法：

1. 排除 `stock === 0` 的奖品；
2. 规范化每项权重；
3. 在总权重范围内生成随机数；
4. 按累计权重命中一个奖品。

本地 `Math.random()` 适合演示和非高价值活动，不应用作高价值奖品的可信随机源。

## 后端抽奖

```vue
<script setup lang="ts">
import type { Prize } from "./components/LottieLottery";

const drawFromApi = async (): Promise<Prize> => {
  const response = await fetch("/api/lottery/draw", {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok) throw new Error("抽奖接口请求失败");
  return response.json();
};
</script>

<template>
  <LottieLottery :draw="drawFromApi" />
</template>
```

`draw` 在 `dropping` 动画完成后调用。真实活动应由后端负责概率、资格、原子库存扣减、防重复提交和记录审计。

## 与原项目的区别

| 原版本 | lottie-lottery |
| --- | --- |
| GSAP 编排主要剧情动画 | Lottie Timeline 播放矢量动效 |
| Matter.js 计算碰撞和重力 | 无物理引擎 |
| 手写 Canvas 绘制物理场景 | 无手写 Canvas 物理绘制 |
| 主要依赖硬编码动画时长 | 优先使用 Lottie `complete` 事件推进 |
| 扭蛋机视觉与物理效果 | Motion / Animation 卡片式视觉 |

`@lottiefiles/dotlottie-web` 播放器自身可能使用 Canvas、WebGL 或 WebGPU 作为渲染后端，这是 Lottie 播放器内部实现，不是本项目的 Canvas 物理模拟。

## 更多技术细节

参见 [TECHNICAL.md](./TECHNICAL.md)。
