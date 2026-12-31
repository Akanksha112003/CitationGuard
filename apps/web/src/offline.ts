export async function prepareOfflineApp() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return false;
  try {
    await navigator.serviceWorker.register(import.meta.env.BASE_URL + 'offline.js');
    await navigator.serviceWorker.ready;
    return true;
  } catch {
    return false;
  }
}
