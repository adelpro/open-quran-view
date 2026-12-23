import { useCallback, useEffect, useRef, useState } from "react";
import {
  getCachedPageFromJson,
  getPageFromJson,
} from "../../../core/data-loader.rn";
import type { MushafLayout, Page } from "../../../core/types";

export type PageDataState = {
  data: Page | null;
  loading: boolean;
  error: Error | null;
};

type KeyedPageDataState = PageDataState & {
  key: string;
};

/**
 * Loads a single page (1-indexed) from the bundled pack archive for the given
 * mushaf layout. Returns cached/prefetched pages synchronously so page flips
 * never flash a loading spinner. Cancellable: if the layout or page changes
 * before the in-flight load resolves, the result is discarded.
 *
 * Web equivalent: the loadPage(layout, pageNumber) call in
 * src/core/data-loader.ts, used inside OpenQuranView's handleLoadPage.
 */
export function usePageData(
  layout: MushafLayout,
  page: number,
): PageDataState {
  const cacheKey = `${layout}:${page}`;
  const syncCached = getCachedPageFromJson(layout, page);
  const [state, setState] = useState<KeyedPageDataState>(() => ({
    key: cacheKey,
    data: syncCached,
    loading: !syncCached,
    error: null,
  }));
  const cancelRef = useRef(0);

  const load = useCallback(() => {
    const token = ++cancelRef.current;
    const cached = getCachedPageFromJson(layout, page);
    if (cached) {
      setState((prev) =>
        prev.key === cacheKey &&
        prev.data === cached &&
        !prev.loading &&
        !prev.error
          ? prev
          : { key: cacheKey, data: cached, loading: false, error: null },
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      key: cacheKey,
      loading: true,
      error: null,
    }));
    getPageFromJson(layout, page)
      .then((data) => {
        if (token === cancelRef.current) {
          setState({ key: cacheKey, data, loading: false, error: null });
        }
      })
      .catch((err: unknown) => {
        if (token === cancelRef.current) {
          setState({
            key: cacheKey,
            data: null,
            loading: false,
            error: err instanceof Error ? err : new Error(String(err)),
          });
        }
      });
  }, [cacheKey, layout, page]);

  useEffect(() => {
    load();
  }, [load]);

  if (syncCached) {
    return { data: syncCached, loading: false, error: null };
  }
  return state.key === cacheKey
    ? { data: state.data, loading: state.loading, error: state.error }
    : { data: null, loading: true, error: null };
}