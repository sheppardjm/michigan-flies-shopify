# Sources, and what each one can show

| Source | Shows | Does not show |
|---|---|---|
| DNR Fish Stocking Database, 1979 to present | What was planted, where, when, which strain | Whether it survived. Michigan, Skamania, Chambers Creek, Little Manistee and Ganaraska rainbows are steelhead. Private plants are marked and often tiny |
| DNR Better Fishing Waters | Fish the DNR recommends a water for, current page | Season, abundance, or which side of a dam unless it says. A fish not listed may still be there |
| DNR Fish Atlas (map service layer 0) | A dated survey that caught the fish at a point | Anything after about 2001; most stream records are from the 1920s, 1950s and 1960s. "Rainbow trout" includes steelhead |
| DNR Blue Ribbon Trout Streams (layer 2) | Streams the DNR rated for wild trout, wading and fly casting | Current status: the DNR retired the list and keeps it for history |
| DNR trout regulation layer | Stream type, seasons, flies-only and lures-only reaches | Who lives there |
| DNR weekly fishing reports (GovDelivery) | Anglers' catches by river, dated. The best source for fish that run up unplanted | Counts. "Salmon" is often not named by kind, and few reports name flies |

The script reads the first five and `bulletin` reads the sixth. Not covered by the script, and worth searching for a shortlisted river:

- DNR Status of the Fishery reports, Fisheries Reports and river assessments. PDFs under `www2.dnr.state.mi.us/PUBLICATIONS/PDFS/DNRFishLibrary/` fetch with curl and read with `pdftotext -layout`.
- State (EGLE, formerly DEQ) watershed monitoring reports: temperature, habitat and insect ratings by site.
- USGS site pages for flow; watershed councils and conservation districts for dams and restoration.

## Fetching

- michigan.gov refuses WebFetch but accepts curl with a browser User-Agent.
- Weekly reports are at `content.govdelivery.com/accounts/MIDNR/bulletins/ID`. There is no index: find ids with a search such as `DNR weekly fishing report "Elk River"`. A search summary often mixes up rivers, so read the bulletin.
- `hydro.nationalmap.gov` often times out. `FROM_DNR` in `scripts/build-river-maps.ts` draws from DNR lines instead.
- Never put the owner's name, email or trip details in a request or in the repo.
