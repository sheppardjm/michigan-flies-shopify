import { z } from "zod";
import { SpeciesId } from "./schema";

/**
 * The owner's own field photographs, taken on the water. These are the only
 * photographs on the site that are ours. A few were taken by friends on the same
 * trips and say so in `credit`. A fish took a fly we tied unless
 * `tookOurFly` is false; pages make that claim only when every print shown
 * carries it. Files live in public/photos/field/<river>/ as stripped JPEGs with a
 * credit comment; originals stay in the untracked design/photos folder.
 *
 * `subject` is "fish" for a clear portrait of a fish and "scene" for everything
 * else (water, camp, valley, an angler casting). Fish lead a gallery: they are
 * the proof, the water is the setting. Scenes are what pages lay lettering over
 * (hero, bands, banners). The grade follows the use, not the subject.
 *
 * `peopleVisible` marks photographs in which a person other than the owner
 * may be recognizable; publish those only with that person's say-so.
 */
export const FieldPhoto = z.object({
  id: z.string(),
  file: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  /** ISO date the photograph was taken (from the camera). */
  takenOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  riverId: z.string(),
  speciesIds: z.array(SpeciesId).default([]),
  /** "fish" for a clear fish portrait, "scene" for everything else. Fish lead galleries. Required, so every new photograph is decided. */
  subject: z.enum(["fish", "scene"]),
  /** Short caption in the field-guide voice; no claims the photo does not show. */
  caption: z.string(),
  alt: z.string(),
  credit: z.string().default("Jamison Sheppard"),
  peopleVisible: z.boolean().default(false),
  /** False for a fish we did not catch on our own fly (found, or caught on another fly), so no page claims it did. */
  tookOurFly: z.boolean().default(true),
  /** Where the print is used. */
  roles: z.array(z.enum(["river-hero", "collection-hero", "home", "river", "species", "spawn", "texture", "hero"])).default([]),
  /** Terminal tackle the fish took, as the owner reports it, for pages about that rig. */
  tackle: z.string().optional(),
  /** CSS object-position for cropped uses (banners). */
  focus: z.string().default("50% 50%"),
});
export type FieldPhoto = z.infer<typeof FieldPhoto>;

const raw: z.input<typeof FieldPhoto>[] = [
  {
    id: "river-valley-2025-05-14",

    subject: "scene",
    file: "/photos/field/two-hearted/river-valley-2025-05-14.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-14",
    riverId: "two-hearted",
    caption: "The valley from the access stairs, May 14, 2025.",
    alt: "The Two Hearted River winding through a sand and pine valley under a cloudy sky, seen from the top of a wooden stairway",
    roles: ["river-hero", "collection-hero", "river"],
    focus: "50% 62%",
  },
  {
    id: "tannin-bank-2025-05-09",

    subject: "scene",
    file: "/photos/field/two-hearted/tannin-bank-2025-05-09.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-09",
    riverId: "two-hearted",
    caption: "Tannin water over sand at the bank, May 9, 2025.",
    alt: "Dark tea-colored river water running past a sandy bank with bare alder branches",
    // The ground of the home page's river band. Off the river page at the owner's request, December 23, 2026.
    roles: ["texture"],
    focus: "50% 70%",
  },
  {
    id: "casting-2025-05-17",

    subject: "scene",
    file: "/photos/field/two-hearted/casting-2025-05-17.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-17",
    riverId: "two-hearted",
    caption: "Swinging a run below camp, May 17, 2025.",
    alt: "An angler in waders, seen from behind, casting across a wide dark run lined with spruce",
    // Only the ground of the home page's catch band. Off the river page at the owner's request, December 23, 2026.
    roles: [],
    peopleVisible: true,
  },
  {
    id: "steelhead-net-2025-05-09",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-net-2025-05-09.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-09",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "Spring steelhead in the net, May 9, 2025.",
    alt: "A dark spring steelhead lying in a rubber landing net on the bank grass, held by the tail",
    roles: ["home", "species", "river"],
  },
  {
    id: "steelhead-2025-05-14",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-2025-05-14.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-14",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "A bright hen on a swung fly, May 14, 2025.",
    alt: "An angler kneeling in the river holding a bright steelhead with a pink lateral band",
    roles: ["home", "river", "hero"],
    peopleVisible: true,
  },
  {
    id: "steelhead-2026-05-12",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-2026-05-12.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-05-12",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "Kyped buck steelhead, May 12, 2026.",
    alt: "An angler in a wool hat holding a large male steelhead with a hooked jaw over the water",
    roles: ["species", "river"],
    peopleVisible: true,
  },
  {
    id: "chinook-2025-09-25",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-2025-09-25.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-09-25",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "Fall Chinook from the lower river, September 25, 2025.",
    alt: "An angler crouched among streamside brush holding a dark fall Chinook salmon",
    roles: ["home", "species", "river", "hero"],
    peopleVisible: true,
  },
  {
    id: "chinook-2024-09-27",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-2024-09-27.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2024-09-27",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "Chinook, late September 2024.",
    alt: "An angler in a brimmed hat standing in the river holding a Chinook salmon",
    roles: ["river"],
    peopleVisible: true,
  },
  {
    id: "chinook-2026-09-24",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-2026-09-24.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-09-24",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "A Chinook gone olive for the fall, September 24, 2026.",
    alt: "An angler in a camouflage cap and gray jacket standing in the river, holding a large olive Chinook salmon across the current",
    credit: "friends on the trip",
    roles: ["river"],
    peopleVisible: true,
    // Species read from the photo. Took a fly we tied (the owner, December 23, 2026).
  },
  {
    id: "chinook-2026-09-25-bank",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-2026-09-25-bank.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-09-25",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "A dark Chinook and a muddy bank, September 25, 2026.",
    alt: "An angler in sunglasses and a muddy vest kneeling on the bank with a large dark Chinook salmon",
    credit: "friends on the trip",
    roles: ["river"],
    peopleVisible: true,
    // Species read from the photo. Took a fly we tied (the owner, December 23, 2026).
  },
  {
    id: "chinook-2026-09-25-rope",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-2026-09-25-rope.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-09-25",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "A Chinook on the rope, September 25, 2026.",
    alt: "An angler standing in the river with a fly rod in one hand and a large dark Chinook salmon hanging from a yellow rope in the other",
    credit: "friends on the trip",
    roles: ["river"],
    peopleVisible: true,
    // Species read from the photo. Took a fly we tied (the owner, December 23, 2026).
  },
  {
    id: "on-the-reel-2025-09-28",

    subject: "fish",
    file: "/photos/field/two-hearted/on-the-reel-2025-09-28.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-09-28",
    riverId: "two-hearted",
    caption: "Landed and lifted for the photograph, September 28, 2025.",
    alt: "A small bright fish hanging beside a fly reel over dark moving water",
    roles: ["home", "river"],
  },
  {
    id: "chinook-2026-09-24-later",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-2026-09-24-later.jpg",
    width: 1600,
    height: 1200,
    takenOn: "2026-09-24",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "The olive Chinook again, still not happy about it, September 24, 2026.",
    alt: "An angler in a camouflage cap looking down at the Chinook salmon, its mouth open, with brush and brown water behind",
    credit: "friends on the trip",
    roles: ["river"],
    peopleVisible: true,
    // A landscape print: last on the river page so it leaves no hole in the grid.
    // Species read from the photo. Took a fly we tied (the owner, December 23, 2026).
  },
  {
    id: "chinook-2026-10-25",

    subject: "fish",
    file: "/photos/field/big-sable/chinook-2026-10-25.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-10-25",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["chinook"],
    caption: "A Chinook at the end of its run, taken on spinning gear, October 25, 2026.",
    alt: "An angler in waders and sunglasses holding up a large, heavily spotted Chinook salmon on a yellow rope, its skin worn through in patches, in front of a concrete wall",
    roles: ["species", "river"],
    focus: "50% 55%",
    peopleVisible: true,
    // Caught on spinning gear, not a fly.
    tookOurFly: false,
  },
  {
    id: "steelhead-hen-2026-12-13",

    subject: "fish",
    file: "/photos/field/big-sable/steelhead-hen-2026-12-13.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-12-13",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["steelhead"],
    caption: "A dark winter hen on a marabou jig we tied, December 13, 2026.",
    alt: "A dark hen steelhead hanging by the jaw from a yellow rope beside wooden pilings and rock riprap at the water's edge",
    roles: ["species", "river"],
    focus: "50% 45%",
    // Took a marabou jig we tied (the owner, December 20, 2026). Carried as found, not caught, until then.
  },
  {
    id: "steelhead-2026-12-14",

    subject: "fish",
    file: "/photos/field/big-sable/steelhead-2026-12-14.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-12-14",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["steelhead"],
    caption: "A small rainbow, most likely a young steelhead, on a spawn sac we tied, fished under a float, December 14, 2026.",
    alt: "A small silver rainbow trout lying in a rubber landing net on wet concrete, a small orange spawn sac at its mouth",
    roles: ["species", "river", "spawn"],
    tackle: "#6 Gamakatsu Octopus hook",
    focus: "50% 50%",
    // Took a spawn sac we tied on a #6 Gamakatsu Octopus: bait, not a fly.
    tookOurFly: false,
  },
  {
    id: "steelhead-2026-12-16",

    subject: "fish",
    file: "/photos/field/big-sable/steelhead-2026-12-16.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-12-16",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["steelhead"],
    caption: "A young steelhead on a marabou jig we tied, December 16, 2026.",
    alt: "A small silver steelhead on wet concrete, a pink jig at its mouth, held by the tail in a gloved hand beside a rod",
    roles: ["species", "river"],
    // Took a marabou jig we tied (the owner, December 17, 2026). Shot from above; the print is turned to portrait.
  },
  {
    id: "coho-2026-12-19",

    subject: "fish",
    file: "/photos/field/big-sable/coho-2026-12-19.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-12-19",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["coho"],
    caption: "A late coho, red along the flank, on a marabou jig we tied, December 19, 2026.",
    alt: "A coho salmon lying on wet concrete on a yellow stringer, its back olive with small dark spots, its gill cover pink and its flank red, the tail dark and unspotted",
    roles: ["species", "river"],
    // Took a marabou jig we tied (the owner, December 19, 2026). Sent in as a steelhead; the owner confirmed coho
    // after the print showed a dark mouth with a light gum line and an unspotted tail, the coho marks in New York
    // Sea Grant's "Salmon and Trout of the Great Lakes" guide (steelhead: white mouth and gums, fully spotted tail).
  },
];

export const fieldPhotos: FieldPhoto[] = z.array(FieldPhoto).parse(raw);
export const fieldPhotoById = new Map(fieldPhotos.map((p) => [p.id, p]));

export function fieldPhotosFor(opts: { riverId?: string; speciesId?: SpeciesId; role?: FieldPhoto["roles"][number] }): FieldPhoto[] {
  return fieldPhotos.filter(
    (p) =>
      (!opts.riverId || p.riverId === opts.riverId) &&
      (!opts.speciesId || p.speciesIds.includes(opts.speciesId)) &&
      (!opts.role || p.roles.includes(opts.role)),
  );
}

/** A photograph's caption without the date it ends on. Catches are shown with the day blurred (see CatchDate), so the full date is never printed beside one. */
export function captionWithoutDate(photo: Pick<FieldPhoto, "caption">): string {
  return photo.caption.replace(/,\s*[A-Z][a-z]+ \d{1,2}, \d{4}\.$/, ".");
}
