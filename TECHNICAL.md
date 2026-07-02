# lottie-lottery 技术文档

## 1. 项目定位

`lottie-lottery` 是在当前仓库中**全新创建的独立子项目**，定位为：

> A Lottie-based Vue 3 lottery animation component.

它以 LottieFiles 官方 `@lottiefiles/dotlottie-web` 播放器为动画核心。原 Vue 3 扭蛋组件及其 GSAP、Matter.js、Canvas 物理实现没有被删除或重构，本项目只复用业务设计。

## 2. 技术架构

```text
App Demo
   │
   ▼
LottieLottery ─── 本地权重抽奖 / 后端 draw
   │
   ├── LotteryStage ─── 根据状态选择动画
   │       │
   │       └── LottiePlayer ─── @lottiefiles/dotlottie-web
   │
   ├── OverlayMask
   └── PrizeReveal
```

核心依赖：

- Vue 3：响应式状态、组件和生命周期；
- TypeScript：公共 API 与数据类型；
- Vite：开发和生产构建；
- `@lottiefiles/dotlottie-web`：Lottie JSON / dotLottie 播放、事件和实例管理。

## 3. 目录结构

```text
lottie-lottery/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── index.html
├── README.md
├── TECHNICAL.md
└── src/
    ├── App.vue
    ├── main.ts
    ├── styles.css
    └── components/LottieLottery/
        ├── LottieLottery.vue
        ├── index.ts
        ├── mock.ts
        ├── types.ts
        ├── animations/
        │   ├── idle.json
        │   ├── shaking.json
        │   ├── dropping.json
        │   ├── revealing.json
        │   └── open.json
        └── components/
            ├── LottiePlayer.vue
            ├── LotteryStage.vue
            ├── PrizeReveal.vue
            └── OverlayMask.vue
```

## 4. 组件分层

### LottieLottery

业务编排层，负责：

- 抽奖状态机；
- 抽奖可用性判断；
- 本地权重抽奖或调用 `draw`；
- 发出 `start / result / complete / error`；
- 用户确认和复位；
- 暴露 `start / reset / status / activePrize`。

### LotteryStage

动画状态适配层，负责：

- 根据状态选择 Lottie 动画；
- 瞬时状态使用非循环播放；
- 将 Lottie `complete` 转换为状态推进通知；
- 缺少资源时启动 CSS fallback 和 `fallbackDuration`。

### LottiePlayer

播放器封装层，负责实例创建、资源加载、播放配置、事件转发和销毁。

### PrizeReveal

展示奖品名称、描述、图片和确认按钮。

### OverlayMask

在 `revealing` 和 `open` 状态显示遮罩，突出中奖结果。

## 5. 状态机

```text
idle
  │ start
  ▼
shaking
  │ Lottie complete
  ▼
dropping
  │ Lottie complete → draw / local draw
  ▼
revealing
  │ Lottie complete
  ▼
open
  │ user confirm
  ▼
idle
```

- `idle`：循环播放待机动画；
- `shaking`：非循环播放启动动画；
- `dropping`：非循环播放掉落动画；
- `revealing`：非循环播放揭晓动画；
- `open`：循环播放成功动画并等待用户确认。

## 6. LottiePlayer 实现

播放器支持：

- `src`：`.json` / `.lottie` URL；
- `animationData`：已导入的 Lottie JSON 对象；
- `autoplay`；
- `loop`；
- `speed`；
- `renderer`：`canvas / webgl / webgpu`；
- `ready / complete / error` 事件。

播放器根据 `renderer` 动态加载对应入口：

```ts
@lottiefiles/dotlottie-web
@lottiefiles/dotlottie-web/webgl
@lottiefiles/dotlottie-web/webgpu
```

动画数据对象会通过 `JSON.stringify` 传给 dotLottie 的 `data` 配置。组件卸载或配置变化时调用 `destroy()`，同时用初始化序号避免异步导入造成旧实例覆盖新实例。

## 7. Lottie 驱动状态流转

`shaking`、`dropping` 和 `revealing` 均设置为 `loop: false`。播放器触发 `complete` 后：

1. `LottiePlayer` 发出 `complete`；
2. `LotteryStage` 带当前状态向上通知；
3. `LottieLottery` 校验该事件是否仍属于当前状态；
4. 推进到下一状态。

这避免了用固定 `setTimeout` 猜测动画长度。只有自定义 `animations` 没有提供当前资源时，`LotteryStage` 才使用 `fallbackDuration` 兜底。

`flowId` 用于隔离异步结果。外部调用 `reset()` 后，即使旧 `draw` 请求稍后返回，也不会污染新流程。

## 8. 本地权重抽奖算法

1. 过滤 `stock === 0`；
2. `stock === -1` 或缺省值视为可参与；
3. `weight` 缺省为 `1`；
4. 负权重归零；
5. 计算总权重；
6. 生成 `[0, totalWeight)` 随机值；
7. 按顺序减去每项权重，首次小于等于零即命中。

若总权重不大于零或没有有效奖品，触发 `error` 并回到 `idle`。

## 9. 后端 draw 接入

`draw` 支持同步或异步返回：

```ts
type DrawHandler = () => Prize | null | Promise<Prize | null>;
```

传入 `draw` 后不执行本地随机。调用时机位于 `dropping` 动画完成后，成功结果触发 `result` 并进入 `revealing`。

建议后端负责：

- 用户资格和次数限制；
- 概率策略；
- 原子库存扣减；
- 幂等键；
- 中奖记录和审计。

## 10. 错误处理

以下情况会触发 `error`：

- 没有可参与的本地奖品；
- 总权重为零；
- `draw` 抛出异常；
- `draw` 返回 `null`；
- Lottie 播放器初始化或资源加载失败。

错误发生后组件调用 `reset()`，恢复到 `idle`，允许用户或业务方重试。Demo 提供了 “Simulate backend error” 开关用于验证错误路径。

## 11. 扩展方向

- 增加 Lottie marker 和 segment 支持；
- 使用 `.lottie` 打包多状态动画和资源；
- 用 dotLottie state machine 替代部分 Vue 状态映射；
- 增加主题、动态颜色和文本 slot；
- 增加请求中 `loading` 动画；
- 增加超时、取消和重试策略；
- 发布为 npm 库并生成类型声明；
- 增加 Vitest 单元测试和浏览器端 E2E 测试。

## 12. 与原项目的隔离

这是新建的 Lottie 核心版本：

- 位于独立的 `lottie-lottery/` 目录；
- 有独立的 `package.json`、依赖、脚本和文档；
- 不导入原项目源码；
- 不包含 Matter.js；
- 不包含 GSAP；
- 不包含手写 Canvas 物理模拟；
- 原项目文件和原动画版本不受影响。

dotLottie 播放器内部使用 Canvas/WebGL/WebGPU 渲染矢量动画属于播放器实现细节，与原项目基于 Canvas + Matter.js 的物理场景代码不同。
