import { SERVICE_BENEFITS } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export function ServiceBenefits({ className }: { className?: string }) {
  return (
    <section className={cn("border-y border-white/10 bg-surface py-10", className)}>
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_BENEFITS.map((benefit) => (
            <div
              key={benefit}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm font-medium text-white/70"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent shadow-[0_0_8px_#c8ff00]" />
              {benefit}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
