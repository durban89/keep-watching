/**
 * Helpers for the site list that controls where the extension runs.
 *
 * Sites are stored as bare domains (`youtube.com`). A stored domain matches
 * the domain itself and every subdomain of it (`www.youtube.com`,
 * `m.youtube.com`, ...).
 */

/** Turn user input such as `https://www.YouTube.com/watch?v=1` into `youtube.com`. */
export function normalizeSite(input: string): string | null {
  const raw = input.trim().toLowerCase();
  if (!raw) return null;

  let url: URL;
  try {
    url = new URL(raw.includes('://') ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

  const host = url.hostname.replace(/^www\./, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return null;

  return host;
}

/** Chrome match patterns covering a domain and its subdomains. */
export function siteMatchPatterns(domain: string): string[] {
  return [`*://*.${domain}/*`, `*://${domain}/*`];
}

/** Whether a page hostname belongs to one of the stored domains. */
export function isSiteActive(hostname: string, sites: readonly string[]): boolean {
  const host = hostname.toLowerCase();
  return sites.some((site) => host === site || host.endsWith(`.${site}`));
}

/** Remove duplicates and keep the list sorted. */
export function uniqueSites(sites: readonly string[]): string[] {
  return Array.from(new Set(sites)).sort();
}
