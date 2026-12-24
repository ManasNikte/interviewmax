# Lesson video ai-14 · MCP servers. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fourteen. / M C P servers.", "Lesson 14: MCP servers.")
l(0, "In this lesson: / what M C P is, / hosts, clients, and the three primitives, / the messages, / and errors and trust.",
  "In this lesson: what MCP is, hosts, clients and the three primitives, the messages, and errors and trust.", hold=1)

# beat 1 = the film's scene 14, lines copied verbatim
l(1, "M C P servers. / The Model Context Protocol / is an open standard for connecting AI apps to tools and data.", "MCP servers. The Model Context Protocol is an open standard for connecting AI apps to tools and data.")
l(1, "A server exposes three things: / tools to call, / resources to read, / and prompt templates.", hold=1)
l(1, "Any M C P client can use it. / Build the integration once, / use it in many apps.", "Any MCP client can use it. Build the integration once, use it in many apps.", hold=1)
l(1, "Servers run locally, over standard input and output, / or remotely, over H T T P. / Each one is code you choose to trust.", "Servers run locally, over standard input and output (stdio), or remotely, over HTTP. Each one is code you choose to trust.", hold=0.5)

l(2, "Three roles. / The host is the AI app, / like a code editor.", hold=0.5)
l(2, "Inside it, one client per server.", hold=0.7)
l(2, "Tools are actions the model chooses to call, / like create ticket.", "Tools are actions the model chooses to call, like create_ticket.", hold=0.7)
l(2, "Resources are data the app reads, by U R I, / like a notes file.", "Resources are data the app reads, by URI, like notes://plan.md.", hold=0.7)
l(2, "Prompts are templates the user picks, / like summarise this file.", hold=0.7)

l(3, "Every message is Jason R P C two point oh: / a method, params, and an I D.", "Every message is JSON-RPC 2.0: a method, its params, and an id.")
l(3, "First, initialize. / Client and server agree on the protocol version, / and their capabilities.", hold=0.7)
l(3, "Then a notification: / initialized. / It has no I D, / so no response comes back.", "Then a notification: initialized. It has no id, so no response comes back.", hold=0.7)
l(3, "Tools list returns each tool's name, description, and input schema.", "tools/list returns each tool's name, description and input schema.", hold=0.7)
l(3, "Tools call, add, with a two and b three, / returns the text, five, / with is error, false.", "tools/call add {a: 2, b: 3} returns the text \"5\", with isError: false.", hold=0.7)
l(3, "Over standard I O or H T T P, / the messages are the same.", "Over stdio or over HTTP, the messages are the same.", hold=0.5)

l(4, "Two kinds of errors.", hold=0)
l(4, "Protocol errors are Jason R P C errors: / invalid request, / method not found, / or unknown tool, / each with its own code.",
  "Protocol errors are JSON-RPC errors: invalid request, method not found, or unknown tool, each with its own code.", hold=0.7)
l(4, "But bad arguments to a real tool come back as a tool result, / with is error, true, / and a message the model can read.",
  "But bad arguments to a real tool come back as a tool result, with isError: true, and a message the model can read.", hold=0.7)
l(4, "An I D can be zero, / so check that the key exists, / not that it's truthy.", "An id can be 0, so check that the key exists, not that it's truthy.", hold=0.5)
l(4, "Give each server least privilege, / validate every input, / and require auth for remote servers.", hold=0.7)

l(5, "Recap. / One client per server. / Tools for the model, / resources for the app, / prompts for the user.",
  "Recap. One client per server. Tools for the model, resources for the app, prompts for the user.")
l(5, "Initialize, list, call, / in Jason R P C.", "Initialize, list, call, in JSON-RPC, over stdio or HTTP.")
l(5, "Tool failures are results, / protocol failures are errors. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Tool failures are results, protocol failures are errors. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
