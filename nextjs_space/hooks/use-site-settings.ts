import { useState, useEffect } from 'react';

interface SiteSettings {
  [key: string]: boolean;
  pricing_page_enabled: boolean;
  feature_snap: boolean;
  feature_full_movie: boolean;
  feature_animated: boolean;
  feature_showcase: boolean;
  feature_what_if: boolean;
  feature_challenges: boolean;
  feature_book_club: boolean;
  feature_collab: boolean;
  feature_friends: boolean;
  feature_blog: boolean;
  feature_faq: boolean;
  feature_compare: boolean;
}

const defaultSettings: SiteSettings = {
  pricing_page_enabled: false,
  feature_snap: true,
  feature_full_movie: true,
  feature_animated: true,
  feature_showcase: true,
  feature_what_if: true,
  feature_challenges: true,
  feature_book_club: true,
  feature_collab: true,
  feature_friends: true,
  feature_blog: true,
  feature_faq: true,
  feature_compare: true,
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
