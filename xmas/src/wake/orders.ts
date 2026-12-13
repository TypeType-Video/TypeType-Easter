export type Order =
  | {
      readonly type: "draw";
      readonly canvas: OffscreenCanvas;
      readonly picture: string;
      readonly names: string;
    }
  | { readonly type: "share"; readonly share: number }
  | { readonly type: "ready" };
