import type { Metadata } from "next";
import { HotelListItem } from "@/components/hotel/hotel-list-item";
import { HotelSearchBar } from "@/components/search/hotel-search-bar";
import { SearchFilterPanel } from "@/components/search/search-filter-panel";
import { MobileFilterSheet } from "@/components/search/mobile-filter-sheet";
import { SearchSortSelect } from "@/components/search/search-sort-select";
import { SearchPagination } from "@/components/search/search-pagination";
import { EmptySearchResults } from "@/components/search/empty-search-results";
import { getAmenities, getPropertyTypes, searchHotels } from "@/lib/api/hotel-api";
import { countNights, formatNumber } from "@/lib/format";
import { buildSearchQueryString, parseSearchParameters, type RawSearchParameters } from "@/lib/search-parameters";

interface SearchPageProps {
  searchParams: Promise<RawSearchParameters>;
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const { destination } = parseSearchParameters(await searchParams);
  return { title: destination ? `Chỗ nghỉ tại ${destination}` : "Tìm kiếm chỗ nghỉ" };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const parameters = parseSearchParameters(await searchParams);

  const [searchResult, amenities, propertyTypes] = await Promise.all([
    searchHotels(parameters),
    getAmenities(),
    getPropertyTypes(),
  ]);

  const numberOfNights = countNights(parameters.checkInDate, parameters.checkOutDate);
  const stayQueryString = numberOfNights
    ? buildSearchQueryString({
        checkInDate: parameters.checkInDate,
        checkOutDate: parameters.checkOutDate,
        adults: parameters.adults,
        children: parameters.children,
      })
    : undefined;

  return (
    <div className="bg-zinc-50 pt-18">
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          {/* key buộc thanh tìm kiếm khởi tạo lại state khi URL thay đổi từ nơi khác (navbar, phân trang). */}
          <HotelSearchBar
            key={JSON.stringify(parameters)}
            variant="compact"
            initialParameters={parameters}
          />
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[288px_1fr] lg:px-8">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl bg-white p-5 ring-1 ring-zinc-200">
            <SearchFilterPanel amenities={amenities} propertyTypes={propertyTypes} />
          </div>
        </aside>

        <section aria-labelledby="search-results-heading">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 id="search-results-heading" className="text-2xl font-bold tracking-tight text-zinc-950">
                {parameters.destination ? `Chỗ nghỉ tại ${parameters.destination}` : "Tất cả chỗ nghỉ"}
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                Tìm thấy <strong className="text-zinc-900">{formatNumber(searchResult.totalElements)}</strong> chỗ
                nghỉ
                {numberOfNights ? ` · ${numberOfNights} đêm` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <MobileFilterSheet amenities={amenities} propertyTypes={propertyTypes} />
              <SearchSortSelect />
            </div>
          </div>

          {searchResult.content.length > 0 ? (
            <div className="space-y-5">
              {searchResult.content.map((hotel, hotelIndex) => (
                <HotelListItem
                  key={hotel.id}
                  hotel={hotel}
                  numberOfNights={numberOfNights}
                  stayQueryString={stayQueryString}
                  priority={hotelIndex < 2}
                />
              ))}
            </div>
          ) : (
            <EmptySearchResults />
          )}

          <SearchPagination
            parameters={parameters}
            currentPage={searchResult.page}
            totalPages={searchResult.totalPages}
          />
        </section>
      </div>
    </div>
  );
}
