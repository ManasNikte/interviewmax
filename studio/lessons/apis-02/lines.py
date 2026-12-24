# Lesson video apis-02 · Request lifecycle. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson two. / The request lifecycle.", "Lesson 2: The request lifecycle.")
l(0, "In this lesson: / one call's path, / cold and warm, / the server side, / timeouts, / and the raw message.",
  "In this lesson: one call's path, cold and warm, the server side, timeouts, and the raw message.", hold=0.3)

# beat 1: the film's scene 2, lines verbatim
l(1, "The request lifecycle. / What actually happens when you call a U R L?", "The request lifecycle. What actually happens when you call a URL?")
l(1, "First, D N S turns the name into an address. / Then a T C P connection, / and a T L S handshake to make it private.", "First, DNS turns the name into an address. Then a TCP connection, and a TLS handshake to make it private.", hold=1)
l(1, "Now the H T T P request goes out. / The server does its work, / and the response comes back.", "Now the HTTP request goes out. The server does its work, and the response comes back.", hold=1.5)
l(1, "Each step costs a round trip, / so reusing connections makes A P Is much faster.", "Each step costs a round trip, so reusing connections makes APIs much faster.")

l(2, "Cold and warm. / Count the round trips before the first byte.", "Cold and warm. Count the round trips before the first request byte.")
l(2, "T C P takes one round trip, / T L S one point three, one more. / Older T L S one point two took two.",
  "TCP's handshake: 1 round trip. TLS 1.3: 1 more, so 2 in total. Older TLS 1.2 took 2, so 3.", hold=0.3)
l(2, "At fifty milliseconds each, / a cold call pays a hundred milliseconds, plus D N S. / A warm call pays none.",
  "At 50 ms each, a cold call pays 100 ms of setup, plus DNS. A warm call pays none.", hold=0.3)
l(2, "So only the first request after opening an app is slow. / Keep alive and H T T P two reuse connections. / H T T P three merges the handshakes.",
  "So only the first request after opening an app is slow. Keep-alive and HTTP/2 reuse connections; HTTP/3 (QUIC) merges the handshakes.", hold=0.3)

l(3, "The server side. / The request passes a chain of hops.", "The server side. The request passes a chain of hops.")
l(3, "A load balancer picks a machine. / The gateway checks identity and rate limits, / and rejects bad traffic before the handler sees it. / Middleware logs and parses, / then the handler reads the database.",
  "Load balancer picks a machine; gateway checks identity + rate limits, rejects bad traffic; middleware logs; handler reads the DB.", hold=0.2)
l(3, "Create a request I D at the edge, / pass it through every hop, / and one log search finds the whole journey.",
  "Create a request id at the edge (X-Request-Id or traceparent), pass it through every hop, and one log search finds the whole journey.", hold=0.2)

l(4, "Timeouts at every hop. / A waits two seconds for B. / B waits five for C.", "Timeouts at every hop. A waits 2 s for B. B waits 5 s for C.")
l(4, "C is slow. / At two seconds, A gives up, / but B keeps waiting, / and under load, / those dead requests pile up in B.", "C is slow. At 2 s, A gives up, but B keeps waiting, and under load those dead requests pile up in B.", hold=0.6)
l(4, "Make each inner timeout shorter than its caller's: / one and a half seconds for B's call to C.", "Make each inner timeout shorter than its caller's: 1.5 s for B's call to C.", hold=0.6)

l(5, "The raw message. / On the wire, a request is just text.", "The raw message. On the wire, a request is just text.")
l(5, "A start line: / method, target, version. / Headers, one per line. / An empty line, / then the body.",
  "A start line: method, target, version. Headers, one per line. An empty line, then the body.", hold=0.5)
l(5, "Split at the first blank line, / then the target at the first question mark, / and each header at its first colon. / Lower-case the names.",
  "Split at the first blank line, then the target at the first ?, and each header at its first colon. Lower-case the names.", hold=0.5)
l(5, "A query key with no equals sign maps to empty text. / Repeated headers join with a comma.",
  'A query key with no "=" maps to "". Repeated headers join with ", ".', hold=0.5)

l(6, "Recap. / Cold calls pay D N S, T C P and T L S. / Reuse warm connections.", "Recap. Cold calls pay DNS, then a round trip each for TCP and TLS. Reuse warm connections.")
l(6, "Guard the gateway, / and pass one request I D through every hop.", "Check auth and rate limits at the gateway, and pass one request id through every hop.")
l(6, "Inner timeouts are shorter than outer ones. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Inner timeouts are shorter than outer ones. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
