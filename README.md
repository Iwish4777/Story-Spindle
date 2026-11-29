# Story Spindle — Weave the threads of your story

**Story Spindle** is a browser-based, entirely AI-free workspace for developing and writing a novel. This themed release incorporates the supplied vintage spinning-wheel banner and complements it with parchment, warm walnut, bronze, and ink-inspired colors.

The app includes plot planning, character profiles, a worldbuilding encyclopedia, story ending, themes, chapter outlines, a manuscript editor, a word parking lot, a Strings inspiration notebook with rule-based pairing suggestions, a Story Trees visual connection explorer, Mood Boards, an illustrated Map Studio, daily writing/activity tracking, customizable goals, guided exercises, and rule-based continuity checks. It uses plain HTML, CSS, and JavaScript: **no AI, machine learning, third-party scripts, trackers, or accounts**. The optional Openverse image search and images selected from it use the internet; other features work locally.

## Home-screen and app icons

Story Spindle's home-screen icon uses the **user's own custom artwork** from `assets/spindle-mark.PNG`. The root `apple-touch-icon.png` is an exact copy of those image bytes, not the earlier generic `spindle-mark.svg` drawing. The web manifest and browser favicon also reference the user's custom artwork. For compatibility, this copy preserves the original source image dimensions rather than resizing it; iOS may scale or crop it within a home-screen tile. The original custom image remains used for in-app branding.

The custom icon is linked from `index.html` with an Apple touch icon declaration and cache-busted URLs. Both the icon and manifest paths are relative so they work on GitHub Pages project sites under a repository subdirectory. The web manifest uses standalone display mode.

**Refreshing an existing iPhone home-screen icon:** Safari may keep the old letter tile even after the website changes. First, **export your current novel backup inside Spindle**, ideally save it to Files/iCloud. Then open the updated website directly in Safari and use Share → Add to Home Screen to create a fresh icon. Only after confirming your writing remains accessible should you consider removing the old shortcut. Removing a standalone web app may erase its own isolated browser storage, so keeping a backup is essential. If a newly installed icon has no novel data, import your JSON backup in **Project & backup**.

## Open the app

1. Unzip `story-spindle-themed-build.zip`.
2. Open `index.html` in a modern desktop browser.
3. If the browser restricts saved data on `file://` URLs, serve the folder locally instead:

   ```bash
   cd story-spindle
   python3 -m http.server 8000
   ```

   Then visit `http://localhost:8000`.

You can deploy the same files to GitHub Pages or another static host. No build process is required. The banner and spinning-wheel mark are included; you don't need to add image files manually.

## User guide (built into the app)

A small **? Help** button sits beside Back up in the top bar, available on every Spindle screen. It opens a **searchable, plain-language Help & User Guide** overlay without changing the active novel or tab. The guide includes 19 topics on starting a novel, planning, manuscript editing, Story Trees, Mood Boards, Map Studio, goals, continuity, backups, importing, image licenses and troubleshooting.

- Search the guide, browse grouped topics, or use an **Open section** button to navigate to the related tool.
- On phones, the guide topic list becomes a compact horizontally scrolling strip, leaving room for instructions.
- The guide also offers **↓ Guide** to download a Markdown copy for reference outside the app. The same text is available as `USER-GUIDE.md` in the repository.
- Press Escape, tap **Back to Spindle**, tap the close button, or tap outside the guide to dismiss it; your current writing remains in place.
- The footer also includes a discreet **User Guide** link.

Guide search and rendering are local and entirely AI-free. No sign-in or network connection is needed to read help. The guide is implemented in `spindle-help.js`, loaded before `app.js`.

## Navigation and the at-a-glance dashboard

The story section tabs sit in a fixed **bottom navigation bar** on desktop and mobile. **Overview** stays pinned on the left, and other tabs can be accessed by horizontally swiping or scrolling the bottom row. The current tab is highlighted. Project switching, new novels and Back up remain in the top bar.

On the Overview page, the banner is followed immediately by six summary statistics: manuscript words, chapters planned, characters tracked, words added today, worldbuilding entries, and mood boards/maps. **More writing progress** expands to reveal weekly activity, writing milestones and goals. The quick links to creative tools remain below the dashboard.

## The design

- `assets/story-spindle-banner.jpg`: the **original banner you supplied**, included as the dashboard's full-width visual (with no text overlay or forced crop).
- `assets/spindle-mark.PNG`: your custom Story Spindle PNG icon used for the sidebar, browser favicon, and Apple touch icon.
- `styles.css`: parchment backgrounds, walnut sidebar, bronze accents, high-contrast writing controls, and layouts for desktop/mobile.
- Body and writing fonts use locally installed system fonts, not web font services.

To change the banner later, replace `assets/story-spindle-banner.jpg` with another image at the same filename. A replacement with a similar 16:9 aspect ratio will work best.

## Saving and backups — important

Story Spindle currently saves automatically into **this browser's `localStorage`**, not to a cloud service. Download JSON backups frequently using **Back up** or **Project & backup**; a browser can clear site data or evict storage.

- The browser storage key remains `story-studio.v1` from the initial Story Studio build, deliberately unchanged so upgrading the design on the **same website address/origin** can retain existing work.
- Browser storage is scoped to the page's origin: opening a differently located file, changing hostnames, switching browsers, or moving between computers may not show the old projects. Use **Import a project** with a downloaded JSON backup when needed.
- Backup files from the previous Story Studio version remain compatible. The backup's internal format identifier is intentionally unchanged.
- Manuscript export downloads all drafted chapters as a `.txt` file.

This is a functional prototype, not a production-hardened manuscript storage system. Keep independent copies of anything you value.

## Writing tools added in November 2026

- **Live manuscript word counts:** Each chapter's count is displayed in the chapter outline and Writing desk. The Writing desk shows the overall manuscript total, updating as you type; Overview also shows the total. Only chapter `manuscript` fields are counted. Chapter titles, plot/outline notes, and any future separately stored table of contents or other front matter do not enter the total. If you manually type a heading or table of contents into a chapter manuscript box, it counts as manuscript text because the app cannot reliably guess the author's intent.
- **Word parking lot:** Each novel has a separate list of intriguing words or short expressions with definition and notes. The app counts exact case-insensitive matches in drafted manuscript text to help you find where a word has been used, but does not judge whether a use was intentional.
- **Strings:** Store brief snippets, freeform notes, and comma-separated tags. Manually link any two Strings and record connection notes. The "Possible pairings" section surfaces common tags and significant words; "Unexpected pairing" gives you unlinked, non-overlapping snippets to consider. No semantic inference, AI, or text generation is involved.
- All three features are per-project and included in local autosave and JSON backup/import. Previously saved projects are upgraded in place when loaded, preserving old sections and content.

## Mood Boards — visual inspiration for your story

Open **Mood Boards** to create multiple visual collages for a novel, specific characters, chapters, scenes, settings or anything else. Each board can be linked to a planning entry. Choose from 14 predefined gradient backgrounds, solid colors, or an uploaded background picture. Add movable/resizable photos, text blocks, and fabric-style swatches. Customize text using 17 locally installed/fallback system fonts plus font size, color, bold, italic, underline, shadow, outline color/weight, alignment and rotation. Swatches have colors and patterns including linen, woven, denim, stripes, plaid, dots, speckled, herringbone and floral designs.

- Drag elements to reposition; drag the selected layer's lower-right handle to resize. Position, width, height, rotation and styling controls also provide a numerical alternative.
- Add photos from your device (PNG, JPEG or WebP) or optionally search **Openverse**. The search uses its anonymous, free image API, and requires an internet connection. CC0-only is the default search filter; all Creative Commons results are another option. No paid API credentials or AI are used.
- The creator, source, and license metadata of Openverse images is recorded. Download **image credits** alongside the board PNG for attribution/reference. You are responsible for checking the linked license, particularly before commercial use or publishing. Some licenses require attribution or sharing adaptations under the same license. A generated PNG does not embed the license notice.
- Files uploaded from your device are converted to **compressed JPEG** (PNG transparency is flattened on white) and embedded in the saved project, so they are included in normal JSON backups. Images over 15 MB source size are rejected, and there is a conservative approximate 3.6 MB project JSON limit to reduce browser storage errors. Browsers may have lower limits or may clear site storage; the app checks for a failed save and rolls back failed uploads.
- Openverse images are referenced by their remote HTTPS URLs and must be loaded online. Some hosts may block embedding or cross-origin PNG export: download a properly licensed copy to your device and upload it if needed, or use your own image.
- **PNG export** creates a flattened copy of a collage; the editable board remains saved in the project.

## Map Studio — illustrated parchment maps

Open **Map Studio** to create multiple editable illustrated maps for a story. Choose an aged-paper backdrop, insert landform and water-area presets (island, continent, peninsula, lake, small islands, canyon), draw closed regions freehand, or tap polygon vertices and use **Finish polygon**. You can draw lines representing rivers, roads, trails, political borders, and travel routes, plus add place-name labels.

- Each *closed region* automatically gets a decorative biome fill. Start with plains, then choose up to three terrain types and their **relative ratio weights** using sliders. The painter draws deterministic colored patches and icons in the region for ocean, lake, dunes, rocky desert, tundra, snow, rocky/forested/arctic mountains, canyons, beaches, forests, tropical, grassland, savanna, wetlands and volcanic features.
- Select an element to move it; use Enlarge or Shrink for region shapes. Choose from several parchment backgrounds. Export an **SVG** or **PNG** map. SVG remains vector and can be opened in other vector drawing applications.
- All maps save with the novel in browser storage and JSON backups. The drawing tools run locally without AI, map services, GIS, or third-party scripts.

**Important limitation:** The map painter fills *closed regions*, including a freehand loop automatically closed on release. It does not infer an enclosed polygon from unrelated overlapping lines, detect geographic elevation, or automatically decide which biome belongs in each region. Those would be additional features rather than an unadvertised approximation.

### Editable map shapes and full-screen mode

Select any preset region, manually traced polygon, freehand region, road, river, trail, border, or other drawn line with the **Select / move** tool.

- **Round handles** are editable vertices. Drag them to reshape coastlines, mountains, lakes, roads, rivers, or political borders.
- **Square corner handles** resize the selected region or line. Place-name labels have a square handle for changing font size. The original Enlarge / Shrink buttons remain available.
- Open the **Selected feature** panel to choose a vertex numerically, edit its X/Y position, or choose **Add point** and tap the selected feature to insert a new edge point. Use **Remove selected point** to delete one. Closed regions keep at least three vertices; lines keep at least two.
- **Fewer points** simplifies dense hand-drawn shapes. Every region also has a **Smooth outline** checkbox. The Continent preset now starts with a smoother curved outline and 36 editable points rather than the older irregular 24-point polygon.
- Tap **Full screen** to expand the editing workspace to the browser viewport. The **Tools** and **Details** panels open only when needed, floating above the canvas and closing independently. Tap **Exit full screen** or press Escape to return to the normal app layout. iOS may still display its device status bars; this is a full-viewport editor rather than a native iOS fullscreen API.
- When building a polygon, a **Finish region** button appears on the map after three points so the tools panel can stay closed. Drawing a line, region or label automatically switches to Select mode, showing its editing controls.
- Maps continue saving automatically in the active novel and remain included in JSON backups. All drawing and automatic terrain fills are AI-free.

## Story Trees — visual story connections

**Story Trees** is a new app tab that automatically visualizes existing project structures as a network.

- **Story elements:** Main and supporting characters, chapter outlines, plot events, knowledge milestones/revelations, worldbuilding entries, themes, saved Strings, and a story ending when present.
- **Automatic edges:** Chapter character assignments, recorded first appearances, plot-to-chapter assignments, revelation-to-character and revelation-to-chapter links, facts used in chapters, and saved String connections.
- **Literal matching:** Worldbuilding entry names in a chapter's *location* field; theme names in a chapter's *theme/purpose* field; and character names in other characters' *relationship notes*. These are labeled as text matches or mentions, not as confirmed story relationships.
- **Manual edges:** Create a link between any two entries with a relationship label and notes. The dashed edges are saved in `storyTreeLinks` and included in local storage and JSON exports/imports.
- **Explore:** Click or keyboard-select an SVG node to focus on its direct connections. Filter by section, jump to a source editing section, or view the entire network. A broad overview displays at most 72 entries to maintain readability; the focus menu can reach entries beyond the preview limit.
- **AI-free:** All nodes and automatic links come from explicitly saved fields and deterministic text matching. The app does not attempt to understand full manuscript prose or infer implicit meaning or relationships.

The diagram updates when you open it after editing story details. Deleting an underlying entry hides its old graph connections; a manual connection to a deleted entry is left in the connection list, labeled as a deleted entry, so it can be removed deliberately.

## Progress dashboard and writing goals

The homepage includes a dedicated manuscript word-count card, word/milestone progress, chapters with writing started, today's words added and tracked minutes, seven-day activity, consecutive-day streak, and a quick view of goals. Word-count badges on the Writing page sit at the bottom-right of the chapter editor with chapter, total manuscript, and character counts.

Use **Goals** for built-in daily word targets (250/500/1000 words), writing-time targets (15/30/60 minutes), and creative milestones such as finishing a scene, improving dialogue, or planning a chapter. You can create a custom **daily word**, **daily time**, or **manual completion** goal. Daily goals refresh based on your device's local date; individual milestone goals stay checked when completed.

- **Daily words added** is measured from positive whole-word changes to chapter manuscript fields in the current browser. It's not a historical word-count delta: deleting and retyping words may increase the activity count. Word counts in the manuscript themselves always reflect the actual current text.
- **Writing time** is recorded only while the writer manually starts a timer and the browser tab is visible. The timer pauses if the tab is hidden, on closing the browser, or when switching novels. It may count pauses when the tab is visible because it cannot determine whether the writer is actively composing. Timed sessions are saved locally; automatically recorded time is rounded down to full minutes for display; the minute-based goal can complete as soon as its full target duration is reached. If a browser closes unexpectedly, up to a few seconds of unsaved timer time may be lost.
- Activity history starts with this feature; **no past sessions are guessed**, and no cloud analytics or third-party tracking occurs. Use JSON backups to preserve goals and activity. As with the rest of Story Spindle, switching browsers or clearing site data can lose local progress.

## What the AI-free continuity checker checks

- Chapter sequence and numeric story-day ordering, with flashback exceptions.
- Character appearances tagged earlier than their recorded introduction.
- Manually tracked knowledge milestones referenced before they are learned.
- User-defined watched phrases in manuscript text.
- Simple possible eye/hair-color mismatches in sentences mentioning a character.

It cannot reliably interpret unrestricted prose. Every result is a **possible** issue for the author to review; it may miss contradictions or flag descriptions of another character. No generated text or AI analysis is used.

## Files

- `index.html` — app shell
- `app.js` — data, screens, guided exercises, rule-based checks, saves, imports, exports
- `spindle-features.js` — Word parking lot, Strings, and deterministic pairing suggestions
- `spindle-progress.js` — Daily writing activity, manual timers, milestones, goal presets, and progress dashboard
- `spindle-trees.js` — Visual relationship map, deterministic auto-links, and saved custom connections
- `spindle-mood.js` — Collage boards, fabric swatches, uploaded photos and opt-in Openverse search
- `spindle-maps.js` — Terrain-filled parchment maps, freehand drawing and vector export
- `styles.css` — responsive design
- `assets/story-spindle-banner.jpg` — supplied banner
- `assets/spindle-mark.PNG` — user-supplied PNG brand icon

## Future improvements

A more resilient local storage system, versioned backups/undo, optional offline PWA installation, accessibility testing, structured world-rule checks, and timeline visualization would all be good next steps—without adding AI.


## Fiction and nonfiction workspaces

Use + beside the project selector, choose Fiction or Nonfiction, then name your book. Existing projects remain fiction; their original data and navigation are retained. Switching projects changes the bottom tabs. Nonfiction adds Book plan, early Chapter outlines, References, Research notes, Permissions, Front & back matter and Review. Writing, goals, strings, word parking lot, mood boards and local backups remain available. The review tool flags incomplete metadata and open research questions; it does not verify facts. Draft front/back matter is included in the nonfiction plain-text manuscript export; references export separately.

### Zotero (optional, no paid service required by Spindle)

Export a collection as CSL JSON from Zotero, then use References → Import Zotero / CSL JSON. Export CSL JSON from Spindle and import into Zotero to generate a final bibliography in your chosen citation style. The working plain-text reference list is not a full citation-style processor. You may also use Import from Zotero online with your numeric Zotero user ID, optional collection key and (for private libraries) an appropriately scoped read-only API key. The key is not persisted by Spindle; it is sent only to Zotero. This is a one-way snapshot import, not automatic sync. Review imported metadata and citations. Local file transfer works offline; online import requires internet and Zotero access. Back up all projects before updating.


## Bulk outline import and Word page templates

Both workspaces have a Paste full outline button in Chapter outlines. Paste top-level numbered chapter headings, explicit Chapter headings, or Markdown # / ## headings; indent subordinate numbered lists. Choose a heading mode, preview parsed chapters and any unassigned text, and append only after confirmation. Existing drafts are never replaced. Labels such as Theme:, Outcome:, Evidence:, and Where it Started: populate recognized fields where applicable; original detail is preserved in outline notes or the original imported outline field.

Word templates (also accessible from Project & backup) generates editable .docx documents entirely in the browser: general manuscript, APA 7 student/professional, MLA 9, and Chicago/Turabian notes-bibliography or author-date starting layouts. Choose title/first page, TOC, chapter, reference page, preface, introduction, appendix, copyright, abstract, acknowledgments or complete starter with your current project content. Word can update the TOC after headings are in place. Final publisher-specific layout and citation formatting require review; use Zotero for properly styled citations. No upload or subscription is required.


### Scientific paper templates

Word templates now includes generic IMRaD, Vancouver/ICMJE, AMA 11, all three CSE 9 citation systems, ACS numbered and author-date, IEEE draft, and generic Harvard. These are single-column editable draft layouts, not publisher-approved final templates. Select Scientific paper – full IMRaD starter to get title/author affiliations, abstract, keywords, introduction, methods, results, discussion, conclusion, acknowledgments, declarations (funding, conflicts, ethics, data/code availability, contributions and registration), references, figure legends, table notes and supplementary material. Existing draft chapters with matching section names are reused; other drafted chapters are retained as additional sections. Individual research pages can also be exported. References may be supplied as exact citation text or working metadata; Spindle does not infer in-text citation order or implement a citation-style processor. Use Zotero and journal instructions for final formatting, and the official IEEE template for required publication layouts. Everything is generated locally.


## Rich writing and Word / PDF export

Writing now has a local rich-text editor in both project types. Select text and use the toolbar for bold, italic, underline, strike, subscript, superscript, headings, alignment, block quotations, lists, footnotes, captions, editable tables, images, symbols, citation text, page breaks and undo/redo. Double-click a footnote marker to edit/delete it. Small PNG/JPEG images (up to 1.5 MB each) are embedded in browser data; backup frequently and watch available storage. Pasted content is plain text for safety; the editor preserves its own supported formatting. Existing plain-text drafts are displayed without destructive migration; rich markup and a plain-text copy save together.

Export Word from Writing or Project & backup, or use Word Templates → Complete starter / Scientific paper. Word files include native sub/superscript, headings, footnotes, numbered/bulleted lists, editable tables, images, caption paragraphs and page breaks. Caption numbering is suggested when inserted, not live cross-reference numbering. Citation text is not automatically style-checked. Print / Save PDF opens a local formatted preview and system print dialog; choose Save as PDF (on iOS, use print preview sharing). PDF notes are collected at the end rather than positioned at each page bottom. Word and browser pagination may differ; the output is not a pixel-exact reproduction. No server, paid API or subscription is needed.


### Transferring formatted writing to Word

Use Writing → Export full book to Word or Export this chapter to Word for large documents and native footnotes, images, editable tables, lists, headings, page breaks and scientific text formatting. Both create editable .docx files locally. The standalone chapter export omits the title page and front/back matter. To insert a shorter passage into an existing Word document, select it and choose Copy formatted selection, or use Copy formatted chapter. The clipboard includes HTML and plain text; in Word use Keep Source Formatting (or Merge Formatting if you want the destination's paragraph style). Copied footnotes become numbered notes at the end, embedded images may not paste in every Word/browser combination, and complex formatting can be changed by Word. If automatic clipboard access is blocked, a selectable manual copy preview is offered. No server or paid API is needed. Word export is the preferred transfer path; check final pagination and formatting after opening.


### Strings: potential locations

Each String has an optional multiline Potential locations in the book field. Record possible chapters, scenes, sections or sidebars, including alternatives and placement notes. These are planning notes only; no manuscript text is inserted or moved. Existing Strings remain intact, and the field saves locally and is included in project backups for fiction and nonfiction.


### Scene & Passage Bank

Both workspaces include a dedicated bank for full formatted drafts that are not yet part of the manuscript. Fiction includes Rest & Reflection as a scene type for recovery, processing events and quiet character moments; nonfiction includes personal experiences, reflections, letters, journal entries and other passage types. Each draft has a title, type, status, tags, potential locations, planning notes and a rich-text editor with a word count. Develop into passage on a String copies the original idea and its notes into a new draft without deleting the String. Copy a draft to the start or end of a chosen chapter after confirmation; the original stays independent and past incorporations are listed. Unincorporated drafts are excluded from manuscript exports. Individual drafts can be exported as editable Word documents. The bank is included in local project backups.


### Two-way full outline import

Paste full outline is available in Book plan (nonfiction), Plot (fiction), and Chapter outlines. Use headings such as About the Book, Subject, Purpose, Audience, Scope, Approach, Evidence standards, Privacy and consent, Preface, Introduction, Part I, and Chapter 1: Title. The preview shows detected book fields and chapters and allows either destination to be disabled. Nonfiction sections map to matching fields; fiction overview/synopsis maps to Story summary. The full original text is retained in the editable Full imported outline / source notes field, including unclassified text and conflicts. Unambiguous chapter-title matches fill empty planning fields; other chapters are appended in pasted order, without replacing manuscript drafts or reordering existing chapters. Repeated headings and ambiguous matches are skipped. Book plan also displays a live chapter overview. Detection uses local rules, not AI, and explicit headings are most reliable.

Chapter and passage navigation tiles wrap long titles within their own width. On narrow screens, the navigation remains horizontally scrollable; individual tiles use a bounded width so names do not overlap neighboring tabs.


### Insert a passage at an exact location

From Incorporate into manuscript, choose a destination chapter and select Choose exact location in chapter. Writing opens the chapter with a pending passage notice. Tap/click a single cursor location in ordinary manuscript text (a blank line is useful for a separate scene), then choose Insert passage here in the formatting toolbar. No selected text is replaced; positions within tables or footnote markers are excluded. The app uses its existing browser-based formatted editor, updates the manuscript and word counts, retains the bank draft and records the incorporation. Cancel placement to return to the bank. Navigation away cancels the pending placement. Browser support for rich-text editing can vary.


### Chapter insertion

In Chapter outlines, Add chapter offers Insert at top, Insert at bottom, or Choose between chapters (when two or more chapters exist). The last option displays + insertion controls in the gaps between adjacent chapters and a Cancel control. After inserting, the app exits placement mode and scrolls to the new chapter. Existing chapter IDs, manuscript drafts and links stay intact; display numbers follow the new order. Works for fiction and nonfiction.


### Ordered non-chapter manuscript sections

Add chapter / section in Chapter outlines now offers numbered chapters plus preface, introduction, foreword, prologue, reflection, interlude, part introduction, conclusion, epilogue, afterword, acknowledgments, appendix, glossary, author note, dedication and other sections. Choose top, bottom or a gap between entries. Only chapters receive chapter numbers. Every inserted section has its own outline and rich-text draft and can receive passages. Full Word, print/PDF and plain-text exports follow the ordered manuscript. Existing separate front/back matter remains supported; adding a matching section offers to move its text into the new location. Existing chapter IDs and links are retained. The legacy front/back matter fields remain available for sections not moved into the ordered manuscript.


The Add to your manuscript panel is now directly visible at the top of Chapter outlines in both project types. Select a section type from the dropdown (or the Preface, Introduction, Reflection, Conclusion shortcuts), then choose its placement. The Writing editor uses the same ordered section list.


### Customize individual outline fields

Each chapter or section has a remove (×) control beside optional outline fields, including linked references/characters and chronology where applicable. Removing a populated field requires confirmation and deletes the field contents or its local links, not the chapter, manuscript, source record or character profile. Restore removed fields brings back the empty field. Field choices are per entry and saved in backups; outline imports skip removed fields on existing entries. Titles remain available for navigation.


### Check for app updates without leaving your installed app

Project & backup → App updates displays the running version and release date, Check for updates and Reload latest version. The app checks its same-origin published HTML with a cache-busting request on startup and when returning to the app, no more than once per minute automatically. It compares versioned JavaScript/CSS asset URLs; an update banner appears if the published asset signature differs. No project data is sent in update requests. Reload first saves local projects and refuses to proceed if saving fails, then navigates in the current same-origin window with a fresh query parameter. It never clears site data, unregisters anything or automatically reloads. Keep backups; browser-specific installed-app storage and reload behavior vary. An older cached app must receive this update once before these controls can appear. For developers: bump the app.js version query (YYYYMMDD-release-name, unique per release) in index.html for every release, and bump changed asset URLs too. The displayed date derives from the version tag. No separate version service is required.


### Fixed, collapsible navigation dock

The bottom navigation remains fixed while the workspace scrolls. Swipe horizontally across the tabs (native touch scrolling, no snapping), scroll with a mouse/trackpad, or use the left/right arrows. Overview remains pinned. The current workspace name is shown above the tabs. Minimize hides the tab row; Expand restores it. The collapsed preference is saved independently of your manuscript. The app measures the dock height to keep content accessible above it, including the safe area on mobile. Full-screen print/map overlays and dialogs remain above navigation.


### Stationary navigation layout

The app uses a stable-height, non-scrolling shell with a dedicated vertical workspace scroller above the bottom dock. The dock is its own grid row rather than a fixed overlay on a scrolling document; scrolling or overscrolling the manuscript does not intentionally change its position. Navigation and outline scroll restoration now target the workspace, while horizontal tab scrolling and minimize/expand remain unchanged. The on-screen keyboard, zoom, orientation changes, and OS viewport behavior can still affect what is visible. Print/PDF retains a separate printable layout. No project data or storage schema changes.


### Collapsible manuscript formatting controls

Use Hide formatting tools above the rich-text editor to collapse the toolbar, and Show formatting tools to expand it. The preference is saved locally and applies to Writing and Passage Bank. Toggling does not rebuild the editor or alter the manuscript. During manual passage placement the insert/cancel controls remain visible even when formatting is collapsed.


### Published book preview

In Writing, choose Preview book or Preview this section to open a read-only book-style reading view. Full book includes title, existing subtitle if available, ordered chapters and non-chapter sections, separate legacy matter, saved formatted references and end notes. Current section gives previous/next navigation. Use the section selector to jump through the manuscript. The preview preserves supported rich formatting, images, tables, captions and footnote text and excludes outline notes. Undrafted sections are marked. Close returns to the existing editor without changing it. This is an illustrative responsive reading layout, not exact print pagination, a typeset proof or a cover designer; Word and PDF exports are unchanged.


### Insert local files

In Writing or the Scene & Passage Bank, place a single cursor in the draft and choose **＋ File** in the formatting tools. Select a local `.docx`, `.txt`, `.md`, `.markdown`, `.csv`, PNG or JPEG file. Word and text documents are imported as editable plain text, not embedded attachments; Word formatting, tables as tables, embedded images and footnotes are not preserved. PNG and JPEG files appear inline. Import occurs on the device with the existing local autosave and backup system; no file is uploaded. Supported limits: 10 MB Word archive (4 MB document XML), 512 KB text file, 200,000 imported text characters, 1.5 MB image. PDF and legacy `.doc` are unsupported. If Word decompression is unavailable in your browser, save the source as UTF-8 text and import that instead. Back up regularly and watch for storage-full warnings.
