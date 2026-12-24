# Lesson video prod-11 · WebSockets. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eleven. / Web sockets.", "Lesson 11: WebSockets.")
l(0, "In this lesson: / the open connection, / the handshake, / rooms across servers, / heartbeats, / and the alternatives.",
  "In this lesson: the open connection, the handshake, rooms across servers, heartbeats, and the alternatives.")

# beat 1: the film's scene 11, lines verbatim
l(1, "Web sockets. / For chat or live scores, the server must push.", "WebSockets. For chat or live scores, the server must push.")
l(1, "The client asks to upgrade the H T T P connection. / The server answers one oh one, switching protocols.", "The client asks to upgrade the HTTP connection. The server answers 101 Switching Protocols.", hold=0.5)
l(1, "One connection stays open, both ways. / A message fans out to every subscriber.", hold=1)
l(1, "Pings detect dead connections. / Polling is simpler but wasteful; / server sent events push one way.", "Pings detect dead connections. Polling is simpler but wasteful; Server-Sent Events push one way.", hold=1)

l(2, "The handshake starts as an H T T P get, / with upgrade: web socket, / and a random key.", "The handshake starts as an HTTP GET, with Upgrade: websocket and a random Sec-WebSocket-Key.")
l(2, "The server answers one oh one, switching protocols, / with an accept header built from that key.", "The server answers 101 Switching Protocols, with a Sec-WebSocket-Accept header built from that key.")
l(2, "A plain request to a web socket only endpoint / gets four twenty six: upgrade required.", "A plain request to a WebSocket-only endpoint gets 426 Upgrade Required.", hold=0.5)
l(2, "Then small frames flow both ways on the same connection, / with no H T T P headers per message.", "Then small frames flow both ways on the same TCP connection, with no HTTP headers per message.", hold=0.5)
l(2, "Proxies must allow the upgrade and long idle times, / and a deploy must drain live connections.")

l(3, "Rooms. / A room is just a set of connections.")
l(3, "Ana and Raj are on server A. / Li is on server B.", "Ana and Raj are on server A. Li is on server B. All three are in room \"general\".")
l(3, "Ana sends hi. / A delivers it to Raj, / but A only knows its own sockets, / so Li hears nothing.", "Ana sends \"hi\". A delivers it to Raj, but A only knows its own sockets, so Li hears nothing.", hold=1)
l(3, "The fix: publish to a shared pub sub channel, like Reddis. / Each server delivers to its own members. / Two others receive it; never the sender.", "Fix: publish to a shared pub/sub channel (Redis). Each server delivers to its own members. 2 receive it; never the sender.", hold=1)

l(4, "Heartbeats. / A laptop lid closes, and no goodbye arrives. / The socket looks open, but it's half open: dead.", "Heartbeats. A laptop lid closes, and no goodbye arrives. The socket looks open, but it's half-open: dead.")
l(4, "The server pings, say every ten seconds. / With a thirty second timeout, / a client last heard at zero is dead at thirty.", "The server pings, say every 10 s. With a 30 s timeout, a client last heard at t = 0 is dead at t = 30.", hold=1)
l(4, "On each event, remove the dead first, from every room, / then act.", hold=1)
l(4, "Pings also keep idle proxies open. / Clients reconnect with backoff and jitter, then rejoin.", hold=1)

l(5, "Only the server pushes, like a stock ticker? / Server sent events: / one way, plain H T T P, automatic reconnect.", "Only the server pushes, like a stock ticker? Server-Sent Events: one way, plain HTTP, automatic reconnect.", hold=0.5)
l(5, "Rare updates? Polling is fine. / Long polling is the simplest fallback.", hold=0.5)
l(5, "Both sides talk often? / Web sockets.", "Both sides talk often: chat, games, live editing? WebSockets.", hold=1)

l(6, "Recap. / An upgrade, a one oh one, / then frames both ways on one connection.", "Recap. An Upgrade, a 101, then frames both ways on one connection.")
l(6, "Rooms span servers through a broker. / Heartbeats find the dead: remove them first.")
l(6, "Push only? Server sent events. / Now: the quiz, the exercises, the assignment, and the code problem.", "Push only? Server-Sent Events. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
