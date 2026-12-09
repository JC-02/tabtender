import type { Status } from '../domain/status.ts';

export interface TabPresentation {
  readonly title: string;
  readonly status: Status;
  /** Lit until the user views the tab. */
  readonly lit: boolean;
}

/** Shows a session's title and status icon in its own tab. */
export interface TabPresenter {
  show(presentation: TabPresentation): void;
  /** Gives the tab back its original title and icon, e.g. when signals stop matching. */
  restore(): void;
}
