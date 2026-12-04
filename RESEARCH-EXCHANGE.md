# Story Spindle research exchange v1

A local JSON exchange contract for future QGIS, ArcGIS Pro, R, Python and other integrations. No hosted API or account connection is required. Use Research Integrations → Import exchange file. Research records are stored in the project backup; exchange exports intentionally omit local record, chapter and reference IDs so records can be moved safely between projects.

```json
{"format":"story-spindle-research","version":1,"records":[{"title":"Watershed analysis","kind":"Map","tool":"QGIS","softwareVersion":"","date":"2026-12-04","dataset":"Dataset identifier","crs":"EPSG:4326","url":"","method":"Document processing steps here","notes":"Findings and limitations","citation":"Figure caption or verified citation","attachment":{"name":"results.geojson","encoding":"text","data":"{\"type\":\"FeatureCollection\",\"features\":[]}"}}]}
```

Fields are optional except a nonempty records array. Attachment is optional; use UTF-8 text for CSV/TSV, JSON/GeoJSON, KML, text, scripts, RIS/BibTeX and notebooks; base64 for supported binary files. Maximum individual source file 250 KB, encoded attachments 800 KB per project, 150 records per project, exchange import 2 MB. Larger datasets stay in external tools; record a source URL or identifier. Never include access tokens, passwords or confidential data in an exchange file. Source text is never executed. Data from exports is not automatically validated as scientific evidence. Direct APIs and desktop add-ins are future integrations.
