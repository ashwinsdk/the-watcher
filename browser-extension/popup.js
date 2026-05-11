document.addEventListener('DOMContentLoaded', async () => {
  const baseInput = document.getElementById('base')
  const saveBtn = document.getElementById('save')
  const savedDiv = document.getElementById('saved')

  const stored = await chrome.storage.local.get('twWatcherBase')
  baseInput.value = stored.twWatcherBase || 'http://localhost:3000'

  saveBtn.addEventListener('click', async () => {
    const value = (baseInput.value || '').trim().replace(/\/$/, '')
    await chrome.storage.local.set({ twWatcherBase: value })
    // Mirror into localStorage of every active tab so content scripts can read it.
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tab?.id) {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: v => window.localStorage.setItem('twWatcherBase', v),
          args: [value]
        })
      } catch (_) {
        /* no scripting permission on this page */
      }
    }
    savedDiv.textContent = 'SAVED'
    setTimeout(() => (savedDiv.textContent = ''), 1500)
  })
})
