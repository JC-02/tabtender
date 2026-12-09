/** The per-window attention count on the toolbar icon. */
export interface Badge {
  setCount(windowId: number, count: number): Promise<void>;
}
