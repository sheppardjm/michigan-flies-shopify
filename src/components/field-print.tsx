import Image from "next/image";
import type { FieldPhoto } from "@/data/field-photos";
import { formatTakenOn } from "@/data/field-photos";
import { cn } from "@/lib/utils";

/**
 * The grade a photograph carries: a clear fish portrait keeps its color under
 * the light print grade; every other photograph is toned to the blue haze
 * and reads as ground. See "The photograph grade" in globals.css.
 */
export function gradeClass(photo: Pick<FieldPhoto, "subject">): string {
  return photo.subject === "fish" ? "grade grade-portrait" : "grade grade-ground";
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
      <div className={cn("field-print-image", gradeClass(photo))} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
        <Image src={photo.file} alt={photo.alt} fill sizes={sizes} priority={priority} className="object-cover" style={{ objectPosition: photo.focus }} />
      </div>
      {caption ? (
        <figcaption className="field-print-caption">
          <span className="block">{photo.caption.replace(/,\s*[A-Z][a-z]+ \d{1,2}, \d{4}\.$/, ".")}</span>
          {detail ? <span className="block text-muted-foreground">{detail}</span> : null}
          <span className="live block">{formatTakenOn(photo.takenOn)}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A wide banner cropped from a photograph, for the top of a river or collection page. */
export function FieldBanner({ photo, className, children }: { photo: FieldPhoto; className?: string; children?: React.ReactNode }) {
  return (
    <figure className={cn("field-banner", gradeClass(photo), className)}>
      <Image src={photo.file} alt={photo.alt} fill sizes="(min-width: 1152px) 1152px, 100vw" priority className="object-cover" style={{ objectPosition: photo.focus }} />
      <figcaption className="field-banner-caption">
        <span>{photo.caption}</span>
        <span className="opacity-80"> Photograph: {photo.credit}.</span>
      </figcaption>
      {children}
    </figure>
  );
}
