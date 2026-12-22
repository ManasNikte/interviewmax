# Narration for the APIs film. say = what Kokoro speaks ("/" = short pause); cap = the caption (defaults to say).
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Every app you use is constantly asking other computers for things.", hold=0.5)
l(0, "Those questions travel as A P I requests. / Let's follow one, end to end.", "Those questions travel as API requests. Let's follow one, end to end.")
l(0, "Twenty ideas, / from the client's call to the server's answer.")

l(1, "What an A P I is. / Two programs need to talk, / without knowing each other's insides.", "What an API is. Two programs need to talk, without knowing each other's insides.")
l(1, "An A P I is a contract: / what you can ask for, / in what format, / and what comes back.", "An API is a contract: what you can ask for, in what format, and what comes back.", hold=1)
l(1, "Ask the weather service for London, / and you get back the temperature, / in a shape you can rely on.")
l(1, "The rule: / the contract is the product. / Change the inside, / keep the promise.", "The rule: the contract is the product. Change the inside, keep the promise.")

l(2, "The request lifecycle. / What actually happens when you call a U R L?", "The request lifecycle. What actually happens when you call a URL?")
l(2, "First, D N S turns the name into an address. / Then a T C P connection, / and a T L S handshake to make it private.", "First, DNS turns the name into an address. Then a TCP connection, and a TLS handshake to make it private.", hold=1)
l(2, "Now the H T T P request goes out. / The server does its work, / and the response comes back.", "Now the HTTP request goes out. The server does its work, and the response comes back.", hold=1.5)
l(2, "Each step costs a round trip, / so reusing connections makes A P Is much faster.", "Each step costs a round trip, so reusing connections makes APIs much faster.")

l(3, "H T T P methods. / The verb says what you want done to a resource.", "HTTP methods. The verb says what you want done to a resource.")
l(3, "Get reads. / Post creates. / Put replaces the whole thing. / Patch changes part of it. / Delete removes it.", "GET reads. POST creates. PUT replaces the whole thing. PATCH changes part of it. DELETE removes it.", hold=1.5)
l(3, "Get, slash users, slash forty two / fetches one user. / Patch with a new email / changes only the email.", "GET /users/42 fetches one user. PATCH with a new email changes only the email.", hold=0.5)
l(3, "The gotcha: / a Get must never change anything. / Crawlers call it freely.", "The gotcha: a GET must never change anything. Crawlers call it freely.")

l(4, "Status codes. / The first digit tells you who should act.")
l(4, "Two hundreds mean success: / two hundred okay, / two oh one created, / two oh four no content. / Three hundreds redirect.", "2xx means success: 200 OK, 201 Created, 204 No Content. 3xx redirects.", hold=0.5)
l(4, "Four hundreds are the client's fault: / bad request, / unauthorized, / forbidden, / not found, / conflict, / too many requests.", "4xx is the client's fault: 400 bad request, 401 unauthorized, 403 forbidden, 404 not found, 409 conflict, 429 too many requests.", hold=0.5)
l(4, "Five hundreds are the server's fault. / Never send two hundred with an error inside.", "5xx is the server's fault: 500, 502, 503. Never send 200 with an error inside.")

l(5, "Headers. / Data about the data, / riding on the outside of the envelope.")
l(5, "Content type says what the body is. / Authorization carries your credentials.", "Content-Type says what the body is. Authorization carries your credentials.", hold=1)
l(5, "Accept says what you'd like back. / Cache control says how long it stays fresh.", "Accept says what you'd like back. Cache-Control says how long it stays fresh.", hold=1)
l(5, "Forget the content type, / and the server may not even read your body.", "Forget Content-Type, and the server may not even read your body.")

l(6, "REST principles. / How do you design U R Ls that anyone can guess?", "REST principles. How do you design URLs that anyone can guess?")
l(6, "Resources are nouns. / Slash users, slash forty two, slash orders / is the orders of user forty two.", "Resources are nouns. /users/42/orders is the orders of user 42.", hold=1.5)
l(6, "The method is the verb, / so there's no slash get user or slash delete order.", "The method is the verb, so there's no /getUser or /deleteOrder.", hold=0.5)
l(6, "And every request stands on its own. / Nouns in the path, verbs in the method.")

l(7, "Idempotency. / Networks fail, so clients retry. / Is that safe?", hold=0.5)
l(7, "An idempotent call has the same effect / whether it runs once or five times. / Get, put and delete are.", "An idempotent call has the same effect whether it runs once or five times. GET, PUT and DELETE are.", hold=1)
l(7, "Post is not. / Retry a payment, / and you might charge the customer twice.", "POST is not. Retry a payment, and you might charge the customer twice.", hold=1.5)
l(7, "So send an idempotency key. / The server sees the same key, / and returns the first result instead.", hold=1.5)

l(8, "Statelessness. / What if the server remembered you between requests?")
l(8, "Then every request would have to go back to that one machine.", hold=0.5)
l(8, "Instead, each request carries everything it needs: / who you are, and what you want.", hold=1)
l(8, "So any server can answer it, / and you scale by simply adding more servers.", hold=1.5)

l(9, "Jason and serialisation. / Objects in memory can't travel down a wire.", "JSON and serialisation. Objects in memory can't travel down a wire.")
l(9, "Serialising turns them into text, / like Jason, / and the other side parses them back.", "Serialising turns them into text, like JSON, and the other side parses them back.", hold=1.5)
l(9, "Keys and strings in quotes, / numbers, true or false, / lists and nested objects.", hold=0.5)
l(9, "Never trust what arrives. / Validate every field before you use it.", hold=0.5)

l(10, "Authentication. / Who is calling?", hold=0.5)
l(10, "An A P I key is a simple shared secret, / good for server to server.", "An API key is a simple shared secret, good for server to server.", hold=0.5)
l(10, "Sessions keep a cookie in the browser. / A J W T is a signed token / the server can check without a database lookup.", "Sessions keep a cookie in the browser. A JWT is a signed token the server can check without a database lookup.", hold=1)
l(10, "Send it as a bearer token, / and keep tokens short lived.", "Send it as a Bearer token, and keep tokens short-lived.")

l(11, "Authorisation and oh auth. / Knowing who you are / is not the same as what you may do.", "Authorisation and OAuth 2.0. Knowing who you are is not the same as what you may do.")
l(11, "Roles and scopes decide that: / read orders, yes. / Delete users, no.", "Roles and scopes decide that: read orders, yes. Delete users, no.", hold=1)
l(11, "With oh auth, you sign in at the provider, / and the app gets a token with only the scopes you approved.", "With OAuth, you sign in at the provider, and the app gets a token with only the scopes you approved.", hold=1.5)
l(11, "The app acts for you / without ever seeing your password.")

l(12, "H T T P S. / On the open network, anyone in the middle can read plain H T T P.", "HTTPS. On the open network, anyone in the middle can read plain HTTP.", hold=0.5)
l(12, "T L S encrypts everything in a private tunnel.", "TLS encrypts everything in a private tunnel.", hold=1)
l(12, "And the server shows a certificate, / signed by an authority, / proving it really is the site you asked for.", hold=1)
l(12, "Encryption plus identity. / Every A P I should use it.", "Encryption plus identity. Every API should use it.")

l(13, "Cores. / A page from one site tries to call another site's A P I.", "CORS. A page from one site tries to call another site's API.", hold=0.5)
l(13, "The browser blocks it by default, / so a malicious page can't use your logged in session.", "The browser blocks it by default, so a malicious page can't use your logged-in session.", hold=1)
l(13, "The server can allow it / with an access control allow origin header, / naming the sites it trusts.", "The server can allow it with an Access-Control-Allow-Origin header, naming the sites it trusts.", hold=1.5)
l(13, "Cores is enforced by the browser, / not the server. / Your curl command ignores it.", "CORS is enforced by the browser, not the server. Your curl command ignores it.")

l(14, "Pagination. / A million orders can't come back in one response.", hold=0.5)
l(14, "Offset and limit: / skip eight, take four. / Simple, but deep pages get slow, / and new rows shift everything.", "Offset and limit: skip 8, take 4. Simple, but deep pages get slow, and new rows shift everything.", hold=1.5)
l(14, "A cursor is a bookmark: / give me four after this one. / Stable and fast at any depth.", "A cursor is a bookmark: give me 4 after this one. Stable and fast at any depth.", hold=2)
l(14, "Always paginate lists, / and return the next cursor in the response.")

l(15, "Filtering, sorting and searching. / Clients rarely want everything.", hold=0.5)
l(15, "Put it in the query string: / status equals open, / sort by newest first.", "Put it in the query string: ?status=open&sort=-created_at", hold=1.5)
l(15, "The server filters and orders the data, / and sends back only the matches.", hold=1.5)
l(15, "Use consistent names everywhere, / and only allow fields that are indexed.")

l(16, "Versioning. / Your A P I will change, / but apps in the wild still call the old one.", "Versioning. Your API will change, but apps in the wild still call the old one.", hold=0.5)
l(16, "Put the version in the path, / slash v one, slash v two, / or in a header.", "Put the version in the path, /v1/, /v2/, or in a header.", hold=1)
l(16, "Old clients keep calling version one, / while new clients move to version two.", "Old clients keep calling v1, while new clients move to v2.", hold=1.5)
l(16, "Adding a field is safe. / Renaming or removing one breaks clients. / Never break them.")

l(17, "Rate limiting. / One client can flood a server / and ruin it for everyone.", hold=0.5)
l(17, "So each client gets a budget, / say a hundred requests a minute, / like a turnstile.", "So each client gets a budget, say 100 requests a minute, like a turnstile.", hold=1.5)
l(17, "Go over, and you get four twenty nine, too many requests, / with a retry after header.", "Go over, and you get 429 Too Many Requests, with a Retry-After header.", hold=1.5)
l(17, "Good clients wait, / and back off a little more each time.")

l(18, "REST, graph Q L, or G R P C?", "REST, GraphQL, or gRPC?", hold=0.5)
l(18, "REST is simple, / and its responses cache well.", hold=1)
l(18, "With graph Q L, / the client asks for exactly the fields it needs, / from one endpoint.", "With GraphQL, the client asks for exactly the fields it needs, from one endpoint.", hold=1.5)
l(18, "G R P C sends compact binary protobufs over H T T P two. / Fast, and great between services.", "gRPC sends compact binary protobufs over HTTP/2. Fast, and great between services.", hold=1)

l(19, "Webhooks and real time. / Asking are we there yet every second / wastes everyone's time.", "Webhooks and real-time. Asking \"are we there yet?\" every second wastes everyone's time.", hold=1)
l(19, "A webhook reverses the arrow. / When the payment succeeds, / the server calls your U R L.", "A webhook reverses the arrow. When the payment succeeds, the server calls your URL.", hold=1.5)
l(19, "For live updates, / a web socket keeps a two way line open, / and server sent events stream one way.", "For live updates, a WebSocket keeps a two-way line open, and Server-Sent Events stream one way.", hold=1)
l(19, "Verify every webhook's signature, / and expect duplicates.")

l(20, "Documentation and error design. / An A P I nobody understands / is an A P I nobody uses.", "Documentation and error design. An API nobody understands is an API nobody uses.", hold=0.5)
l(20, "An open A P I spec describes every endpoint, / and generates docs, clients and tests.", "An OpenAPI spec describes every endpoint, and generates docs, clients and tests.", hold=1)
l(20, "Errors should look the same everywhere: / a code, a message, / and details.", "Errors should look the same everywhere: a code, a message, and details.", hold=1.5)
l(20, "Write the error a tired developer / needs at two in the morning.", "Write the error a tired developer needs at 2 a.m.")

l(21, "Twenty ideas, one request. / Name, connect, secure, ask, / and answer clearly.", hold=1)
l(21, "Next time you call an A P I, / trace it end to end in your head.", "Next time you call an API, trace it end to end in your head.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
