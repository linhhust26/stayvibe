"use client";

import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { countActiveFilters } from "@/lib/search-parameters";
import type { Amenity, PropertyTypeSummary } from "@/types/hotel";
import { SearchFilterPanel } from "./search-filter-panel";
import { useSearchNavigation } from "./use-search-navigation";

interface MobileFilterSheetProps {
  amenities: Amenity[];
  propertyTypes: PropertyTypeSummary[];
}

export function MobileFilterSheet({ amenities, propertyTypes }: MobileFilterSheetProps) {
  const { parameters } = useSearchNavigation();
  const activeFilterCount = countActiveFilters(parameters);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="rounded-full lg:hidden">
          <SlidersHorizontal className="size-4" />
          Bộ lọc
          {activeFilterCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-brand-600 text-xs text-white">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-full overflow-y-auto sm:max-w-sm">
        <SheetHeader>
          <SheetTitle className="sr-only">Bộ lọc tìm kiếm</SheetTitle>
        </SheetHeader>
        <div className="px-5 pb-8">
          <SearchFilterPanel amenities={amenities} propertyTypes={propertyTypes} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
