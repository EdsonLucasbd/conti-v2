import { Image } from "@unpic/react";
import { cn } from "@/lib/utils";

type ContiLogoProps = {
  className?: string;
  compactOnMobile?: boolean;
  onPrimary?: boolean;
};

export function ContiLogo({
  className,
  compactOnMobile = false,
  onPrimary = false,
}: ContiLogoProps) {
  return (
    <span
      aria-label="Conti"
      className={cn("flex shrink-0 items-center gap-0", className)}
      role="img"
    >
      <Image
        alt=""
        data-brand-mark=""
        className={cn(
          "h-9 w-auto shrink-0 object-contain transition-[filter] duration-(--duration-fast) motion-reduce:transition-none",
          onPrimary && "brightness-0 saturate-0 dark:brightness-100 dark:saturate-100",
        )}
        height={36}
        layout="fixed"
        src="/images/conti-mark.svg"
        width={35}
      />
      <Image
        alt=""
        data-brand-wordmark=""
        className={cn(
          "h-[1.3125rem] w-auto shrink-0 object-contain transition-[filter] duration-(--duration-fast) motion-reduce:transition-none dark:invert",
          compactOnMobile && "hidden sm:block",
        )}
        height={21}
        layout="fixed"
        src="/images/conti-wordmark.svg"
        width={55}
      />
    </span>
  );
}
