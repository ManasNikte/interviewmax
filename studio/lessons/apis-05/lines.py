# Lesson video apis-05 · Headers. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson five. / Headers.", "Lesson 5: Headers.")
l(0, "In this lesson: / names and case, / choosing a format, / caching with E tags, / and safe concurrent edits.",
  "In this lesson: names and case, choosing a format, caching with ETags, and safe concurrent edits.", hold=0)

# beat 1: the film's scene 5, lines verbatim
l(1, "Headers. / Data about the data, / riding on the outside of the envelope.")
l(1, "Content type says what the body is. / Authorization carries your credentials.", "Content-Type says what the body is. Authorization carries your credentials.", hold=1)
l(1, "Accept says what you'd like back. / Cache control says how long it stays fresh.", "Accept says what you'd like back. Cache-Control says how long it stays fresh.", hold=1)
l(1, "Forget the content type, / and the server may not even read your body.", "Forget Content-Type, and the server may not even read your body.")

l(2, "Names and case. / The names of headers ignore case.", "Names and case. Header names ignore case: Content-Type, content-type and CONTENT-TYPE are one header.", hold=0.5)
l(2, "H T T P two and three send names in lower case, / so a lookup for capital C, Content-Type, finds nothing.",
  "HTTP/2 and HTTP/3 send names in lowercase, so headers['Content-Type'] finds nothing.", hold=1)
l(2, "Lower-case names once, when you parse. / Repeated headers, like two accept lines, / join into one list.",
  "Lower-case names once, when you parse. Repeated headers, like two Accept lines, join into one list.", hold=1)
l(2, "Prefer standard headers. / The X dash prefix is deprecated.", "Prefer standard headers: the X- prefix is deprecated for new headers (RFC 6648).", hold=0.5)

l(3, "Choosing a format. / Content type describes the body you send. / Accept lists what you can take back.",
  "Choosing a format. Content-Type describes the body you send. Accept lists what you can take back.", hold=0.5)
l(3, "Say accept lists H T M L at q zero point five, / and Jason at the default, one. / The server sends Jason.",
  "Accept: text/html;q=0.5, application/json (q defaults to 1). The server can make both, so it sends JSON.", hold=0.5)
l(3, "The most specific range wins. / H T M L at q zero refuses H T M L, / even with star slash star.",
  "The most specific range wins: text/html;q=0 refuses HTML, even when */* allows everything.", hold=0.5)
l(3, "No accept header? / Your first choice. / Nothing acceptable? / Four oh six. / An unreadable request body? / Four fifteen.",
  "No Accept header? Send your first choice. Nothing acceptable? 406. A request body you can't read? 415.", hold=0.5)

l(4, "Caching with E tags. / The first get returns the document, / with an E tag: / a version label, v seven.",
  'Caching with ETags. The first GET returns the document with an ETag, a version label: "v7".', hold=0.5)
l(4, "Next time it sends, if none match, v seven. / Unchanged, / so: three oh four, not modified, / with no body.",
  'Next time the client sends If-None-Match: "v7". Unchanged, so the server answers 304 Not Modified, with no body.', hold=0.5)
l(4, "Cache control says how long to skip asking. / Last modified and if modified since use dates instead.",
  "Cache-Control says how long to skip asking at all. Last-Modified + If-Modified-Since do the same job with dates.", hold=0.5)

l(5, "Safe concurrent edits. / Ana and Ben both read the document at v seven.", "Safe concurrent edits. Ana and Ben both read the document at v7.", hold=0.5)
l(5, "First, Ana saves with, if match, v seven. / It matches, so it saves, / and becomes v eight.",
  'Ana saves with If-Match: "v7". It matches, so the save goes through, and the document becomes v8.', hold=0.5)
l(5, "Ben saves with, if match, v seven. / No longer a match: / four twelve, precondition failed.",
  'Ben saves with If-Match: "v7". No longer a match: 412 Precondition Failed. Ana\'s work is safe.', hold=0.5)
l(5, "Ben re-reads v eight, / merges, / and saves again. / No locks on the server.", "Ben re-reads v8, merges, and saves again. No locks on the server.", hold=0.4)

l(6, "Recap. / Lower-case header names before you look them up.", "Recap. Lower-case header names before you look them up.")
l(6, "Content type is what you send. / The accept header is what you want. / Four oh six if nothing fits.",
  "Content-Type is what you send, Accept is what you want. The most specific range wins; 406 if nothing fits.")
l(6, "If none match earns a cheap three oh four, / if match turns a lost update into a four twelve. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "If-None-Match earns a cheap 304. If-Match turns a lost update into a 412. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
