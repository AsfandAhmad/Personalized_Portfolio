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

/** Props every page needs (about + settings) and the lists it asks for. */
export async function getSiteData(...names) {
  const [about, settings, ...rows] = await Promise.all([
    fetchAbout(),
    fetchSettings(),
    ...names.map((n) => lists[n][0]()),
  ]);
  const data = { about: about || fallbackAbout, settings: mergeSettings(settings) };
  names.forEach((n, i) => { data[n] = rows[i]?.length ? rows[i] : lists[n][1]; });
  return data;
}

export const pageProps = (...names) => async () => ({ props: await getSiteData(...names) });
