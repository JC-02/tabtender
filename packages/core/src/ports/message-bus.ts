export type Unsubscribe = () => void;

/** Typed messages between the extension's parts. Message contracts are added with the steps that use them. */
export interface MessageBus<M> {
  send(message: M): Promise<void>;
  subscribe(handler: (message: M) => void): Unsubscribe;
}
