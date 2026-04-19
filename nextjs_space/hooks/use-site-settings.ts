import { useState, useEffect } from 'react';

interface SiteSettings {
  pricing_page_enabled: boolean;
}

const defaultSettings: SiteSettings = {
  pricing_page_enabled: false,
};

let cachedSettings: SiteSettings | null = null;
let fetchPromise: Promise<SiteSettings> | null = null;

export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(cachedSettings || defaultSettings);

  useEffect(() => {
    if (cachedSettings) {
      setSettings(cachedSettings);
      return;
    }
    if (!fetchPromise) {
      fetchPromise = fetch('/api/site-settings/public')
        .then((r) => r.json())
        .then((data) => {
          cachedSettings = data;
          return data;
        })
        .catch(() => defaultSettings);
    }
    fetchPromise.then((data) => setSettings(data));
  }, []);

  return settings;
}
