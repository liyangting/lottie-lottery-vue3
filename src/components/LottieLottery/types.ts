export interface Prize {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  stock?: number;
  weight?: number;
  showInLuckyWinners?: boolean;
  [key: string]: unknown;
}

export type LotteryStatus = "idle" | "shaking" | "dropping" | "revealing" | "open";

export type LottieAnimationSource = string | Record<string, unknown>;

export interface LottieLotteryAnimations {
  idle?: LottieAnimationSource;
  shaking?: LottieAnimationSource;
  dropping?: LottieAnimationSource;
  revealing?: LottieAnimationSource;
  open?: LottieAnimationSource;
  confetti?: LottieAnimationSource;
  loading?: LottieAnimationSource;
  error?: LottieAnimationSource;
}

export interface LottieLotteryProps {
  prizes?: Prize[];
  draw?: () => Prize | null | Promise<Prize | null>;
  disabled?: boolean;
  animations?: LottieLotteryAnimations;
  resetDelay?: number;
  fallbackDuration?: number;
}

export type LottieRenderer = "canvas" | "webgl" | "webgpu";
