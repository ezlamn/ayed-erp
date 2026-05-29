import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api, ApiError } from '../api/client';
import { useUI } from './UIContext';

const FilesContext = createContext(null);

export function FilesProvider({ children }) {
  const { showToast } = useUI();

  const [files, setFiles]           = useState([]);
  const [filesLoaded, setFilesLoaded] = useState(false);

  // ── Auto-load on mount ─────────────────────────────────────────────────────
  useEffect(() => {
    loadFiles();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadFiles = useCallback(async () => {
    if (filesLoaded) return;
    try {
      const data = await api.fetchFiles();
      setFiles(data);
      setFilesLoaded(true);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to load files';
      showToast(message, 'error');
    }
  }, [filesLoaded, showToast]);

  return (
    <FilesContext.Provider
      value={{
        files, setFiles,
        filesLoaded,
        loadFiles,
      }}
    >
      {children}
    </FilesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useFiles = () => {
  const ctx = useContext(FilesContext);
  if (!ctx) throw new Error('useFiles must be used within FilesProvider');
  return ctx;
};
