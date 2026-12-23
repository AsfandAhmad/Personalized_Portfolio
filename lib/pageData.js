import {
  fetchAbout, fetchSkills, fetchProjects, fetchExperience, fetchCertifications, fetchSettings,
} from '@/lib/supabaseClient';
import {
  fallbackAbout, fallbackSkills, fallbackProjects, fallbackExperience, fallbackCertifications,
} from '@/lib/fallbackData';
import { mergeSettings } from '@/lib/settings';

const lists = {
  skills: [fetchSkills, fallbackSkills],
  projects: [fetchProjects, fallbackProjects],
  experience: [fetchExperience, fallbackExperience],
  certifications: [fetchCertifications, fallbackCertifications],
};

// Results are kept for 15 seconds per server, and requests that arrive together
// share one query, so a page flood cannot turn into a database flood.
const TTL = 15 * 1000;
// On globalThis because each route has its own copy of this module.
const memory = (globalThis.siteMemory ||= new Map());
export const forgetSiteData = () => memory.clear();

function remember(key, load) {
  const hit = memory.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = load().catch((e) => { memory.delete(key); throw e; });
  memory.set(key, { value, until: Date.now() + TTL });
  return value;
}

/** Props every page needs (about + settings) and the lists it asks for. */
export async function getSiteData(...names) {
  const [about, settings, ...rows] = await Promise.all([
    remember('about', fetchAbout),
    remember('settings', fetchSettings),
    ...names.map((n) => remember(n, lists[n][0])),
  ]);
  const data = { about: about || fallbackAbout, settings: mergeSettings(settings) };
  names.forEach((n, i) => { data[n] = rows[i]?.length ? rows[i] : lists[n][1]; });
  return data;
}

/**
 * Lets Vercel's edge network answer repeat visits for 30 seconds, so a traffic
 * flood does not reach the server or database. Admin edits appear within a minute or so.
 */
export function cachePage(res) {
  res.setHeader('Vercel-CDN-Cache-Control', 'max-age=30, stale-while-revalidate=60');
  // Browsers must check every time, or they would show a page from before an edit.
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
}

export const pageProps = (...names) => async ({ res }) => {
  const props = await getSiteData(...names);
  cachePage(res);
  return { props };
};
