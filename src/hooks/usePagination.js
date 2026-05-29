import { useState, useMemo } from 'react';

export function usePagination(items, pageSize = 10) {
  const [pageState, setPageState] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  
  // Derive page during render to avoid cascading renders in useEffect
  const page = Math.min(Math.max(1, pageState), totalPages);

  const pagedItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize]
  );

  return { page, setPage: setPageState, totalPages, pagedItems, totalItems: items.length, pageSize };
}
