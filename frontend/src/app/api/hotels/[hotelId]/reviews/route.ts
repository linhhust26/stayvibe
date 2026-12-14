import { NextResponse } from "next/server";
import { getHotelReviews } from "@/lib/api/review-api";

/**
 * Proxy để client component tải thêm đánh giá mà không cần biết backend thật hay Mock API.
 */
export async function GET(request: Request, { params }: { params: Promise<{ hotelId: string }> }) {
  const hotelId = Number((await params).hotelId);
  const page = Number(new URL(request.url).searchParams.get("page") ?? "0");
  if (!Number.isInteger(hotelId) || !Number.isInteger(page) || page < 0) {
    return NextResponse.json({ message: "Tham số không hợp lệ" }, { status: 400 });
  }
  return NextResponse.json(await getHotelReviews(hotelId, page));
}
