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
 * else (water, camp, valley). Fish lead a gallery: they are
 * the proof, the water is the setting. Scenes are what pages lay lettering over
 * (hero, bands, banners). The grade follows the use, not the subject.
 *
 * The day a fish was caught stays off the site: `id`, `file` and `caption`
 * reach the visitor, so none of them may hold it, and `takenOn` leaves its last
 * figure out. CatchDate shows a blur in its place.
 *
 * `peopleVisible` marks photographs in which a person other than the owner
 * may be recognizable; publish those only with that person's say-so.
 */
export const FieldPhoto = z.object({
  id: z.string(),
  file: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  /** The date from the camera, with the last figure of the day left out as an x ("2026-09-2x"): this repository is public. */
  takenOn: z.string().regex(/^\d{4}-\d{2}-[0-3]x$/),
  riverId: z.string(),
  speciesIds: z.array(SpeciesId).default([]),
  /** The pattern the fish took (fly id), when it has a page. */
  flyId: z.string().optional(),
  /** "fish" for a clear fish portrait, "scene" for everything else. Fish lead galleries. Required, so every new photograph is decided. */
  subject: z.enum(["fish", "scene"]),
  /** Short caption in the house voice; no claims the photo does not show, and never the day. */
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
    id: "river-valley",

    subject: "scene",
    file: "/photos/field/two-hearted/river-valley.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-1x",
    riverId: "two-hearted",
    caption: "The valley from the access stairs, May 2025.",
    alt: "The Two Hearted River winding through a sand and pine valley under a cloudy sky, seen from the top of a wooden stairway",
    roles: ["river-hero", "collection-hero", "river"],
    focus: "50% 62%",
  },
  {
    id: "tannin-bank",

    subject: "scene",
    file: "/photos/field/two-hearted/tannin-bank.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-0x",
    riverId: "two-hearted",
    caption: "Tannin water over sand at the bank.",
    alt: "Dark tea-colored river water running past a sandy bank with bare alder branches",
    // The ground of the home page's river band. Off the river page at the owner's request, December 23, 2026.
    roles: ["texture"],
    focus: "50% 70%",
  },
  {
    id: "steelhead-net",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-net.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-0x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "Spring steelhead in the net.",
    alt: "A dark spring steelhead lying in a rubber landing net on the bank grass, held by the tail",
    roles: ["home", "species", "river"],
  },
  {
    id: "steelhead-swung-fly",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-swung-fly.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "A bright hen on a swung fly.",
    alt: "An angler kneeling in the river holding a bright steelhead with a pink lateral band",
    roles: ["river"],
    peopleVisible: true,
  },
  {
    id: "steelhead-kyped-buck",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-kyped-buck.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "Kyped buck steelhead.",
    alt: "An angler in a wool hat holding a large male steelhead with a hooked jaw over the water",
    roles: ["hero", "species", "river"],
    peopleVisible: true,
  },
  {
    id: "steelhead-silver-evening",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-silver-evening.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2023-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "A silver steelhead in the evening light.",
    alt: "An angler in a yellow cap and sunglasses standing in dark water, holding a long silver steelhead with a pink cheek",
    roles: ["species", "river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-red-stripe",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-red-stripe.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "A steelhead with a red stripe you could see from the bank.",
    alt: "An angler in a navy knit cap and sunglasses waist deep in the river, holding a steelhead with a bright red stripe along its side",
    roles: ["species", "river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-dark-shouldered",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-dark-shouldered.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "A dark steelhead, heavy in the shoulders.",
    alt: "A bearded angler in a yellow shirt and sunglasses standing in the river, tilting a large dark steelhead up toward the camera with its mouth open",
    roles: ["species", "river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-pale",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-pale.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "A pale one, with a violet cheek.",
    alt: "An angler in a yellow cap and sunglasses holding a slim, pale silver steelhead with a violet gill cover over black water",
    roles: ["river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-red-flank",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-red-flank.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2023-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "Red down the side and grass on the glove.",
    alt: "An angler in a yellow cap and sunglasses holding a dark steelhead with a deep red side above brown water",
    roles: ["river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-last-light",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-last-light.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "The sun was on the treetops and nowhere else.",
    alt: "An angler in a yellow cap and sunglasses looking down at a spotted steelhead in shaded water, with sunlit treetops behind",
    roles: ["river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-dark",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-dark.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "A dark steelhead with its mouth open.",
    alt: "An angler in a camouflage cap and sunglasses holding a nearly black steelhead, its mouth open, over rippled dark water",
    roles: ["river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-on-the-bank",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-on-the-bank.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "A steelhead at dusk, up on the bank.",
    alt: "An angler kneeling on a muddy bank in a tan vest, sunglasses pushed up on his cap, holding a large steelhead with a red gill cover",
    roles: ["river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-morning-foam",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-morning-foam.jpg",
    width: 960,
    height: 1280,
    takenOn: "2025-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "Morning, foam on the water, and a dark steelhead.",
    alt: "An angler in a hooded shirt, tan vest and sunglasses kneeling in foamy water, holding a dark steelhead with an open mouth",
    roles: ["river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "steelhead-headlamp",

    subject: "fish",
    file: "/photos/field/two-hearted/steelhead-headlamp.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2022-05-1x",
    riverId: "two-hearted",
    speciesIds: ["steelhead"],
    caption: "Headlamp on, steelhead in hand.",
    alt: "An angler in a hood, headlamp and sunglasses kneeling in brown water beside a grassy bank, holding a spotted silver steelhead",
    roles: ["river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "chinook-lower-river",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-lower-river.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-09-2x",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "Fall Chinook from the lower river.",
    alt: "An angler crouched among streamside brush holding a dark fall Chinook salmon",
    roles: ["home", "species", "river", "hero"],
    peopleVisible: true,
  },
  {
    id: "chinook-gold",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-gold.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-09-2x",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "A Chinook gone gold, and most of an armful.",
    alt: "An angler in a dark cap and sunglasses crouched in the river, holding a very large gold and olive Chinook salmon toward the camera",
    roles: ["species", "river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "chinook-spotted",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-spotted.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-09-2x",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "A Chinook with spots enough for two.",
    alt: "A laughing angler in a gray cap and sunglasses kneeling in brown water, holding a heavily spotted dark olive Chinook salmon",
    roles: ["species", "river"],
    peopleVisible: true,
    // Took a fly we tied, as the owner says of all our Two Hearted fish.
  },
  {
    id: "chinook-brimmed-hat",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-brimmed-hat.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2024-09-2x",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "Chinook, late September 2024.",
    alt: "An angler in a brimmed hat standing in the river holding a Chinook salmon",
    roles: ["river"],
    peopleVisible: true,
  },
  {
    id: "chinook-olive",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-olive.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-09-2x",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "A Chinook gone olive for the fall.",
    alt: "An angler in a camouflage cap and gray jacket standing in the river, holding a large olive Chinook salmon across the current",
    credit: "friends on the trip",
    roles: ["river"],
    peopleVisible: true,
    // Species read from the photo. Took a fly we tied (the owner, December 2026).
  },
  {
    id: "chinook-muddy-bank",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-muddy-bank.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-09-2x",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "A dark Chinook and a muddy bank.",
    alt: "An angler in sunglasses and a muddy vest kneeling on the bank with a large dark Chinook salmon",
    credit: "friends on the trip",
    roles: ["species", "river"],
    peopleVisible: true,
    // Species read from the photo. Took a fly we tied (the owner, December 2026).
  },
  {
    id: "chinook-rope",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-rope.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-09-2x",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "A Chinook on the rope.",
    alt: "An angler standing in the river with a fly rod in one hand and a large dark Chinook salmon hanging from a yellow rope in the other",
    credit: "friends on the trip",
    roles: ["species", "river"],
    peopleVisible: true,
    // Species read from the photo. Took a fly we tied (the owner, December 2026).
  },
  {
    id: "on-the-reel",

    subject: "fish",
    file: "/photos/field/two-hearted/on-the-reel.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2025-09-2x",
    riverId: "two-hearted",
    caption: "Landed and lifted for the photograph.",
    alt: "A small bright fish hanging beside a fly reel over dark moving water",
    roles: ["home", "river"],
  },
  {
    id: "chinook-olive-again",

    subject: "fish",
    file: "/photos/field/two-hearted/chinook-olive-again.jpg",
    width: 1600,
    height: 1200,
    takenOn: "2026-09-2x",
    riverId: "two-hearted",
    speciesIds: ["chinook"],
    caption: "The olive Chinook again, still not happy about it.",
    alt: "An angler in a camouflage cap looking down at the Chinook salmon, its mouth open, with brush and brown water behind",
    credit: "friends on the trip",
    roles: ["river"],
    peopleVisible: true,
    // A landscape print: last on the river page so it leaves no hole in the grid.
    // Species read from the photo. Took a fly we tied (the owner, December 2026).
  },
  {
    id: "chinook-end-of-run",

    subject: "fish",
    file: "/photos/field/big-sable/chinook-end-of-run.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-10-2x",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["chinook"],
    caption: "A Chinook at the end of its run, taken on spinning gear.",
    alt: "An angler in waders and sunglasses holding up a large, heavily spotted Chinook salmon on a yellow rope, its skin worn through in patches, in front of a concrete wall",
    roles: ["species", "river"],
    focus: "50% 55%",
    peopleVisible: true,
    // Caught on spinning gear, not a fly.
    tookOurFly: false,
  },
  {
    id: "coho-dark-hen",

    subject: "fish",
    file: "/photos/field/big-sable/coho-dark-hen.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-12-1x",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["coho"],
    flyId: "marabou-jig",
    caption: "A dark coho hen, late in the run, on a marabou jig we tied.",
    alt: "A dark hen coho salmon hanging by the jaw from a yellow rope beside wooden pilings and rock riprap at the water's edge",
    roles: ["species", "river"],
    focus: "50% 45%",
    // Took a marabou jig we tied (the owner, December 2026). Carried as found, not caught, until then.
    // First labeled a steelhead; the owner changed it to coho in December 2026. The mouth agrees: light gums with
    // black beside them. The tail is out of the frame.
  },
  {
    id: "steelhead-spawn-sac",

    subject: "fish",
    file: "/photos/field/big-sable/steelhead-spawn-sac.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-12-1x",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["steelhead"],
    caption: "A small rainbow, most likely a young steelhead, on a spawn sac we tied, fished under a float.",
    alt: "A small silver rainbow trout lying in a rubber landing net on wet concrete, a small orange spawn sac at its mouth",
    roles: ["species", "river", "spawn"],
    tackle: "#6 Gamakatsu Octopus hook",
    focus: "50% 50%",
    // Took a spawn sac we tied on a #6 Gamakatsu Octopus: bait, not a fly.
    tookOurFly: false,
  },
  {
    id: "steelhead-marabou-jig",

    subject: "fish",
    file: "/photos/field/big-sable/steelhead-marabou-jig.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-12-1x",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["steelhead"],
    flyId: "marabou-jig",
    caption: "A young steelhead on a marabou jig we tied.",
    alt: "A small silver steelhead on wet concrete, a pink jig at its mouth, held by the tail in a gloved hand beside a rod",
    roles: ["species", "river"],
    // Took a marabou jig we tied (the owner, December 2026). Shot from above; the print is turned to portrait.
  },
  {
    id: "coho-marabou-jig",

    subject: "fish",
    file: "/photos/field/big-sable/coho-marabou-jig.jpg",
    width: 1200,
    height: 1600,
    takenOn: "2026-12-1x",
    riverId: "big-sable-below-hamlin",
    speciesIds: ["coho"],
    flyId: "marabou-jig",
    caption: "A late coho, red along the flank, on a marabou jig we tied.",
    alt: "A coho salmon lying on wet concrete on a yellow stringer, its back olive with small dark spots, its gill cover pink and its flank red, the tail dark and unspotted",
    roles: ["species", "river"],
    // Took a marabou jig we tied (the owner, December 2026). Sent in as a steelhead; the owner confirmed coho
    // after the print showed a dark mouth with a light gum line and an unspotted tail, the coho marks in New York
    // Sea Grant's "Salmon and Trout of the Great Lakes" guide (steelhead: white mouth and gums, fully spotted tail).
  },
];

export const fieldPhotos: FieldPhoto[] = z.array(FieldPhoto).parse(raw);
export const fieldPhotoById = new Map(fieldPhotos.map((p) => [p.id, p]));

export function fieldPhotosFor(opts: { riverId?: string; flyId?: string; speciesId?: SpeciesId; role?: FieldPhoto["roles"][number] }): FieldPhoto[] {
  return fieldPhotos.filter(
    (p) =>
      (!opts.riverId || p.riverId === opts.riverId) &&
      (!opts.flyId || p.flyId === opts.flyId) &&
      (!opts.speciesId || p.speciesIds.includes(opts.speciesId)) &&
      (!opts.role || p.roles.includes(opts.role)),
  );
}
