import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The shop's mark: the owner's flat rainbow trout (public/photos/logo.svg),
 * in the six colors the site's palette is drawn from. Transparent, three
 * times as wide as it is tall.
 */
/**
 * The head of the same trout on a marine tile: the favicon (src/app/icon.svg)
 * and the header mark. Square; the tile crops the body behind the gill plate.
 */
export function TroutHead({ className, alt = "", priority = false }: { className?: string; alt?: string; priority?: boolean }) {
  return <Image src="/photos/logo-head.svg" alt={alt} width={512} height={512} unoptimized priority={priority} className={cn("block", className)} />;
}

export function TroutLogo({ className, alt = "", priority = false }: { className?: string; alt?: string; priority?: boolean }) {
  return <Image src="/photos/logo.svg" alt={alt} width={2112} height={704} unoptimized priority={priority} className={cn("block h-auto w-full", className)} />;
}
