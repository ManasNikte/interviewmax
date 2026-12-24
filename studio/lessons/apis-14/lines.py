# Lesson video apis-14 · Pagination. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fourteen. / Pagination.", "Lesson 14: Pagination.")
l(0, "In this lesson: / offset versus cursor, / why offset hurts, / ties need an I D, / the keyset query, / and limits.",
  "In this lesson: offset vs cursor, why offset hurts, ties need an id, the keyset query, and limits.")

# beat 1 = the film's scene 14, narration verbatim
l(1, "Pagination. / A million orders can't come back in one response.", hold=0.5)
l(1, "Offset and limit: / skip eight, take four. / Simple, but deep pages get slow, / and new rows shift everything.", "Offset and limit: skip 8, take 4. Simple, but deep pages get slow, and new rows shift everything.", hold=1.5)
l(1, "A cursor is a bookmark: / give me four after this one. / Stable and fast at any depth.", "A cursor is a bookmark: give me 4 after this one. Stable and fast at any depth.", hold=2)
l(1, "Always paginate lists, / and return the next cursor in the response.")

l(2, "Why offset hurts. / Offset one million, limit twenty / reads a million and twenty rows, / and throws away the first million.", "Why offset hurts. OFFSET 1000000 LIMIT 20 reads 1,000,020 rows, and throws away the first million.", hold=1)
l(2, "And the list moves. / You read page one, / then five new items arrive at the top.", "And the list moves. You read page 1, then 5 new items arrive at the top.", hold=1)
l(2, "Everything shifts down by five, / so page two repeats five items you already saw.", "Everything shifts down by 5, so page 2 repeats 5 items you already saw.", hold=1)

l(3, "Ties need an I D. / Three items share created at one hundred: / I Ds nine, eight, and five.", "Ties need an id. Three items share created_at 100: ids 9, 8 and 5.", hold=0.5)
l(3, "A cursor of just one hundred can't say where you stopped. / So make the cursor a pair: / one hundred, eight.", "A cursor of just 100 can't say where you stopped. So make the cursor a pair: (100, 8).", hold=0.5)
l(3, "The next page starts strictly after it: / an earlier time, / or the same time and a smaller I D. / Five, seven, six.", "Next page: strictly after it. created_at < 100, or = 100 and id < 8. That gives 5, 7, 6.", hold=1)
l(3, "Compare the pair. / Never look up the cursor item: / it may be deleted.", "Compare the pair. Never look up the cursor item: it may be deleted.", hold=1)

l(4, "The keyset query: / where created at and I D are below the cursor pair, / ordered by both, descending.", "WHERE (created_at, id) < (:c, :id) ORDER BY created_at DESC, id DESC LIMIT 20", hold=0.5)
l(4, "An index on those two columns lets the database seek straight there. / Page fifty thousand costs the same as page one.", "An index on (created_at, id) lets the database seek straight there. Page 50,000 costs the same as page 1.", hold=1)
l(4, "Return an opaque next cursor, often base sixty four, / and null on the last page.", "Return an opaque next_cursor (often base64), and null on the last page.", hold=1)

l(5, "Limits and trade offs. / Clamp the limit, say one to a hundred, / and make total counts optional: / they scan the whole table.", "Limits and trade-offs. Clamp limit into [1, 100], and make total counts optional: they scan the whole table.", hold=1)
l(5, "Cursors can't jump to page fifty. / Feeds don't need to.", "Cursors can't jump to page 50. Feeds don't need to.", hold=0.5)
l(5, "To load newer items, / ask for items newer than the newest one you hold.", "To load newer items, ask for items newer than the newest one you hold.", hold=1)

l(6, "Recap. / Offset reads every skipped row, / and shifts when rows arrive.", "Recap. OFFSET reads every skipped row, and shifts when rows arrive.")
l(6, "A keyset cursor seeks with an index. / Break ties with the I D, / keep cursors opaque, / and cap the limit.", "A keyset cursor seeks with an index. Break ties with the id, keep cursors opaque, and cap the limit.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
