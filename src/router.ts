export function createRouter(render: (path: string) => void) {
  const refresh = () => render(location.hash.slice(1).split('?')[0] || '/')
  window.addEventListener('hashchange', refresh)
  refresh()
  return { refresh, dispose: () => window.removeEventListener('hashchange', refresh) }
}
