import { useState } from 'react';
import { Toggle } from '@/components/Toggle';
import { useStorageItem } from '@/hooks/useStorageItem';
import {
  activeSites,
  blockedCount,
  enabled,
  hideBannerAds,
  hideShorts,
  muteAds,
  resetStats,
  showBadge,
  skipVideoAds,
} from '@/utils/settings';
import { normalizeSite, siteMatchPatterns, uniqueSites } from '@/utils/sites';

function App() {
  const [sites, setSites] = useStorageItem(activeSites);
  const [siteInput, setSiteInput] = useState('');
  const [siteError, setSiteError] = useState('');
  const [isEnabled, setIsEnabled] = useStorageItem(enabled);
  const [skips, setSkips] = useStorageItem(skipVideoAds);
  const [hides, setHides] = useStorageItem(hideBannerAds);
  const [shorts, setShorts] = useStorageItem(hideShorts);
  const [mutes, setMutes] = useStorageItem(muteAds);
  const [badge, setBadge] = useStorageItem(showBadge);
  const [count] = useStorageItem(blockedCount);

  async function addSite() {
    const domain = normalizeSite(siteInput);
    if (!domain) {
      setSiteError('Enter a site like youtube.com');
      return;
    }
    if ((sites ?? []).includes(domain)) {
      setSiteError('That site is already in the list');
      return;
    }

    const granted = await browser.permissions.request({
      origins: siteMatchPatterns(domain),
    });
    if (!granted) {
      setSiteError(`Access to ${domain} was not granted`);
      return;
    }

    await setSites(uniqueSites([...(sites ?? []), domain]));
    setSiteInput('');
    setSiteError('');
  }

  async function removeSite(domain: string) {
    await setSites((sites ?? []).filter((site) => site !== domain));
  }

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100 antialiased">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <header className="flex items-center gap-3">
          <img src="/icon/128.png" alt="" className="h-10 w-10" />
          <div>
            <h1 className="text-lg font-semibold">KeepWatching</h1>
            <p className="text-sm text-slate-400">
              Enjoy a cleaner, uninterrupted viewing experience on video sites.
            </p>
          </div>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-300">
            Active sites
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            The extension only runs on the sites listed here. After adding a
            site, reload its page.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={siteInput}
              onChange={(event) => setSiteInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void addSite();
              }}
              placeholder="youtube.com"
              aria-label="Site to add"
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-red-500"
            />
            <button
              type="button"
              onClick={() => void addSite()}
              className="rounded-lg bg-red-500 px-4 py-2 text-xs font-medium text-white transition hover:bg-red-400"
            >
              Add
            </button>
          </div>

          {siteError && (
            <p className="mt-2 text-xs text-red-400">{siteError}</p>
          )}

          <ul className="mt-3 flex flex-col gap-1">
            {(sites ?? []).map((site) => (
              <li
                key={site}
                className="flex items-center justify-between rounded-lg border border-slate-800 px-3 py-2 text-sm"
              >
                <span className="truncate">{site}</span>
                <button
                  type="button"
                  onClick={() => void removeSite(site)}
                  className="ml-3 shrink-0 text-xs text-slate-400 transition hover:text-red-400"
                >
                  Remove
                </button>
              </li>
            ))}
            {sites?.length === 0 && (
              <li className="rounded-lg border border-dashed border-slate-800 px-3 py-2 text-xs text-slate-500">
                No sites added — the extension is inactive everywhere.
              </li>
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">
            Ad Handling
          </h2>
          <div className="flex flex-col gap-4">
            <label className="flex items-center justify-between text-sm">
              <span>
                Enable extension
                <span className="block text-xs text-slate-500">
                  Turn every feature on or off
                </span>
              </span>
              <Toggle
                aria-label="Enable extension"
                checked={isEnabled ?? false}
                onChange={(value) => void setIsEnabled(value)}
              />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>
                Skip video ads
                <span className="block text-xs text-slate-500">
                  Click skip buttons and fast-forward unskippable ads
                </span>
              </span>
              <Toggle
                aria-label="Skip video ads"
                checked={skips ?? false}
                disabled={!isEnabled}
                onChange={(value) => void setSkips(value)}
              />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>
                Hide banner ads
                <span className="block text-xs text-slate-500">
                  Masthead, sidebar, feed and in-player overlay ads
                </span>
              </span>
              <Toggle
                aria-label="Hide banner ads"
                checked={hides ?? false}
                disabled={!isEnabled}
                onChange={(value) => void setHides(value)}
              />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>
                Mute during ads
                <span className="block text-xs text-slate-500">
                  Silence the player while an ad is playing
                </span>
              </span>
              <Toggle
                aria-label="Mute during ads"
                checked={mutes ?? false}
                disabled={!isEnabled}
                onChange={(value) => void setMutes(value)}
              />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">
            Distractions
          </h2>
          <label className="flex items-center justify-between text-sm">
            <span>
              Hide Shorts
              <span className="block text-xs text-slate-500">
                Remove Shorts shelves, cards and tabs, and open Shorts links as
                normal videos
              </span>
            </span>
            <Toggle
              aria-label="Hide Shorts"
              checked={shorts ?? false}
              disabled={!isEnabled}
              onChange={(value) => void setShorts(value)}
            />
          </label>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">
            Appearance
          </h2>
          <label className="flex items-center justify-between text-sm">
            <span>
              Show badge counter
              <span className="block text-xs text-slate-500">
                Display the handled ad count on the toolbar icon
              </span>
            </span>
            <Toggle
              aria-label="Show badge counter"
              checked={badge ?? false}
              onChange={(value) => void setBadge(value)}
            />
          </label>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">
            Statistics
          </h2>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">
              Total handled:{' '}
              <span className="font-semibold text-slate-100">{count ?? 0}</span>
            </p>
            <button
              type="button"
              onClick={() => void resetStats()}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium transition hover:bg-slate-800"
            >
              Reset stats
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 text-xs text-slate-400">
          <h2 className="mb-3 text-sm font-semibold text-slate-300">
            Supported pages
          </h2>
          <p>
            Applies to supported video sites: watch pages, Shorts, the home
            feed, search results and channel pages.
          </p>
        </section>
      </div>
    </div>
  );
}

export default App;
