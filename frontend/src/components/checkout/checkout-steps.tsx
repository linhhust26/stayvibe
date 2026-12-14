import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const CHECKOUT_STEPS = ["Chọn phòng", "Thông tin & thanh toán", "Xác nhận"];

export function CheckoutSteps({ currentStepIndex }: { currentStepIndex: number }) {
  return (
    <ol className="flex items-center gap-2 text-sm sm:gap-4" aria-label="Các bước đặt phòng">
      {CHECKOUT_STEPS.map((stepLabel, stepIndex) => {
        const isCompleted = stepIndex < currentStepIndex;
        const isCurrent = stepIndex === currentStepIndex;
        return (
          <li key={stepLabel} className="flex items-center gap-2 sm:gap-4">
            <span className="flex items-center gap-2" aria-current={isCurrent ? "step" : undefined}>
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full text-xs font-bold",
                  isCompleted && "bg-brand-600 text-white",
                  isCurrent && "bg-zinc-950 text-white",
                  !isCompleted && !isCurrent && "bg-zinc-200 text-zinc-500",
                )}
              >
                {isCompleted ? <Check className="size-4" /> : stepIndex + 1}
              </span>
              <span className={cn("hidden font-medium sm:inline", isCurrent ? "text-zinc-950" : "text-zinc-500")}>
                {stepLabel}
              </span>
            </span>
            {stepIndex < CHECKOUT_STEPS.length - 1 && <span aria-hidden className="h-px w-6 bg-zinc-300 sm:w-12" />}
          </li>
        );
      })}
    </ol>
  );
}
