/** What the background may ask of a browser tab. Nothing here changes the page or its session. */
export interface TabControl {
  /** Ask the browser not to unload the tab to save memory. */
  keepLoaded(tabId: number): Promise<void>;
}
