export const defaultSettings = { bank: '', title: '', account: '', raast: '', qr: '', fee: 250, freeOver: 5000 }
export const settingsKey = 'jj-store-settings'
export function settings() {
 try {
  const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}')
  return { ...defaultSettings, ...saved } as typeof defaultSettings
 } catch { return { ...defaultSettings } }
}
