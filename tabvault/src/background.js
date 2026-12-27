/**
 * TabVault — Cross-Browser Background Script / Service Worker
 * Supports Firefox (sidebarAction) and Chromium-based browsers (sidePanel).
 */

const api = globalThis.browser ?? globalThis.chrome;

function configureChromiumSidePanel() {
  if (api?.sidePanel?.setPanelBehavior) {
    try {
      const result = api.sidePanel.setPanelBehavior({
        openPanelOnActionClick: true,
      });
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Ignore environments where sidePanel behavior cannot be configured.
        });
      }
    } catch {
      // No-op on unsupported browsers.
    }
  }
}

// Configure Chromium side panel behavior on startup and installation.
configureChromiumSidePanel();

if (api?.runtime?.onInstalled) {
  api.runtime.onInstalled.addListener(() => {
    configureChromiumSidePanel();
  });
}

if (api?.runtime?.onStartup) {
  api.runtime.onStartup.addListener(() => {
    configureChromiumSidePanel();
  });
}

// Firefox: Toggle sidebar when toolbar action icon is clicked.
if (api?.action?.onClicked && api?.sidebarAction?.toggle) {
  api.action.onClicked.addListener(() => {
    api.sidebarAction.toggle();
  });
}
