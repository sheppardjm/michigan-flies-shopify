# Sources, and what each one can show

| Source | Shows | Does not show |
|---|---|---|
| DNR Fish Stocking Database, 1979 to present | What was planted, where, when, which strain | Whether it survived. Michigan, Skamania, Chambers Creek, Little Manistee and Ganaraska rainbows are steelhead. Private plants are marked and often tiny. Tribal and federal plants are real stocking programs, but `build-stocked-streams.ts` counts only "State Plant", so generated pages miss them. Read the site name: "St. Marys" browns went into a kids' fishing pond |
| DNR Better Fishing Waters | Fish the DNR recommends a water for, current page | Season, abundance, or which side of a dam unless it says. A fish not listed may still be there |
| DNR Trout Trails (310 access points) | What DNR biologists say lives at that spot, often with size, season and whether it is wild. The strongest single source here | Rivers it skips. The species boxes hold errors (lake trout in Augusta Creek), so read the description. Listed 2015 and later |
| DNR Fish Atlas (map service layer 0) | A dated survey that caught the fish at a point | Anything after about 2001; most stream records are from the 1920s, 1950s and 1960s. "Rainbow trout" includes steelhead |
| DNR Blue Ribbon Trout Streams (layer 2) | Streams the DNR rated for wild trout, wading and fly casting | Current status: the DNR retired the list and keeps it for history |
| DNR trout regulation layer | Stream type, seasons, flies-only and lures-only reaches | Who lives there |
| DNR weekly fishing reports (GovDelivery) | Anglers' catches by river, dated. The best source for fish that run up unplanted | Counts. "Salmon" is often not named by kind, and few reports name flies |

The script reads all but the weekly reports, which `bulletin` reads. Not covered by the script, and worth searching for a shortlisted river:

- DNR Status of the Fishery reports, indexed by water at `www.dnr.state.mi.us/PUBLICATIONS/PDFS/IFR/ifrlibra/Status/SFRR_Waterbody.html`, plus Fisheries Reports and river assessments. PDFs under `www2.dnr.state.mi.us/PUBLICATIONS/PDFS/DNRFishLibrary/` fetch with curl and read with `pdftotext -layout`.
- State (EGLE, formerly DEQ) watershed monitoring reports: temperature, habitat and insect ratings by site.
- USGS site pages for flow; watershed councils and conservation districts for dams and restoration.

## Fetching

- michigan.gov refuses WebFetch but accepts curl with a browser User-Agent.
- Weekly reports are at `content.govdelivery.com/accounts/MIDNR/bulletins/ID`. The last 52 are in full in the feed `content.govdelivery.com/accounts/MIDNR/widgets/MIDNR_WIDGET_2.rss`: download it once and search it for every river. For older ones, search the web for ids and read the bulletin itself. Reports are grouped by port, so check which Carp or Pine River is meant.
- `hydro.nationalmap.gov` often times out. `FROM_DNR` in `scripts/build-river-maps.ts` draws from DNR lines instead.
- Never put the owner's name, email or trip details in a request or in the repo.
