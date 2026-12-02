'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { translate, translations, type Locale } from '@/lib/i18n/dictionaries';

const Context = createContext<{ locale: Locale; setLocale: (locale: Locale) => void }>({ locale: 'en', setLocale: () => {} });
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>('en');
  useEffect(() => {
    try { const saved = localStorage.getItem('eduselect-language'); if (saved === 'hi' || saved === 'kn') setLocale(saved); } catch { /* Storage is optional. */ }
    const sync = (event: StorageEvent) => { if (event.key === 'eduselect-language') setLocale(event.newValue === 'hi' || event.newValue === 'kn' ? event.newValue : 'en'); };
    window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const choose = (next: Locale) => { setLocale(next); try { localStorage.setItem('eduselect-language', next); } catch { /* Session choice still works. */ } };
  return <Context.Provider value={{ locale, setLocale: choose }}>{children}</Context.Provider>;
}
export function useLanguage() {
  const context = useContext(Context);
  return { ...context, t: (text: string) => translate(text, context.locale) };
}
export function T({ children }: { children: string }) {
  const { locale, t } = useLanguage();
  return <span lang={locale === 'en' || translations[children] ? locale : 'en'}>{t(children)}</span>;
}
export function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage();
  return <label className="flex min-w-0 items-center gap-2 text-xs"><span className="sr-only">Language / भाषा / ಭಾಷೆ</span><select aria-label="Language / भाषा / ಭಾಷೆ" value={locale} onChange={e => setLocale(e.target.value as Locale)} className="min-h-12 max-w-[7rem] rounded-lg border border-slate-400 bg-white px-2 text-base text-slate-900"><option value="en">English</option><option value="hi">हिन्दी</option><option value="kn">ಕನ್ನಡ</option></select></label>;
}
