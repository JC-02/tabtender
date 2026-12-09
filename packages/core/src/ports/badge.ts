import type { Attention } from '../domain/attention.ts';

/** The per-window attention badge on the toolbar icon. */
export interface Badge {
  show(windowId: number, attention: Attention): Promise<void>;
}
