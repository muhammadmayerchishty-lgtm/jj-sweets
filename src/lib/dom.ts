export function $<T extends Element = HTMLElement>(selector: string, root: ParentNode | null = document): T | null {
  return root?.querySelector<T>(selector) ?? null
}
export function $$<T extends Element = HTMLElement>(selector: string, root: ParentNode | null = document): T[] {
  return Array.from(root?.querySelectorAll<T>(selector) ?? [])
}
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}
export function on<K extends keyof HTMLElementEventMap>(target: EventTarget | null | undefined, event: K, listener: (event: HTMLElementEventMap[K]) => void): () => void {
  const handler = listener as EventListener
  target?.addEventListener(event, handler)
  return () => target?.removeEventListener(event, handler)
}
