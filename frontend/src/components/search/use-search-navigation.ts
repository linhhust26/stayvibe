"use client";

import { useCallback, useMemo, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { buildSearchQueryString, parseSearchParameters, type RawSearchParameters } from "@/lib/search-parameters";
import type { HotelSearchParameters } from "@/types/hotel";

/**
 * URL là nguồn dữ liệu duy nhất cho trạng thái tìm kiếm: mọi thay đổi bộ lọc được ghi vào
 * query string, Server Component của trang sẽ đọc lại và gọi API.
 */
export function useSearchNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const parameters = useMemo(() => {
    const rawParameters: RawSearchParameters = {};
    for (const key of new Set(searchParams.keys())) {
      rawParameters[key] = searchParams.getAll(key);
    }
    return parseSearchParameters(rawParameters);
  }, [searchParams]);

  const updateParameters = useCallback(
    (changes: Partial<HotelSearchParameters>) => {
      // Mọi thay đổi bộ lọc đều quay về trang đầu tiên.
      const nextParameters: HotelSearchParameters = { ...parameters, page: undefined, ...changes };
      startTransition(() => {
        router.replace(`${pathname}?${buildSearchQueryString(nextParameters)}`, { scroll: false });
      });
    },
    [parameters, pathname, router],
  );

  return { parameters, updateParameters, isPending };
}

export function toggleArrayValue<T>(values: T[] | undefined, value: T): T[] {
  const currentValues = values ?? [];
  return currentValues.includes(value)
    ? currentValues.filter((currentValue) => currentValue !== value)
    : [...currentValues, value];
}
