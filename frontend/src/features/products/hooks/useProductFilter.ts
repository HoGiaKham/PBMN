import { useState, useEffect, useCallback } from 'react';
import type { GetAllProductsParams } from '../services/product-service';

const STORAGE_KEY = 'PRODUCT_FILTER_STATE';

const defaultFilters: GetAllProductsParams = {
  page: 1,
  limit: 20,
  search: '',
  categoryId: undefined,
  taxName: '',
  unit: '',
  isActive: undefined,
  outOfStock: false,
  fromDate: '',
  toDate: '',
};

export const useProductFilter = () => {
  const [filters, setFilters] = useState<GetAllProductsParams>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          return { ...defaultFilters, ...JSON.parse(saved) };
        } catch (e) {
          console.error("Lỗi parse filter từ storage", e);
        }
      }
    }
    return defaultFilters;
  });

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  }, [filters]);

  const updateFilter = useCallback((newPart: Partial<GetAllProductsParams>) => {
    setFilters((prev) => ({ 
      ...prev, 
      ...newPart, 
      page: 1
    }));
  }, []);

  const setPage = useCallback((page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  }, []);

  const setLimit = useCallback((limit: number) => {
    setFilters((prev) => ({ ...prev, limit, page: 1 }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
    sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    filters,
    updateFilter,
    setPage,
    setLimit,
    resetFilters
  };
};