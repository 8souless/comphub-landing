Type: grilling
Status: resolved
Blocked by: 01

# Original AI-generated map art, or seek an Activision licence for the real maps?

## Question

The rights research recommends original art only: the scraped files in `assets/maps/` should not be shown, or used as AI references, without a written Activision licence. Decide:

- Original art: AI-generated maps inspired by the written descriptions (Hajin's South Korean city, farmland, rivers and mountains; Rebirth Island's coastal prison; Zodiac's drone facility), shown under the real map names in text. Or wait on a licence request to Activision.
- If original art: how close a likeness counts as "inspired by" rather than "a copy" (layout, landmarks, colour), and whether the scraped files may still be used privately as mood reference by a human.
- What happens to `assets/maps/` (keep it out of the build, or delete it).
- The disclaimer wording and where it goes.

## Answer

Decided by the user, 2026-11-19: **original art, made to feel really close to the real maps.**

- Every map visual is original AI-generated art (Higgsfield/Kling). Closeness comes from **detailed written prompts**: each map's terrain, architecture, palette, time of day, and its types of landmark (Hajin's skyscraper core, river, farmland, airbase, stadium and mountains; Rebirth's prison block, coastline and harbour; Zodiac's drone factory, rail lines and rooftops). A fan should recognise the map at a glance.
- The line it doesn't cross: no official image is uploaded to an AI tool as a reference, plate or img2img input, and no top-down layout is traced. A human may study `assets/maps/` to write better prompts and to judge the likeness, but those files never ship in the build.
- Risk accepted knowingly: the closer the likeness, the nearer it gets to a derivative work. The research ([map-imagery-rights](../research/map-imagery-rights.md)) recommends a lawyer's look before launch.
- The footer carries the non-affiliation disclaimer drafted in that research. Its exact placement is settled with the footer copy in [ticket 04](04-section-list-and-copy.md).
