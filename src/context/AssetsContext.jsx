import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api, ApiError } from '../api/client';
import { useUI } from './UIContext';

const AssetsContext = createContext(null);

export function AssetsProvider({ children }) {
  const { showToast } = useUI();

  const [assets, setAssets]             = useState([]);
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [assetsLoading, setAssetsLoading] = useState(false);

  // ── Auto-load on mount ─────────────────────────────────────────────────────
  useEffect(() => {
    loadAssets();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAssets = useCallback(async () => {
    if (assetsLoaded || assetsLoading) return;
    setAssetsLoading(true);
    try {
      const data = await api.fetchAssets();
      setAssets(data);
      setAssetsLoaded(true);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to load assets';
      showToast(message, 'error');
    } finally {
      setAssetsLoading(false);
    }
  }, [assetsLoaded, assetsLoading, showToast]);

  const addAsset = useCallback(async (assetData) => {
    try {
      const asset = await api.addAsset(assetData);
      setAssets((prev) => [...prev, asset]);
      showToast('Asset added successfully');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to add asset';
      showToast(message, 'error');
    }
  }, [showToast]);

  const updateAsset = useCallback(async (assetId, updates) => {
    // Optimistic update
    setAssets((prev) => prev.map((a) => (a.id === assetId ? { ...a, ...updates } : a)));
    try {
      const updated = await api.updateAsset(assetId, updates);
      setAssets((prev) => prev.map((a) => (a.id === assetId ? updated : a)));
    } catch (err) {
      // Rollback
      const fresh = await api.fetchAssets().catch(() => null);
      if (fresh) setAssets(fresh);
      const message = err instanceof ApiError ? err.message : 'Failed to update asset';
      showToast(message, 'error');
    }
  }, [showToast]);

  const deleteAsset = useCallback(async (assetId) => {
    // Optimistic delete
    setAssets((prev) => prev.filter((a) => a.id !== assetId));
    try {
      await api.deleteAsset(assetId);
      showToast('Asset removed');
    } catch (err) {
      const fresh = await api.fetchAssets().catch(() => null);
      if (fresh) setAssets(fresh);
      const message = err instanceof ApiError ? err.message : 'Failed to delete asset';
      showToast(message, 'error');
    }
  }, [showToast]);

  return (
    <AssetsContext.Provider
      value={{
        assets, setAssets,
        assetsLoaded, assetsLoading,
        loadAssets, addAsset, updateAsset, deleteAsset,
      }}
    >
      {children}
    </AssetsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAssets = () => {
  const ctx = useContext(AssetsContext);
  if (!ctx) throw new Error('useAssets must be used within AssetsProvider');
  return ctx;
};
