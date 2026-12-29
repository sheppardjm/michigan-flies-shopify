/**
 * What to call each stretch that `build-river-regs.ts` finds, with its ends as
 * the 2026 Michigan digest gives them (pages 44-65). Where the digest names no
 * end (Type 1 and untyped water), the name says only which part of the river
 * it is, and the map shows where it stops.
 *
 * Keys are the DNR's rule: "Type 4", "GR15", "Rule / closure text", with
 * "Branch name: " in front for a stream under another name. A plain name
 * covers every piece under that rule; a list names each piece, from the source
 * down. A river with one rule needs no entry.
 */
export interface RiverNames {
  /** The river's own name on the DNR layer, when it is not the commonest on the line. */
  dnr?: string;
  /** Other names that are the river itself: side channels, or a slip in the layer. True for all of them. */
  fold?: true | string[];
  /** Rules to replace, "key" or "key#n" for the nth piece down. An empty one becomes "check the guide". Say why. */
  as?: Record<string, string>;
  /** Lakes to show even though the layer runs a typed stream through them. */
  lakes?: string[];
  names?: Record<string, string | string[]>;
  /** List the stretches as `names` does, where the drawn line loops and miles to the mouth mislead. */
  asListed?: true;
  /** For a river the maps have no line for: its stretches by hand, source first. */
  noLine?: { name: string; type: "Unclassified" | "Type 1" | "Type 2" | "Type 3" | "Type 4" }[];
  /** Why part of the line has no rule. */
  bareNote?: string;
}

/** Pages that show the same river, so the same stretches. */
export const SAME_LINE: Record<string, string> = {
  "au-sable-below-mio": "au-sable-holy-waters",
  "au-sable-below-foote-dam": "au-sable-holy-waters",
  "manistee-below-tippy": "manistee-upper",
  "big-sable-below-hamlin": "big-sable-above-hamlin",
};

const WEIR_ABOVE = "Closed to fishing January 1 - March 31: From 300 feet upstream of DNR weir to Spencers Bridge.";
const VICTORIA = "Closed to fishing April 1 - June 10: Confluence with tailrace canal upstream to Victoria Dam, including tailrace canal.";
const PLATTE_WEIR = "Closed to fishing within 300 feet of DNR weir wherever weir is in place.";

export const NAMES: Record<string, RiverNames> = {
  "au-sable-holy-waters": {
    names: {
      "Type 1": "Upstream of Business Loop 75 (James Street) in Grayling",
      "Type 2": ["Business Loop 75 (James Street) in Grayling to Burton's Landing", "McKinley Bridge (Evans Road) to 4001 Bridge"],
      GR1: "Burton's Landing to Wakeley Bridge (the Holy Waters)",
      GR2: "Wakeley Bridge to McMasters Bridge",
      GR3: "Mio power line to McKinley Bridge (Evans Road)",
      "Type 4": ["McMasters Bridge to the Rainbow Bend power line", "Mio Dam to the Mio power line", "Alcona Dam to the South Branch River"],
      Unclassified: ["4001 Bridge to Alcona Pond", "South Branch River to Loud Dam Pond"],
      "Closed to fishing year round: Foote Dam to the downstream edge of the dam apron.": "Foote Dam to the end of the dam apron",
      "Type 3": "End of the Foote Dam apron to Lake Huron",
    },
  },
  "au-sable-north-branch": { names: { "Type 1": "Upstream of Sheep Ranch", GR4: "Sheep Ranch to the main Au Sable" } },
  "au-sable-south-branch": {
    names: { Unclassified: "Below Lake St. Helen", "Type 1": "Upstream of Chase Bridge", GR5: "Chase Bridge to Lower High Banks", GR6: "Lower High Banks to the main Au Sable" },
  },
  "manistee-upper": {
    // The layer leaves a mile untyped inside what the digest runs unbroken from CR 612 to M-72.
    as: { "Unclassified#0": "GR14" },
    names: {
      "Type 2": "Upstream of County Road 612",
      GR14: "County Road 612 to M-72",
      GR15: "M-72 to CCC Bridge (Sunset Trail Road)",
      "Type 4": ["CCC Bridge (Sunset Trail Road) to M-115", "Hodenpyl Dam to Red Bridge"],
      Unclassified: "Red Bridge to Tippy Dam Pond",
      "Type 3 - RBT1": "Tippy Dam to the railroad bridge below M-55",
    },
  },
  "little-manistee": {
    names: {
      "Type 1": "Upstream of Spencer's Bridge (North Peacock Trail)",
      [`GR13 / ${WEIR_ABOVE}`]: "Spencer's Bridge (North Peacock Trail) to Johnson's Bridge (Johnson Road)",
      [`Type 4 - RBT1 / ${WEIR_ABOVE}`]: "Johnson's Bridge (Johnson Road) to 300 feet above the DNR weir",
      "Closed to fishing year round within 300 feet of DNR weir.": "Within 300 feet of the DNR weir",
      "Type 4 - RBT1 / Closed to fishing September 1 - November 14 and January 1 - March 31: From 300 feet downstream of the DNR weir to the boundary with Manistee Lake (power line crossing downstream of Stronach Road Bridge).":
        "300 feet below the DNR weir to the power line below Stronach Road Bridge",
    },
  },
  pine: { names: { "Type 1": "East Branch to the Elm Flats access site", "Type 2": "Elm Flats access site to the Tippy Dam backwater", Unclassified: "Edge of the Tippy Dam backwater" } },
  boardman: {
    lakes: ["Boardman Lake"],
    names: {
      "Type 1": "The forks to Beitner Road",
      "Type 4": "Beitner Road to Lake Michigan",
      "Type 4 / Closed to fishing whenever weir is in place: Downstream side of Front Street Bridge to upstream side of pedestrian bridge.": "Front Street Bridge to the pedestrian bridge by the weir",
    },
  },
  jordan: { fold: ["Stevens Creek"], names: { "Type 1": "Upstream of Graves Crossing", "Type 4": "Graves Crossing to Lake Charlevoix" } },
  pigeon: {
    names: {
      "Type 1": "Upstream of Old Vanderbilt Road",
      "Type 2": "Old Vanderbilt Road to the Elk Hill Campground horse trail",
      GR20: "Elk Hill Campground horse trail to the Pine Grove Campground stairs",
      "Type 4": "Pine Grove Campground stairs to East Mullett Road",
    },
  },
  "sturgeon-lp": { names: { "Type 1": "Upstream of Afton Road (Webb Road)", "Type 4": "Afton Road (Webb Road) to Burt Lake" } },
  "black-lp": {
    names: {
      "Type 1": ["Upstream of Tin Shanty Bridge Road", "Town Corner Lake stairs to Tower Pond"],
      GR7: "Tin Shanty Bridge Road to the Town Corner Lake stairs",
      Unclassified: "Below Tower Dam, outside the lakes and the two spring closures",
      "Unclassified / Closed to fishing April 1 - June 15: Kleber Dam downstream to Red Bridge.": "Kleber Dam to Red Bridge",
      "Unclassified / Closed to fishing April 1 - May 14: Alverno Dam downstream to Mograin Bridge.": "Alverno Dam to Mograin Bridge",
    },
  },
  platte: {
    lakes: ["Long Lake", "Lake Dubonnet", "Lake Ann", "Mickey Lake", "Bronson Lake", "Mud Lake"],
    names: {
      "Type 1": "Upstream of the upper (hatchery) weir",
      [`Type 1 / ${PLATTE_WEIR}`]: "Within 300 feet above the upper (hatchery) weir",
      [`Type 1 - RBT1 / ${PLATTE_WEIR}`]: "Within 300 feet below the upper (hatchery) weir",
      "Type 1 - RBT1": "Hatchery weir to the US-31 bridge at Veteran's Park",
      "Type 4 - RBT1 / Closed to fishing from January 1 - March 31: US 31 bridge at Veteran's Park downstream to Platte Lake.": "US-31 bridge at Veteran's Park to Platte Lake",
      "Type 4 - RBT1": "Platte Lake to Lake Michigan",
      [`Type 4 - RBT1 / ${PLATTE_WEIR}`]: "Within 300 feet of the lower weir",
    },
  },
  betsie: {
    names: {
      Unclassified: "Between Duck and Green lakes, and below Green Lake",
      "Type 1": "Upstream of Kurick Road",
      "Type 4 - RBT1": "Kurick Road to M-22",
      "Type 4 - RBT1 / Closed to fishing August 1 - November 15: Within 300 feet upstream and downstream of lamprey barrier and fish passage facility.": "Within 300 feet of the lamprey barrier at Homestead Dam",
      "Closed to fishing August 1 - July 31: Within 100 feet upstream and downstream of lamprey barrier and fish passage facility.": "Within 100 feet of the lamprey barrier at Homestead Dam",
    },
  },
  rifle: {
    // The digest runs Type 3 all the way to Saginaw Bay. The layer drops it for the last six miles.
    as: { Unclassified: "Type 3" },
    names: { "Type 1": "Upstream of Sage Lake Road", "Type 3": "Sage Lake Road to Saginaw Bay" },
  },
  "pere-marquette": {
    names: {
      "Type 1": "The forks to M-37",
      GR18: "M-37 to Gleason's Landing",
      GR19: "Gleason's Landing to Rainbow Rapids",
      "Type 4 - RBT1": "Rainbow Rapids to Indian Bridge (Reek Road)",
      "Type 3 - RBT1": "Indian Bridge (Reek Road) to Old US-31",
    },
  },
  "muskegon-below-croton": {
    names: {
      "Denton Creek: Unclassified": "Denton Creek, above Houghton Lake",
      "Denton Creek: Unclassified / Closed to fishing March 23 - April 23: Lake James Dam downstream to Houghton Lake.": "Denton Creek, Lake James Dam to Houghton Lake",
      Unclassified: "Houghton Lake to US-10, and between the dam ponds",
      "Type 4": "US-10 to the River Bend Bluffs access site",
      "Type 3 - RBT20": "Croton Dam to M-120",
    },
  },
  "muskegon-big-rapids": {
    fold: true,
    // Channels of other streams in the river's lower marsh.
    as: { "Type 1": "" },
    names: { Unclassified: "Upstream of US-10, and between the dam ponds", "Type 4": "US-10 to the River Bend Bluffs access site", "Type 3 - RBT20": "Croton Dam to M-120" },
  },
  "big-sable-above-hamlin": {
    names: { "Type 1": "Upstream of the bridge about 5 miles northeast of Fountain", "Type 4": "That bridge, about 5 miles northeast of Fountain, to Hamlin Lake", "Type 3": "Hamlin Lake Dam to Lake Michigan" },
  },
  white: {
    fold: true,
    // Two half-mile side channels below Hesperia, inside what the digest runs unbroken to White Lake.
    as: { "Type 1#2": "Type 4", "Type 1#3": "Type 4" },
    names: { "Type 1": "Upstream of Hesperia Dam", "Type 4": "Hesperia Dam to White Lake (Business US-31 in Whitehall)" },
  },
  rogue: { names: { "Type 1": "The headwaters", "Type 4": "Below the headwaters to Rockford Dam", "Type 4 - RBT20": "Rockford Dam to the Grand River" } },
  "st-joseph-berrien-springs": {
    lakes: ["Lake Chapin"],
    names: { Unclassified: "Source to the Indiana line, outside the lakes and dam ponds", "Type 3": "Indiana line to Lake Michigan" },
    bareNote: "Most of it is in Indiana, where Michigan’s rules stop.",
  },
  kalamazoo: {
    names: {
      "South Branch Kalamazoo River: Unclassified": "South Branch, the rest of it",
      "South Branch Kalamazoo River: Type 1": "South Branch, about 5 miles west of Hanover",
      Unclassified: "Albion to Lake Allegan, outside the dam ponds",
      "Type 3": "Calkins Dam at Lake Allegan to US-31",
    },
  },
  dowagiac: {
    names: {
      Unclassified: "Headwater creek above Fish Lake",
      "Dowagiac Creek: Unclassified": "Dowagiac Creek, the rest of it",
      "Dowagiac Creek: Type 1": "Dowagiac Creek, upstream of McKenzie Street",
      "Dowagiac Creek: Type 2": "Dowagiac Creek, McKenzie Street to M-62",
      "Type 4": "Below the Dowagiac Drain, to the St. Joseph River",
    },
  },
  "huron-se": {
    names: {
      Unclassified: "Water with no trout type, outside the lakes and ponds",
      GR12: "50 yards below Proud Lake Dam to 100 yards below Wixom Road",
      "Type 1": "Below Wixom Road to Milford",
      "Type 4": "Belleville Lake Dam to Lake Erie",
    },
  },
  clinton: {
    names: {
      Unclassified: "Upstream of Yates Dam, outside the lakes",
      "Paint Creek: Type 1": "Paint Creek, Lake Orion to Gunn Road and Tienken Road to the Clinton",
      "Paint Creek: GR16": "Paint Creek, Gunn Road to Tienken Road",
      "Type 4": "Yates Dam to Lake St. Clair",
    },
  },
  "two-hearted": { names: { "West Branch Two Hearted River: Type 1": "The West Branch", "Type 1": "Foot of the West Branch to High Bridge (County Road 407)", "Type 4": "High Bridge (County Road 407) to Lake Superior" } },
  fox: {
    // The layer gives a mile of the river below the campground a creek's name and type.
    as: { "Hudson Creek: Type 1": "GR11" },
    names: { "Type 1": ["Upstream of the Fox River State Forest Campground", "Below M-28"], GR11: "Fox River State Forest Campground to M-28", Unclassified: "The lower river" },
  },
  escanaba: {
    fold: ["Clear Creek"],
    as: { "Type 1#0": "Middle Branch Escanaba River: Type 1" },
    lakes: ["Greenwood Reservoir", "Cataract Basin", "Boney Falls Dam"],
    names: { "Middle Branch Escanaba River: Type 1": "The Middle Branch and its headwaters", "Type 1": "Gwinn to Boney Falls Dam", GR10: "Boney Falls Dam to the mouth of Silver Creek", Unclassified: "The lower river, to Lake Michigan" },
  },
  ontonagon: {
    dnr: "Ontonagon River",
    as: { [`Unclassified / ${VICTORIA}`]: `West Branch Ontonagon River: Unclassified / ${VICTORIA}`, [`West Branch Ontonagon River: Type 1 / ${VICTORIA}`]: `West Branch Ontonagon River: Unclassified / ${VICTORIA}` },
    names: {
      "Slate River: Type 1": "Slate River, upper",
      "Slate River: Unclassified": "Slate River, lower",
      "Middle Branch Ontonagon River: Type 2": "Middle Branch, upstream of Agate Falls",
      "Middle Branch Ontonagon River: Type 3": "Middle Branch, Agate Falls to the main river",
      "East Branch Ontonagon River: Type 1": "East Branch, upstream of M-28",
      "East Branch Ontonagon River: Type 3": "East Branch, M-28 to the main river",
      "West Branch Ontonagon River: Unclassified": "West Branch, Lake Gogebic to Victoria Reservoir",
      [`West Branch Ontonagon River: Unclassified / ${VICTORIA}`]: "West Branch, Victoria Dam to the hydro tailrace",
      "West Branch Ontonagon River: Type 3": "West Branch, hydro tailrace to the main river",
      "Type 3": "The main river, to Lake Superior",
    },
  },
  "carp-mackinac": { names: { "Type 4": "Trout Lake to Lake Huron" } },
  chocolay: { fold: ["LeVasseur Creek"], names: { "Type 1": "Upstream of Big Creek", "Type 3": "Big Creek to Lake Superior" } },
  "presque-isle": {
    names: {
      "West Branch Presque Isle River: Type 1": "West Branch, the Type 1 water",
      "West Branch Presque Isle River: Unclassified": "West Branch, about 3 miles above the flooding",
      "Type 1": "The forks to Manabezho Falls",
      "Type 3": "Manabezho Falls to Lake Superior",
    },
  },
  "sturgeon-up": {
    // The digest runs Type 3 unbroken from Prickett Dam. The Portage River has brook trout rules in the digest that the layer lacks.
    as: { Unclassified: "Type 3", "Portage River: Unclassified": "" },
    names: {
      "Type 1": "Upstream of US-41",
      "Type 2": "US-41 to Prickett Dam",
      "Type 3 / Closed to fishing April 1 - June 30: Prickett Dam downstream to mouth of Clear Creek.": "Prickett Dam to the mouth of Clear Creek",
      "Type 3": "Clear Creek down to the Portage River",
    },
  },
  tahquamenon: { names: { "Type 1": "The upper river", Unclassified: "The rest of the river, to Lake Superior" } },
  anna: { names: { "Type 1": "Upstream of the railroad bridge", "Type 4": "Railroad bridge to Lake Superior" } },
  "salmon-trout": { names: { "Type 1": "Upstream of the Lower Falls", "Type 1 - BTRA STR / Closed to fishing August 15 - Friday before the last Saturday in April: From lower falls to mouth.": "Lower Falls to Lake Superior" } },
  "augusta-creek": { names: { "Type 4": "Little Gilkey and Fair lakes outlets to Knappen Mills Dam" } },
  "au-train-river": { names: { "Type 4": "Powerhouse below M-94 to Lake Superior" } },
  // The layer calls the last 6 miles, below where Sanborn Creek comes in, Sanborn Creek. One rule covers both.
  "baldwin-river": { fold: ["Sanborn Creek"] },
  // The layer has the last few hundred feet, below Lake Street Dam, as Type 1. The digest types it with the rest.
  "bear-river": { as: { "Type 1": "Type 4" }, names: { "Type 4": "Walloon Lake to the foot bridge north of Lake Street" } },
  // The digest types the whole river. The layer misses a mile and a half near Dryden.
  "belle-river": { as: { Unclassified: "Type 4" } },
  "black-river-gogebic": { names: { "Type 1": "Upstream of US-2", "Type 2": "US-2 to Rainbow Falls", "Type 3": "Rainbow Falls to Lake Superior" } },
  "blue-creek": { names: { "Type 4": "All but the very top of the creek" } },
  "boyne-river": { names: { "Type 1": "Upstream of the Boyne USA Dam", "Type 4": "Boyne USA Dam to Lake Charlevoix" } },
  "brevoort-river": { names: { "Type 1": "Upstream of Brevoort Lake", "Type 4": "Brevoort Lake to Lake Michigan" } },
  "brush-creek": { names: { "Type 1": "Upstream of 63rd Avenue", "Type 4": "63rd Avenue to the Paw Paw River" } },
  "buck-creek": { asListed: true, names: { "Type 4": "The main creek, to the Grand River", "Type 1": "The branch from Kentwood" } },
  "carp-river-marquette": { names: { "Type 2": "Deer Lake Dam to Morgan Creek", "Type 3 - RBT1": "Morgan Creek to Lake Superior" } },
  "cedar-river-menominee": { asListed: true, names: { "Type 1": "Upstream of Veterans Memorial Park Dam", "Type 4": "Veterans Memorial Park Dam to Lake Michigan" } },
  "cheboygan-river": { fold: true, names: { Unclassified: "Mullett Lake to Cheboygan Dam", "Type 3": "Cheboygan Dam to Lake Huron" } },
  "chippewa-river": { names: { Unclassified: "Upstream of the Lake Isabella outlet", "Type 3": "Lake Isabella outlet to the Tittabawassee River" } },
  "clam-river": { names: { Unclassified: "Cadillac to about Haring, and 2 miles near Falmouth", "Type 1": "The rest of the river" } },
  "coldwater-river": { asListed: true, names: { Unclassified: "Upstream of M-43", "Type 2": "M-43 to Freeport Road", "Type 4": "Freeport Road to the Thornapple River" } },
  "crockery-creek": { names: { "Type 1": "Upstream of Moore Road", "Type 4": "Moore Road to the Grand River" } },
  "days-river": { names: { Unclassified: "Upstream of M-35", "Type 4": "M-35 to Lake Michigan" } },
  "dowagiac-creek": { names: { Unclassified: "The rest of the creek", "Type 1": "Upstream of McKenzie Street", "Type 2": "McKenzie Street to M-62" } },
  "driggs-river": { fold: ["Ross Creek"], names: { "Type 1": "The upper river", Unclassified: "The lower river, to the Manistique" } },
  "east-branch-au-gres-river": {
    names: {
      "Type 1": "Upstream of M-55",
      "Type 3": "Below M-55, outside the winter closure",
      "Type 3 / Closed to fishing December 1 - Friday before last Saturday in April: Between DNR lamprey weir and Legget Road.": "Between Legget Road and the DNR lamprey weir",
    },
  },
  "east-branch-paw-paw-river": { names: { "Type 1": "Source to Paw Paw" } },
  "east-branch-whitefish-river": { names: { "Type 1": "Upstream of 38th Road", "Type 4 - RBT1": "38th Road to the main Whitefish" } },
  "west-branch-whitefish-river": { asListed: true, names: { "Type 1": "Upstream of 38th Road", "Type 4 - RBT1": "38th Road to the main Whitefish" } },
  "falls-river": { names: { "Type 1": "Upstream of US-41", "Type 3": "US-41 to Lake Superior" } },
  "fish-creek": { names: { "Type 1": "Upstream of Sidney Road", "Type 4": "Sidney Road to the Maple River" } },
  // The digest types it unbroken from the truck trail down. The layer leaves gaps where the river braids.
  "ford-river": { as: { Unclassified: "Type 4" }, names: { "Type 1": "Upstream of Northland Truck Trail", "Type 4": "Northland Truck Trail to Lake Michigan" } },
  "galien-river": { asListed: true, names: { Unclassified: "A mile at the top, and channels by the harbor", "Type 4": "The rest of the river, to Lake Michigan" } },
  "grand-lansing-lyons": {
    fold: true,
    // Creek lines through the bayous near Spring Lake, not the Grand.
    as: { "Type 1": "" },
    names: { Unclassified: "The whole river, outside the dam ponds" },
  },
  "gun-river": { names: { Unclassified: "Upstream of 122nd Avenue, and below US-131", "Type 4": "122nd Avenue to US-131" } },
  "high-bank-creek": { names: { Unclassified: "The upper creek", "Type 1": "The lower creek" } },
  "indian-river": { as: { "Unclassified#0": "", "Unclassified#1": "" }, names: { "Type 1": "Upstream of Indian Lake", Unclassified: "Indian Lake to the Manistique River" } },
  "kearsley-creek": { names: { "Type 1": "Upstream of Goodrich", Unclassified: "Goodrich to the Flint River" } },
  "manistique-river": { fold: true, names: { Unclassified: "Upstream of the Papermill Dam", "Type 4": "Papermill Dam to Lake Michigan" } },
  "middle-branch-river": { names: { "Type 1": "All but the stretch at Marion", Unclassified: "About two and a half miles at Marion" } },
  "north-branch-crockery-creek": { names: { "Type 1": "Upstream of Kenowa Avenue", "Type 4": "Kenowa Avenue to Crockery Creek at Ravenna" } },
  "north-branch-pentwater-river": { names: { "Type 1": "Upstream of Oceana Drive", "Type 4": "Oceana Drive to the main Pentwater" } },
  "pentwater-river": { names: { "Type 4": "Hart Dam to Pentwater Lake (Longbridge Road)" } },
  "nottawa-creek": { names: { "Type 4": "The upper creek, in Calhoun County", Unclassified: "The lower creek, below Athens" } },
  "ocqueoc-river": { names: { Unclassified: "Upstream of Barnhart Lake", "Type 4": "Barnhart Lake to Lake Huron" } },
  "paw-paw-river": { fold: true, names: { Unclassified: "The whole river on this map" } },
  // The digest types both of these Thumb rivers whole.
  "pigeon-river-huron": { as: { Unclassified: "Type 3" } },
  "pinnebog-river": { fold: true, as: { Unclassified: "Type 3" } },
  "pine-creek": { names: { "Type 4": "Upstream of 101st Avenue", Unclassified: "Below 101st Avenue" } },
  "pine-river-isabella": { fold: ["Honeyoey Creek"], names: { "Type 1": "The upper river, to about Riverdale", Unclassified: "Riverdale to the Chippewa River" } },
  "portage-creek": { names: { "Type 1": "The headwater forks", "Type 4": "Headwaters to Kilgore Road", Unclassified: "Kilgore Road to the Kalamazoo River" } },
  // The digest runs Type 4 unbroken from US-131.
  "rabbit-river": { as: { Unclassified: "Type 4" }, names: { "Type 1": "Upstream of US-131", "Type 4": "US-131 to the Kalamazoo River" } },
  "south-branch-paw-paw-river": { names: { "Type 4": "Upstream of the railroad bridge below I-94", Unclassified: "Maple Lake to the Paw Paw River" } },
  "south-branch-tobacco-river": { names: { "Type 1": "Upstream of Clare", Unclassified: "Clare to Ross Lake at Beaverton" } },
  "st-joseph-maumee": { names: { "Type 1": "About 3 miles around Pittsford", Unclassified: "The rest of the river, to the Ohio line" } },
  "sturgeon-river-delta": {
    as: { "Unclassified#2": "Type 4" },
    names: { Unclassified: "The headwaters, and about 4 miles farther down", "Type 1": "The rest of the river above County Road 442", "Type 4": "County Road 442 to Lake Michigan" },
  },
  "swan-creek": { names: { Unclassified: "Upstream of 109th Avenue", "Type 4": "109th Avenue to the Kalamazoo River" } },
  "teaspoon-creek": { names: { "Type 1": "Most of the creek", Unclassified: "About 2 miles of channel at the lower end" } },
  "thunder-bay-river": {
    fold: ["Sucker Creek"],
    names: { "Type 1": "Upstream of Atlanta", "Type 4": "Atlanta Dam to Sucker Creek", Unclassified: "Sucker Creek to Ninth Street Dam, outside the ponds", "Type 3": "Ninth Street Dam to Lake Huron" },
  },
  "rapid-river-kalkaska": { names: { "Type 1": "Upstream of Antrim (Rugg) Pond", "Type 4": "Antrim (Rugg) Pond to the Torch River" } },
  "paint-river": {
    names: {
      "South Branch Paint River: Type 1": "South Branch, upstream of Cooks Run",
      "South Branch Paint River: GR17": "South Branch, Cooks Run to the North Branch",
      "Type 1": "The first mile below the forks",
      Unclassified: "The rest of the main river, outside the dam ponds",
    },
  },
  "menominee-river": { names: { "Non Designated - MWBS": "Above the first dam", "Non Designated - MWBS, all year": "The first dam to Lake Michigan" } },
  // Great Lake connecting water, which the stream layer refers to the guide. Two side channels carry a stray inland rule.
  "st-marys-rapids": { as: { Unclassified: "", "Frechette Creek: Unclassified": "" } },
  "blind-sucker": {
    noLine: [
      { name: "Upstream of the Blind Sucker Flooding Dam", type: "Unclassified" },
      { name: "Blind Sucker Flooding Dam to Lake Superior", type: "Type 4" },
    ],
  },
  "curtis-creek": { noLine: [{ name: "The whole creek and its tributaries", type: "Type 2" }] },
  "yellow-dog": {
    lakes: ["Lake Independence", "Bulldog Lake", "Island Lake"],
    names: { "Type 1": "The Yellow Dog, to Lake Independence", "Iron River: Type 4 - BTRA": "Iron River, Lake Independence Dam to Lake Superior" },
  },
  "brule-river": {
    // Below US-2 the layer and the digest disagree, so all of it is one stretch that says to check.
    as: { "Type 1 - MWBO": "Non Designated - MWBS / No fishing is allowed during the closed season." },
    names: { "Type 1 - MWBS": "Upstream of the US-2 bridge", "Non Designated - MWBS / No fishing is allowed during the closed season.": "US-2 bridge to the Menominee River" },
  },
  "fence-river": {
    names: { "West Branch Fence River: Unclassified": "West Branch, the upper part", "West Branch Fence River: Type 1": "West Branch, the last 2 miles", "Type 1": "The forks to the last mile", Unclassified: "The last mile" },
  },
  "maple-river": { dnr: "Maple River", as: { Unclassified: "" }, names: { "Type 4": "Woodland Road to Burt Lake" } },
  "bear-creek-manistee": { names: { "Type 1": "Upstream of County Road 600", "Type 3 - RBT1": "County Road 600 to the Manistee River" } },
  "hunt-creek": { names: { "Research Area - Closed to All Fishing": "The DNR research area, above the Section Z bulkhead", "Type 1": "Below the Section Z bulkhead" } },
  "rock-river": {
    names: {
      "Type 1": "Upstream of the railroad bridge",
      "Type 4": "Railroad bridge to Lake Superior",
      "Type 4 / Closed to fishing April 1 - June 30: Between dam and downstream most foot bridge from M-28.": "The dam to the lowest foot bridge below M-28",
    },
    asListed: true,
  },
  "sucker-river": { names: { "Type 1": "Upstream of the old Grand Marais-Seney Road bridge", "Type 4": "Old Grand Marais-Seney Road bridge to Lake Superior" } },
  "cedar-river-gladwin": { names: { "Type 1": "The forks to about 5 miles above Gladwin", Unclassified: "The lower river, to Ross Lake" } },
  "pine-river-chippewa": { names: { "Type 1": "Upstream of H-40", "Type 4": "H-40 to Lake Huron" } },
};
