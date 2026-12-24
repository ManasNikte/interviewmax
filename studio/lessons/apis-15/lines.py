# Lesson video apis-15 · Filtering, sorting, searching. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fifteen. / Filtering, sorting, and searching.", "Lesson 15: Filtering, sorting, searching.")
l(0, "In this lesson: / filter then sort, / reading a query string, / sort keys and ties, / allow lists, / and indexes.",
  "In this lesson: filter then sort, reading a query string, sort keys and ties, allow-lists, and indexes.")

# beat 1 = the film's scene 15, narration verbatim
l(1, "Filtering, sorting and searching. / Clients rarely want everything.", hold=0.5)
l(1, "Put it in the query string: / status equals open, / sort by newest first.", "Put it in the query string: ?status=open&sort=-created_at", hold=1.5)
l(1, "The server filters and orders the data, / and sends back only the matches.", hold=1.5)
l(1, "Use consistent names everywhere, / and only allow fields that are indexed.")

l(2, "Reading a query string. / Split it at each ampersand, / then each part at its first equals sign.", "Reading a query string. Split it at each &, then each part at its first =.", hold=0.5)
l(2, "Status equals active keeps one, two, four, and six. / Sort equals minus price orders them: / one, four, six, two.", "status=active keeps 1, 2, 4 and 6. sort=-price orders them: 1, 4, 6, 2.", hold=1)
l(2, "Q is a search that ignores case, / and min price is a lower bound. / Q equals lap, with min price five hundred, / gives laptop pro and laptop air.", "q searches, ignoring case; min_price is a lower bound. q=LAP&min_price=500 gives Laptop Pro and laptop Air.", hold=1)
l(2, "Filter first, then sort, then paginate, / or pages come back short.", "Filter first, then sort, then paginate, or pages come back short.", hold=0.5)

l(3, "Sort keys and ties. / Minus price, comma, name / means price descending, / then name ascending for ties.", "Sort keys and ties. ?sort=-price,name means price descending, then name ascending for ties.", hold=0.5)
l(3, "Two monitors at three hundred / are ordered by name: / A, then B.", "Two monitors at 300 are ordered by name: Monitor A, then Monitor B.", hold=1)
l(3, "Add the I D last, / so the order is total, / and pages never skip or repeat.", "Add the id last, so the order is total, and pages never skip or repeat.", hold=1)

l(4, "Allow lists. / Sort by password hash? / Four hundred. / Ordering can leak secrets, / and forces a slow sort.", "Allow-lists. ?sort=password_hash → 400. Ordering can leak secrets, and forces a slow sort.", hold=1)
l(4, "An unknown filter, like colour, / is also a four hundred. / Ignoring it would return everything.", "An unknown filter (?colour=red) is also a 400. Ignoring it would return everything.", hold=1)
l(4, "And bind every value as a parameter. / Never paste it into the S Q L.", "And bind every value as a parameter. Never paste it into the SQL.", hold=1)

l(5, "Indexes and search. / Like lap percent is a prefix, / so a normal index helps.", "Indexes and search. LIKE 'lap%' is a prefix, so a normal (B-tree) index helps.", hold=0.5)
l(5, "Percent lap percent can match anywhere, / so the database reads every row.", "LIKE '%lap%' can match anywhere, so the database reads every row.", hold=1)
l(5, "For text search, / use a full text or trigram index, / or a search engine.", "For text search, use a full-text or trigram index (Postgres tsvector), or a search engine (Elasticsearch).", hold=1)

l(6, "Recap. / Filters and search first, / then one stable sort with the I D last, / then pages.", "Recap. Filters and search first, then one stable sort with the id last, then pages.")
l(6, "Allow list fields, / reject unknown ones with four hundred, / bind parameters, / and index what you allow.", "Allow-list fields, reject unknown ones with 400, bind parameters, and index what you allow.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
