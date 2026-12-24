# Lesson video ai-05 · Vector databases. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson five. / Vector databases.", "Lesson 5: Vector databases.")
l(0, "In this lesson: / vectors with metadata, / the record and upserts, / pre filter versus post filter, / access control, / and choosing a store.",
  "In this lesson: vectors with metadata, the record and upserts, pre-filter vs post-filter, access control, and choosing a store.")

# beat 1: the film's scene 5, narration verbatim
l(1, "Vector databases. / You have a million chunks of text, / and need the few closest to a question.")
l(1, "Each record stores a vector, / the original text, / and metadata, like source and year.", hold=0.5)
l(1, "The question is embedded too, / and the database returns the nearest k.", hold=1.5)
l(1, "Metadata filters narrow the search: / only this year, / only this customer's documents.", hold=1)


l(2, "The record. / An I D, / a vector, / metadata, / and the text. / Also store the source, / the chunk's position, / and a content hash.",
  "The record: an ID, a vector, metadata and the text. Also store the source, the chunk's position, and a content hash.", hold=0.5)
l(2, "Write by I D: / insert, or replace when the I D exists. / With I Ds like doc seven, chunk three, / re ingesting a file changes nothing.",
  "Upsert inserts, or replaces when the ID exists. With IDs like doc7#3, re-ingesting a file changes nothing.", hold=0.5)
l(2, "Edited? / Compare hashes, / and re embed only the changed chunks. / Deleted? / Remove its I Ds. / Wrong vector length? / Reject it.",
  "Edited? Compare hashes, and re-embed only the changed chunks. Deleted? Remove its IDs. Wrong vector length? Reject it.", hold=0.5)

l(3, "Pre filter versus post filter. / Take the top five, / then keep tenant acme. / Four belonged to other tenants, / so one result is left.",
  "Pre-filter vs post-filter. Take the top 5, then keep tenant \"acme\". Four belonged to other tenants, so 1 result is left.", hold=0.5)
l(3, "Filter first instead: / keep records where every filter key matches, / then take the top five.", "Filter first instead: keep records where every filter key matches, then take the top 5.", hold=1)
l(3, "A list value matches any of its items. / With an approximate index, / use filter aware search, / or over fetch, then filter.",
  "A list value matches any of its items. With an approximate index, use filter-aware search, or over-fetch, then filter.", hold=0.5)

l(4, "Access control. / Don't ask the model to hide other companies' documents.", hold=0.5)
l(4, "Filter every query by tenant and groups, / taken from the signed in user.", "Filter every query by tenant and groups, taken from the signed-in user.", hold=0.5)
l(4, "Someone loses access to a folder? / Update its permission metadata. / The next query excludes it, / with no re embedding.",
  "Someone loses access to a folder? Update its permission metadata. The next query excludes it, with no re-embedding.", hold=0.5)

l(5, "Choosing a store. / Brute force compares every vector: / fine for tens of thousands. / Beyond that, / use an approximate index.",
  "Choosing a store. Brute force compares every vector: fine for tens of thousands. Beyond that, use an approximate index.", hold=0.5)
l(5, "Already on Postgres, / with two hundred thousand vectors? / Add a vector extension.", "Already on Postgres, with 200,000 vectors? Add a vector extension (e.g. pgvector).", hold=0.5)
l(5, "Move to a dedicated service / when scale or filtering demand it.", hold=1)

l(6, "Recap. / Insert or replace by I D, / and keep a content hash.", "Recap. Upsert by ID, and keep a content hash.")
l(6, "Filter first, / and enforce tenant and permissions in every query.")
l(6, "Start with what you run. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Start with what you run. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
