import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The shop's mark: the owner's flat rainbow trout (public/photos/logo.svg),
 * in the six colors the site's palette is drawn from. Transparent, three
 * times as wide as it is tall.
 */
export function TroutLogo({ className, alt = "", priority = false }: { className?: string; alt?: string; priority?: boolean }) {
  return <Image src="/photos/logo.svg" alt={alt} width={2112} height={704} unoptimized priority={priority} className={cn("block h-auto w-full", className)} />;
}
