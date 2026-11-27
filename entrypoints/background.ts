import {
  activeSites,
  blockedCount,
  incrementBlocked,
  showBadge,
} from '@/utils/settings';
import { isSiteActive, siteMatchPatterns } from '@/utils/sites';

/** Update the toolbar badge to reflect the total number of handled ads. */
async function refreshBadge(): Promise<void> {
  try {
    const [count, show] = await Promise.all([
      blockedCount.getValue(),
      showBadge.getValue(),
    ]);
    const text = show && count > 0 ? String(count) : '';
    await browser.action.setBadgeText({ text });
    await browser.action.setBadgeBackgroundColor({ color: '#ef4444' });
  } catch (error) {
    console.error('[KeepWatching] Failed to update badge', error);
  }
}

const CONTENT_SCRIPT_ID = 'keep-watching-sites';
const MAIN_SCRIPT_ID = 'keep-watching-main';
const YOUTUBE_PATTERNS = [
  '*://*.youtube.com/*',
  '*://*.youtube-nocookie.com/*',
];

async function hasPermission(patterns: string[]): Promise<boolean> {
  try {
    return await browser.permissions.contains({ origins: patterns });
  } catch {
    return false;
  }
}

/**
 * Register the content scripts for exactly the sites in the user's list.
 * Nothing is injected on sites that were not added, and removing a site
 * unregisters it again on the next page load.
 */
async function registerContentScripts(): Promise<void> {
  const sites = (await activeSites.getValue()) ?? ['youtube.com'];

  const matches: string[] = [];
  for (const site of sites) {
    const patterns = siteMatchPatterns(site);
    if (await hasPermission(patterns)) matches.push(...patterns);
  }

  try {
    await browser.scripting.unregisterContentScripts({
      ids: [CONTENT_SCRIPT_ID, MAIN_SCRIPT_ID],
    });
  } catch {
    /* nothing registered yet */
  }

  const scripts: Parameters<
    typeof browser.scripting.registerContentScripts
  >[0] = [];

  if (matches.length > 0) {
    scripts.push({
      id: CONTENT_SCRIPT_ID,
      matches,
      js: ['/content-scripts/content.js'],
      runAt: 'document_start',
    });
  }

  // The MAIN-world payload patch is YouTube specific, so only add it while
  // youtube.com is in the list.
  if (
    isSiteActive('youtube.com', sites) &&
    (await hasPermission(YOUTUBE_PATTERNS))
  ) {
    scripts.push({
      id: MAIN_SCRIPT_ID,
      matches: YOUTUBE_PATTERNS,
      js: ['/content-scripts/youtube-main.js'],
      runAt: 'document_start',
      world: 'MAIN',
    });
  }

  if (scripts.length === 0) return;

  try {
    await browser.scripting.registerContentScripts(scripts);
  } catch (error) {
    console.error('[KeepWatching] Failed to register content scripts', error);
  }
}

/** Serialize syncs so concurrent triggers cannot register the same id twice. */
let pending = Promise.resolve();
function syncContentScripts(): Promise<void> {
  pending = pending.then(registerContentScripts, registerContentScripts);
  return pending;
}

export default defineBackground(() => {
  activeSites.watch(() => {
    void syncContentScripts();
  });

  blockedCount.watch(() => {
    void refreshBadge();
  });

  showBadge.watch(() => {
    void refreshBadge();
  });

  browser.runtime.onMessage.addListener((message: unknown) => {
    const msg = message as { type?: string; count?: number };
    if (msg?.type === 'AD_BLOCKED' && typeof msg.count === 'number') {
      void incrementBlocked(msg.count);
      return;
    }
    if (msg?.type === 'RESET_BADGE') {
      void refreshBadge();
    }
  });

  browser.runtime.onInstalled.addListener(() => {
    void refreshBadge();
    void syncContentScripts();
  });

  browser.runtime.onStartup.addListener(() => {
    void refreshBadge();
    void syncContentScripts();
  });

  void refreshBadge();
  void syncContentScripts();
});
