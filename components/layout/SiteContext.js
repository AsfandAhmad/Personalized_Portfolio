import { createContext, useContext } from 'react';
import { defaultSettings, resolveTheme } from '@/lib/settings';

const SiteContext = createContext({ about: {}, settings: defaultSettings, theme: resolveTheme().hex });
export const SiteProvider = SiteContext.Provider;
export const useSite = () => useContext(SiteContext);
