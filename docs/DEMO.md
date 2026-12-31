# Five minutes with pump P-897

Use a dedicated rehearsal checkout. Complete the [setup](../README.md) through account creation. Prepare the scanned PDF with Arial on Windows or use DEMO_FONT to point to a local TrueType font. Use a fresh project for a first registration. For a repeat presentation, keep the same private folder. Repeating the same files checks deduplication. Run normal again immediately before the presentation so the readings are fresh.

Keep the credential file, browser developer tools and shell history off screen. Label the session **Controlled LAB telemetry and synthetic equipment records**. Explain that the measurements come from a script. Choose offline mode unless the authorized live check has passed.

|Time|Action|What to show|
|---|---|---|
|0:00|Run python release/demo.py register|The dashboard lists P-897 in Audit. A new pump has no measurements. Show the configured high temperature and vibration limits and low flow limit.|
|0:30|Run python release/demo.py documents|Open Documents. The digital manual and image-only inspection PDF reach DONE. Show the original scan, page 1, F42 and the ZETA-81 inspection reference.|
|1:20|Look up maximum operating heat for P-897|The script asserts a vector result for the manual. Show its 80 C limit. Open Graph and follow the evidence links to the asset. The scan independently identifies the bearing.|
|2:00|Run python release/demo.py normal|Open Twin for P-897. Show the LAB source, 52 C, 2 mm/s, 180 m3/h, normal condition and zero active alerts.|
|2:35|Run python release/demo.py abnormal|Keep Twin open. Show 86 C, 9 mm/s, 58 m3/h and three alerts. Compare earlier readings in history. The threshold crossing does not prove bearing failure.|
|3:15|Run python release/demo.py investigate|Show the investigation in the assistant history. Follow the page reference. The recommendation is to check inspection record ZETA-81. Point out the mode and measurement identity.|
|4:15|Ask for the serial number of P-897|The evidence does not establish a serial number. The script checks this refusal too.|
|4:40|Run python release/demo.py review|Reopen history and show the needs_evidence decision. Close by explaining what an operator must verify before action.|

If the presenter's browser was already open, refresh list views to retrieve API-created records. To shorten the live segment, index the documents before the talk and demonstrate deduplication. Avoid clicking simulation controls during the measurement sequence.

## What the script sends

POST /api/assets/{id}/telemetry requires a bearer token. The abnormal stage supplies a fresh UTC timestamp and the following fields. Replace the timestamp placeholder before a manual request. A second identical sample should report accepted=false.

~~~json
{
  "timestamp": "<current UTC ISO-8601>",
  "source": "LAB",
  "sourceId": "demo-bench",
  "values": {"temperature":86,"vibration":9,"flow":58,"rpm":1480},
  "units": {"temperature":"C","vibration":"mm/s","flow":"m3/h","rpm":"rpm"}
}
~~~

## Rehearsal checks and recovery

* Run python release/demo.py verify after review. The script reads the stored evidence, Neo4j links, telemetry identity and operator decision. Re-run after python release/stack.py restart.
* Run python release/demo.py revision to replace a separate test report and check revision history and graph reconciliation. Use a separate lab for the live conflict test to keep P-936 sources independent.
* Run python release/demo.py security on the lab only. It adds a restricted user and verifies denied access and keyword search.
* Run python release/demo.py outage away from the presentation. It stops the rehearsal graph, reindexes the scan, checks a pending retry, restores Neo4j and interrupts backend processing. Allow several minutes for health checks. If interrupted, run python release/stack.py up and verify again. Do not run browser tests concurrently.
* For browser coverage run npm ci and npx playwright install chromium in frontend, then python release/browser.py from the root. Use default ports. The tests write additional LAB readings and a test document. Static UI and mocked failure cases run alongside authenticated journeys. Run normal before the next demonstration.
* For an authorized live trial follow README configuration, send abnormal again and run python release/demo.py live. This adds conflicting P-936 documents and checks five live selections plus one deterministic refusal. A fallback answer cannot pass the live selection check. If inference fails, return to AI_OFFLINE=true, run up, send abnormal again and repeat investigate. State clearly that local evidence rendering is active.
* For missing or stale readings check the machine clock, then send normal and abnormal in sequence. For failed OCR inspect the processing reason and original scan. For graph lag wait for the durable job to finish. Never substitute a screenshot for an unavailable result.
