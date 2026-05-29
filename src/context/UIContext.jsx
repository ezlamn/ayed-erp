import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import translations from '../data/translations';

const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(
    () => window.innerWidth > 768
  );
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(true);
  const [isRightSidebarExpanded, setIsRightSidebarExpanded] = useState(
    () => window.innerWidth > 1200
  );

  const [theme, setTheme] = useState(
    () => localStorage.getItem('erp_theme') || 'light'
  );
  const [color, setColor] = useState(
    () => localStorage.getItem('erp_color') || 'blue'
  );
  const [lang, setLang] = useState(
    () => localStorage.getItem('erp_lang') || 'en'
  );

  // ── Toasts ─────────────────────────────────────────────────────────────────
  const [toasts, setToasts] = useState([]);

  // ── Apply theme / color / lang to <html> ──────────────────────────────────
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-color', color);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.lang = lang;
    localStorage.setItem('erp_theme', theme);
    localStorage.setItem('erp_color', color);
    localStorage.setItem('erp_lang', lang);
  }, [theme, color, lang]);

  // ── Translation helper ─────────────────────────────────────────────────────
  const t = useCallback(
    (key) => translations[lang]?.[key] ?? translations.en[key] ?? key,
    [lang]
  );

  // ── Toast helpers ──────────────────────────────────────────────────────────
  const showToast = useCallback((message, type = 'success', details = null) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type, details }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  return (
    <UIContext.Provider
      value={{
        isSidebarOpen, setIsSidebarOpen,
        isRightSidebarOpen, setIsRightSidebarOpen,
        isRightSidebarExpanded, setIsRightSidebarExpanded,
        theme, setTheme,
        color, setColor,
        lang, setLang,
        t,
        toasts, showToast, dismissToast,
      }}
    >
      {children}
    </UIContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useUI = () => {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider');
  return ctx;
};
