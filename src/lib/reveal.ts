export function revealOnScroll(root: HTMLElement) {
  const nodes = [...root.querySelectorAll<HTMLElement>('[data-reveal]')]
  if (!nodes.length) return
  let observer: IntersectionObserver | undefined
  const show = (node: HTMLElement) => {
    node.removeAttribute('data-reveal')
    observer?.unobserve(node)
  }
  const finish = () => {
    nodes.forEach(show)
    observer?.disconnect()
  }
  try {
    if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }
    observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) show(entry.target as HTMLElement)
    }))
    nodes.forEach(node => observer?.observe(node))
    window.setTimeout(finish, 1500)
  } catch {
    finish()
  }
}
