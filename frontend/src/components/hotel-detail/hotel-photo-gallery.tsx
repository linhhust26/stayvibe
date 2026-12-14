"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Grid3X3, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * Tỷ lệ khung xoay vòng để tạo nhịp điệu "masonry" khi ảnh nguồn đều cùng kích thước.
 */
const MASONRY_ASPECT_RATIOS = ["aspect-[4/5]", "aspect-[4/3]", "aspect-square", "aspect-[3/4]", "aspect-[16/10]", "aspect-[4/3]"];

interface HotelPhotoGalleryProps {
  hotelName: string;
  imageUrls: string[];
}

export function HotelPhotoGallery({ hotelName, imageUrls }: HotelPhotoGalleryProps) {
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (imageUrls.length === 0) {
    return null;
  }

  const previewImageUrls = imageUrls.slice(0, 5);

  return (
    <>
      {/* Lưới xem trước kiểu masonry: ảnh chính cao 2 hàng, các ảnh phụ có chiều cao xen kẽ. */}
      <div className="relative grid h-[260px] grid-cols-4 grid-rows-6 gap-2 overflow-hidden rounded-3xl sm:h-[440px]">
        {previewImageUrls.map((imageUrl, imageIndex) => (
          <button
            key={imageUrl}
            type="button"
            onClick={() => setLightboxIndex(imageIndex)}
            className={cn(
              "group relative overflow-hidden bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
              imageIndex === 0 && "col-span-4 row-span-6 sm:col-span-2",
              // Đặt vị trí tường minh: cột 3 = ảnh cao + ảnh thấp, cột 4 = ảnh thấp + ảnh cao (so le).
              imageIndex === 1 && "hidden sm:col-start-3 sm:row-span-4 sm:row-start-1 sm:block",
              imageIndex === 2 && "hidden sm:col-start-4 sm:row-span-2 sm:row-start-1 sm:block",
              imageIndex === 3 && "hidden sm:col-start-3 sm:row-span-2 sm:row-start-5 sm:block",
              imageIndex === 4 && "hidden sm:col-start-4 sm:row-span-4 sm:row-start-3 sm:block",
            )}
            aria-label={`Xem ảnh ${imageIndex + 1} của ${hotelName}`}
          >
            <Image
              src={imageUrl}
              alt={`${hotelName} – ảnh ${imageIndex + 1}`}
              fill
              priority={imageIndex === 0}
              sizes={imageIndex === 0 ? "(min-width: 640px) 50vw, 100vw" : "25vw"}
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-zinc-950/0 transition-colors group-hover:bg-zinc-950/10" />
          </button>
        ))}

        <button
          type="button"
          onClick={() => setIsGalleryOpen(true)}
          className="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-zinc-900 shadow-lg backdrop-blur-sm transition hover:scale-[1.03] hover:bg-white"
        >
          <Grid3X3 className="size-4" />
          Xem tất cả {imageUrls.length} ảnh
        </button>
      </div>

      {/* Thư viện đầy đủ dạng Masonry bằng CSS columns. */}
      <Dialog open={isGalleryOpen} onOpenChange={setIsGalleryOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto p-4 sm:max-w-5xl sm:p-6">
          <DialogTitle className="text-xl">{hotelName}</DialogTitle>
          <DialogDescription>{imageUrls.length} ảnh</DialogDescription>
          <div className="mt-2 columns-1 gap-3 sm:columns-2 lg:columns-3">
            {imageUrls.map((imageUrl, imageIndex) => (
              <button
                key={imageUrl}
                type="button"
                onClick={() => setLightboxIndex(imageIndex)}
                className={cn(
                  "group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-zinc-100",
                  MASONRY_ASPECT_RATIOS[imageIndex % MASONRY_ASPECT_RATIOS.length],
                )}
              >
                <Image
                  src={imageUrl}
                  alt={`${hotelName} – ảnh ${imageIndex + 1}`}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <PhotoLightbox
        hotelName={hotelName}
        imageUrls={imageUrls}
        activeIndex={lightboxIndex}
        onActiveIndexChange={setLightboxIndex}
      />
    </>
  );
}

interface PhotoLightboxProps {
  hotelName: string;
  imageUrls: string[];
  activeIndex: number | null;
  onActiveIndexChange: (nextIndex: number | null) => void;
}

function PhotoLightbox({ hotelName, imageUrls, activeIndex, onActiveIndexChange }: PhotoLightboxProps) {
  const isOpen = activeIndex !== null;
  const showPrevious = () => activeIndex !== null && onActiveIndexChange((activeIndex - 1 + imageUrls.length) % imageUrls.length);
  const showNext = () => activeIndex !== null && onActiveIndexChange((activeIndex + 1) % imageUrls.length);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onActiveIndexChange(null)}>
      <DialogContent
        showCloseButton={false}
        className="h-[100dvh] max-w-none border-0 bg-zinc-950/95 p-0 sm:max-w-none sm:rounded-none"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") showPrevious();
          if (event.key === "ArrowRight") showNext();
        }}
      >
        <DialogTitle className="sr-only">Ảnh của {hotelName}</DialogTitle>
        <DialogDescription className="sr-only">Dùng phím mũi tên trái/phải để chuyển ảnh</DialogDescription>
        {activeIndex !== null && (
          <div className="relative flex h-full items-center justify-center">
            <div className="relative h-[80vh] w-full max-w-6xl">
              <Image
                src={imageUrls[activeIndex]}
                alt={`${hotelName} – ảnh ${activeIndex + 1}`}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>
            <p className="absolute top-5 left-1/2 -translate-x-1/2 text-sm font-medium text-zinc-300">
              {activeIndex + 1} / {imageUrls.length}
            </p>
            <button
              type="button"
              onClick={() => onActiveIndexChange(null)}
              className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              aria-label="Đóng"
            >
              <X className="size-5" />
            </button>
            <button
              type="button"
              onClick={showPrevious}
              className="absolute left-4 grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              aria-label="Ảnh trước"
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              type="button"
              onClick={showNext}
              className="absolute right-4 grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              aria-label="Ảnh sau"
            >
              <ChevronRight className="size-6" />
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
