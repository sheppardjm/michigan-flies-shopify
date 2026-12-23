import Image from "next/image";
import type { FieldPhoto } from "@/data/field-photos";
import { captionWithoutDate } from "@/data/field-photos";
import { MONTH_NAMES } from "@/lib/season";
import { cn } from "@/lib/utils";

/**
 * The grade a photograph carries follows its use, not its subject: a print
 * (shown for itself, in a gallery or the lightbox) keeps its color under the
 * light grade; a ground (lettering over it: banners, the home hero and bands)
 * takes the heavy one. See "The photograph grade" in globals.css.
 */
export const PRINT_GRADE = "grade grade-print";
export const GROUND_GRADE = "grade grade-ground";

/**
 * The date of a catch with the last digit of the day blurred: an angler gives
 * you the month and keeps the day. The blurred figure is always the same
 * stand-in, so the real one is not in the page's text to be read or copied.
 */
export function CatchDate({ iso }: { iso: string }) {
  const [y, m, d] = iso.split("-").map(Number);
  const month = MONTH_NAMES[m - 1];
  const tens = d >= 10 ? String(Math.floor(d / 10)) : "";
  return (
    <>
      <span aria-hidden="true">
        {month} {tens}
        <span className="inline-block select-none blur-[0.22em]">8</span>, {y}
      </span>
      <span className="sr-only">
        {month} {y}, day blurred
      </span>
    </>
  );
}

/**
 * One of our photographs under its grade, with a caption beneath in the
 * field-guide voice and the date in mono.
 */
export function FieldPrint({
  photo,
  className,
  sizes = "(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 70vw",
  priority = false,
  caption = true,
  detail,
}: {
  photo: FieldPhoto;
  className?: string;
  sizes?: string;
  priority?: boolean;
  caption?: boolean;
  /** An extra caption line, e.g. the tackle on a page about that rig. */
  detail?: React.ReactNode;
}) {
  return (
    <figure className={cn("field-print", className)}>
      <div className={cn("field-print-image", PRINT_GRADE)} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
        <Image src={photo.file} alt={photo.alt} fill sizes={sizes} priority={priority} className="object-cover" style={{ objectPosition: photo.focus }} />
      </div>
      {caption ? (
        <figcaption className="field-print-caption">
          <span className="block">{captionWithoutDate(photo)}</span>
          {detail ? <span className="block text-muted-foreground">{detail}</span> : null}
          <span className="live block"><CatchDate iso={photo.takenOn} /></span>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A wide banner cropped from a photograph, for the top of a river or collection page. */
export function FieldBanner({ photo, className, children }: { photo: FieldPhoto; className?: string; children?: React.ReactNode }) {
  return (
    <figure className={cn("field-banner", GROUND_GRADE, className)}>
      <Image src={photo.file} alt={photo.alt} fill sizes="(min-width: 1152px) 1152px, 100vw" priority className="object-cover" style={{ objectPosition: photo.focus }} />
      <figcaption className="field-banner-caption">
        <span>{photo.caption}</span>
        <span className="opacity-80"> Photograph: {photo.credit}.</span>
      </figcaption>
      {children}
    </figure>
  );
}
