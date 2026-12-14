"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Loader2, RotateCcw, Star } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { AmenityIcon } from "@/components/hotel/amenity-icon";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import {
  countActiveFilters,
  PRICE_SLIDER_MAXIMUM,
  PRICE_SLIDER_MINIMUM,
  PRICE_SLIDER_STEP,
} from "@/lib/search-parameters";
import type { Amenity, PropertyTypeSummary } from "@/types/hotel";
import { toggleArrayValue, useSearchNavigation } from "./use-search-navigation";

const RATING_OPTIONS = [
  { label: "Tất cả", value: undefined },
  { label: "Xuất sắc 9+", value: 9 },
  { label: "Rất tốt 8+", value: 8 },
  { label: "Tốt 7+", value: 7 },
];

const STAR_RATING_OPTIONS = [5, 4, 3, 2, 1];

const INITIALLY_VISIBLE_AMENITY_COUNT = 8;

interface SearchFilterPanelProps {
  amenities: Amenity[];
  propertyTypes: PropertyTypeSummary[];
}

export function SearchFilterPanel({ amenities, propertyTypes }: SearchFilterPanelProps) {
  const { parameters, updateParameters, isPending } = useSearchNavigation();
  const [isShowingAllAmenities, setIsShowingAllAmenities] = useState(false);

  // Giá trị slider được giữ cục bộ khi kéo và chỉ ghi lên URL khi thả chuột (onValueCommit).
  const [priceRange, setPriceRange] = useState<number[]>([
    parameters.minimumPrice ?? PRICE_SLIDER_MINIMUM,
    parameters.maximumPrice ?? PRICE_SLIDER_MAXIMUM,
  ]);

  useEffect(() => {
    setPriceRange([
      parameters.minimumPrice ?? PRICE_SLIDER_MINIMUM,
      parameters.maximumPrice ?? PRICE_SLIDER_MAXIMUM,
    ]);
  }, [parameters.minimumPrice, parameters.maximumPrice]);

  const activeFilterCount = countActiveFilters(parameters);
  const visibleAmenities = isShowingAllAmenities ? amenities : amenities.slice(0, INITIALLY_VISIBLE_AMENITY_COUNT);

  function commitPriceRange([minimumPrice, maximumPrice]: number[]) {
    updateParameters({
      minimumPrice: minimumPrice > PRICE_SLIDER_MINIMUM ? minimumPrice : undefined,
      maximumPrice: maximumPrice < PRICE_SLIDER_MAXIMUM ? maximumPrice : undefined,
    });
  }

  function resetFilters() {
    updateParameters({
      minimumPrice: undefined,
      maximumPrice: undefined,
      minimumRating: undefined,
      starRatings: undefined,
      propertyTypes: undefined,
      amenityCodes: undefined,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
          Bộ lọc
          {isPending && <Loader2 className="size-4 animate-spin text-brand-600" aria-label="Đang cập nhật" />}
        </h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800"
          >
            <RotateCcw className="size-3.5" /> Xóa tất cả ({activeFilterCount})
          </button>
        )}
      </div>

      <FilterGroup title="Giá mỗi đêm">
        <Slider
          min={PRICE_SLIDER_MINIMUM}
          max={PRICE_SLIDER_MAXIMUM}
          step={PRICE_SLIDER_STEP}
          value={priceRange}
          onValueChange={setPriceRange}
          onValueCommit={commitPriceRange}
          minStepsBetweenThumbs={1}
          aria-label="Khoảng giá"
          className="mt-2"
        />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <PriceDisplay label="Tối thiểu" amount={priceRange[0]} />
          <PriceDisplay label="Tối đa" amount={priceRange[1]} isUnlimited={priceRange[1] >= PRICE_SLIDER_MAXIMUM} />
        </div>
      </FilterGroup>

      <Separator />

      <FilterGroup title="Điểm đánh giá">
        <div className="grid grid-cols-2 gap-2">
          {RATING_OPTIONS.map((ratingOption) => {
            const isSelected = parameters.minimumRating === ratingOption.value;
            return (
              <button
                key={ratingOption.label}
                type="button"
                onClick={() => updateParameters({ minimumRating: ratingOption.value })}
                aria-pressed={isSelected}
                className={cn(
                  "rounded-xl border px-3 py-2 text-sm font-medium transition-all",
                  isSelected
                    ? "border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600"
                    : "border-zinc-200 text-zinc-700 hover:border-zinc-400",
                )}
              >
                {ratingOption.label}
              </button>
            );
          })}
        </div>
      </FilterGroup>

      <Separator />

      <FilterGroup title="Hạng sao">
        <div className="space-y-1">
          {STAR_RATING_OPTIONS.map((starRating) => (
            <FilterCheckbox
              key={starRating}
              identifier={`star-rating-${starRating}`}
              checked={parameters.starRatings?.includes(starRating) ?? false}
              onCheckedChange={() =>
                updateParameters({ starRatings: toggleArrayValue(parameters.starRatings, starRating) })
              }
            >
              <span className="inline-flex items-center gap-0.5">
                {Array.from({ length: starRating }, (_, starIndex) => (
                  <Star key={starIndex} className="size-3.5 fill-amber-400 text-amber-400" />
                ))}
              </span>
            </FilterCheckbox>
          ))}
        </div>
      </FilterGroup>

      <Separator />

      <FilterGroup title="Loại hình chỗ nghỉ">
        <div className="space-y-1">
          {propertyTypes.map((propertyType) => (
            <FilterCheckbox
              key={propertyType.code}
              identifier={`property-type-${propertyType.code}`}
              checked={parameters.propertyTypes?.includes(propertyType.code) ?? false}
              onCheckedChange={() =>
                updateParameters({ propertyTypes: toggleArrayValue(parameters.propertyTypes, propertyType.code) })
              }
              trailing={propertyType.hotelCount}
            >
              {propertyType.displayName}
            </FilterCheckbox>
          ))}
        </div>
      </FilterGroup>

      <Separator />

      <FilterGroup title="Tiện ích">
        <div className="space-y-1">
          {visibleAmenities.map((amenity) => (
            <FilterCheckbox
              key={amenity.code}
              identifier={`amenity-${amenity.code}`}
              checked={parameters.amenityCodes?.includes(amenity.code) ?? false}
              onCheckedChange={() =>
                updateParameters({ amenityCodes: toggleArrayValue(parameters.amenityCodes, amenity.code) })
              }
            >
              <span className="inline-flex items-center gap-2">
                <AmenityIcon iconName={amenity.iconName} className="size-4 text-zinc-500" />
                {amenity.name}
              </span>
            </FilterCheckbox>
          ))}
        </div>
        {amenities.length > INITIALLY_VISIBLE_AMENITY_COUNT && (
          <button
            type="button"
            onClick={() => setIsShowingAllAmenities((previousValue) => !previousValue)}
            className="mt-2 text-sm font-semibold text-brand-700 underline-offset-4 hover:underline"
          >
            {isShowingAllAmenities ? "Thu gọn" : `Xem thêm ${amenities.length - INITIALLY_VISIBLE_AMENITY_COUNT} tiện ích`}
          </button>
        )}
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold text-zinc-900">{title}</legend>
      {children}
    </fieldset>
  );
}

interface FilterCheckboxProps {
  identifier: string;
  checked: boolean;
  onCheckedChange: () => void;
  trailing?: ReactNode;
  children: ReactNode;
}

function FilterCheckbox({ identifier, checked, onCheckedChange, trailing, children }: FilterCheckboxProps) {
  return (
    <div className="flex items-center gap-3 rounded-lg px-1 py-1.5 transition-colors hover:bg-zinc-50">
      <Checkbox
        id={identifier}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="data-[state=checked]:border-brand-600 data-[state=checked]:bg-brand-600"
      />
      <Label htmlFor={identifier} className="flex-1 cursor-pointer text-sm font-normal text-zinc-700">
        {children}
      </Label>
      {trailing !== undefined && <span className="text-xs text-zinc-400">{trailing}</span>}
    </div>
  );
}

function PriceDisplay({ label, amount, isUnlimited = false }: { label: string; amount: number; isUnlimited?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-200 px-3 py-2">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="text-sm font-semibold whitespace-nowrap text-zinc-900 tabular-nums">
        {isUnlimited ? "Không giới hạn" : formatCurrency(amount)}
      </p>
    </div>
  );
}
