import type { FieldPhoto } from "@/data/field-photos";
import { captionWithoutDate } from "@/data/field-photos";
import { CatchDate, FieldPrint, PRINT_GRADE } from "@/components/field-print";
import { LightboxGroup, LightboxTrigger } from "@/components/lightbox";

/**
 * A row or grid of field photographs that open into a lightbox holding the
 * photograph at full size with its caption, date and credit.
 */
export function FieldGallery({
  photos,
  listClassName,
  itemClassName,
  sizes,
}: {
  photos: FieldPhoto[];
  listClassName?: string;
  itemClassName?: string;
  sizes?: string;
}) {
  return (
    <LightboxGroup
      photos={photos.map((p) => ({
        src: p.file,
        alt: p.alt,
        width: p.width,
        height: p.height,
        frameClassName: PRINT_GRADE,
        caption: (
          <p>
            <span>{captionWithoutDate(p)}</span>{" "}
            <span className="live lightbox-date"><CatchDate iso={p.takenOn} /></span>
            <span className="lightbox-credit"> Photograph: {p.credit}.</span>
          </p>
        ),
      }))}
    >
      <ul className={listClassName}>
        {photos.map((p, i) => (
          <li key={p.id} className={itemClassName}>
            <LightboxTrigger index={i} label={`Open larger: ${captionWithoutDate(p)}`} className="field-print-button">
              <FieldPrint photo={p} sizes={sizes} />
            </LightboxTrigger>
          </li>
        ))}
      </ul>
    </LightboxGroup>
  );
}
