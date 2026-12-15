"use client";

import { useActionState } from "react";
import { cancelBookingAction, submitReviewAction, type BookingActionResult } from "@/app/bookings/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const initial: BookingActionResult = { message: "" };

export function CancelBookingButton({ code }: { code: string }) {
  const [result, action, pending] = useActionState(cancelBookingAction.bind(null, code), initial);
  return (
    <Dialog>
      <DialogTrigger asChild><Button type="button" variant="outline">Hủy đặt phòng</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xác nhận hủy đặt phòng</DialogTitle>
          <DialogDescription>Hủy đơn {code} sẽ giải phóng phòng đã giữ. Thao tác này không thể hoàn tác.</DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4">
          {result.message && <p role={result.success ? "status" : "alert"}>{result.message}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <DialogClose asChild><Button type="button" variant="outline">Đóng</Button></DialogClose>
            {!result.success && <Button type="submit" variant="destructive" disabled={pending}>{pending ? "Đang hủy…" : "Xác nhận hủy"}</Button>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const ratingFields = [
  ["overallRating", "Tổng thể"],
  ["cleanlinessRating", "Sạch sẽ"],
  ["locationRating", "Vị trí"],
  ["serviceRating", "Dịch vụ"],
  ["valueRating", "Đáng giá tiền"],
];

export function BookingReviewForm({ code }: { code: string }) {
  const [result, action, pending] = useActionState(submitReviewAction.bind(null, code), initial);
  if (result.success) return <p role="status" className="mt-6 rounded-xl bg-emerald-50 p-4 text-emerald-800">{result.message}</p>;
  return (
    <section className="mt-8 rounded-3xl border bg-white p-6 print:hidden">
      <h2 className="text-lg font-semibold">Đánh giá kỳ lưu trú</h2>
      <form action={action} className="mt-4 grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {ratingFields.map(([name, label]) => <label className="grid gap-1 text-sm font-medium" key={name}>{label} (1–10)
            <Input type="number" name={name} min={1} max={10} defaultValue={10} required />
          </label>)}
          <label className="grid gap-1 text-sm font-medium">Nhóm khách
            <select name="travelerType" required className="rounded-md border bg-white px-3 py-2">
              <option value="SOLO">Một mình</option><option value="COUPLE">Cặp đôi</option><option value="FAMILY">Gia đình</option>
              <option value="FRIENDS">Bạn bè</option><option value="BUSINESS">Công tác</option>
            </select>
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium">Tiêu đề <Input name="title" maxLength={150} required /></label>
        <label className="grid gap-1 text-sm font-medium">Nội dung <Textarea name="content" maxLength={3000} required /></label>
        {result.message && <div role="alert" className="text-sm text-rose-700">
          <p>{result.message}</p>
          {Object.entries(result.fieldErrors ?? {}).map(([key, value]) => <p key={key}>{key}: {value}</p>)}
        </div>}
        <Button type="submit" className="justify-self-start" disabled={pending}>{pending ? "Đang gửi…" : "Gửi đánh giá"}</Button>
      </form>
    </section>
  );
}
