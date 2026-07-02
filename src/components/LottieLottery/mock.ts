import type { Prize } from "./types";

export const mockPrizes: Prize[] = [
  {
    id: "motion-stickers",
    name: "Motion Sticker Pack",
    description: "一组轻盈有趣的动态贴纸",
    stock: -1,
    weight: 45,
  },
  {
    id: "lottie-course",
    name: "Lottie 入门课程",
    description: "解锁从设计到 Web 动效的完整路径",
    stock: 20,
    weight: 30,
  },
  {
    id: "animation-kit",
    name: "Animation UI Kit",
    description: "可用于产品界面的精品动效资源包",
    stock: 6,
    weight: 20,
  },
  {
    id: "pro-pass",
    name: "Lottie Pro Pass",
    description: "今天的稀有动画大奖",
    stock: 1,
    weight: 5,
  },
];
