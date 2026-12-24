# Lesson video apis-12 · HTTPS / TLS. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twelve. / H T T P S and T L S.", "Lesson 12: HTTPS / TLS.")
l(0, "In this lesson: / identity, / certificates, / wildcards, / the handshake, / and H T T P S only.",
  "In this lesson: identity, certificates, wildcards, the handshake, and HTTPS only.")

# beat 1 = the film's scene 12, narration verbatim
l(1, "H T T P S. / On the open network, anyone in the middle can read plain H T T P.", "HTTPS. On the open network, anyone in the middle can read plain HTTP.", hold=0.5)
l(1, "T L S encrypts everything in a private tunnel.", "TLS encrypts everything in a private tunnel.", hold=1)
l(1, "And the server shows a certificate, / signed by an authority, / proving it really is the site you asked for.", hold=1)
l(1, "Encryption plus identity. / Every A P I should use it.", "Encryption plus identity. Every API should use it.")

l(2, "Checking the certificate. / The chain must lead to a root the client trusts, / the dates must be valid, / and it must not be revoked.", "Checking the certificate. The chain must lead to a trusted root, the dates must be valid, and it must not be revoked.", hold=0.5)
l(2, "And a subject alternative name must cover the host you dialled.", "And a Subject Alternative Name (SAN) must cover the host you dialled: api.shop.com.", hold=0.5)
l(2, "Set verify equals false, / and an attacker in the middle can show any certificate. / You'd be encrypting to the attacker.", "Set verify=False, and an attacker in the middle can show any certificate. You'd be encrypting to the attacker.", hold=0.5)
l(2, "Never turn it off. / Fix the trust store, or the host name, instead.", "Never turn it off. Fix the trust store, or the hostname, instead.")

l(3, "Wildcards. / Star dot example dot com covers exactly one label: / api dot example dot com.", "Wildcards. *.example.com covers exactly one label: api.example.com.", hold=0.5)
l(3, "Not example dot com, / and not a dot b dot example dot com. / List the bare domain separately.", "Not example.com, and not a.b.example.com. List the bare domain separately.", hold=0.5)
l(3, "The star must be the whole left label: / f star never matches, / and star dot com matches nothing. / Compare without case, / ignoring a trailing dot.", "* must be the whole left label: f*.example.com never matches; *.com matches nothing. Ignore case and a trailing dot.", hold=0.5)

l(4, "The handshake. / T L S one point three takes one round trip, / and makes fresh keys for each session.", "The handshake. TLS 1.3 takes one round trip, and makes fresh keys for each session.", hold=0.5)
l(4, "That's forward secrecy: / if the server's key leaks next year, / today's recorded traffic stays secret.", "That's forward secrecy: if the server's key leaks next year, today's recorded traffic stays secret.", hold=0.5)
l(4, "Zero round trip resumption sends early data, / but it can be replayed. / Only idempotent requests, / never a payment.", "0-RTT resumption sends early data, but it can be replayed. Only idempotent requests, never a payment.", hold=1)
l(4, "Mutual T L S adds a client certificate, / for calls between internal services.", "Mutual TLS (mTLS) adds a client certificate, for calls between internal services.", hold=0.5)

l(5, "H T T P S only. / A P I servers reject plain H T T P. / Browsers get a redirect and H S T S.", "HTTPS only. API servers reject plain HTTP. Browsers get a redirect and HSTS (Strict-Transport-Security).", hold=0.5)
l(5, "Turn off T L S one point oh and one point one.", "Turn off TLS 1.0 and 1.1. Allow 1.2 and 1.3.", hold=0.5)
l(5, "Certificates expire, often after ninety days, / so automate renewal, / and alert before the date.", "Certificates expire, often after 90 days, so automate renewal, and alert before the date.", hold=1)

l(6, "Recap. / Check the chain, the dates, and the name, / and never turn verification off.", "Recap. Check the chain, the dates and the name, and never turn verification off.")
l(6, "A star covers one label. / Fresh keys give forward secrecy, / and zero round trip data is only for idempotent calls.", "A * covers one label. Fresh keys give forward secrecy; 0-RTT data is only for idempotent calls.")
l(6, "Reject plain H T T P, and automate renewal. / Now: the quiz, the exercises, the assignment, and the code problem.", "Reject plain HTTP, and automate renewal. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
