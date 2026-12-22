# Narration for the Microservices film. say = what Kokoro speaks ("/" = short pause); cap = the caption (defaults to say).
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Microservices split one big application / into small services that talk over the network.")
l(0, "That buys independent teams, deploys and scaling, / and it costs you a distributed system.")
l(0, "Here are twenty concepts you need: / what each one solves, and what it costs.")

l(1, "Monolith versus microservices. / A monolith is one deployable: one build, one database.")
l(1, "Change one line, / and you redeploy and scale the whole thing.")
l(1, "Microservices deploy and scale independently. / Only the busy service gets more copies.", hold=1.5)
l(1, "The price: network calls, / and data spread across many stores.")

l(2, "Service boundaries. / Where do you cut?")
l(2, "Not by technical layer: / a U I service, a logic service, a data service. / Every feature then touches all three.", "Not by technical layer: a UI service, a logic service, a data service. Every feature then touches all three.")
l(2, "Cut by business capability: / orders, payments, inventory, shipping. / Domain driven design calls each one a bounded context.", hold=1)
l(2, "Good boundaries mean a change lands in one service.")

l(3, "Database per service. / Each service owns its data, and nobody else touches its tables.")
l(3, "A shared database couples everyone: / one schema change can break five teams.", hold=1)
l(3, "Need another service's data? / Ask its A P I, or listen to its events.", "Need another service's data? Ask its API, or listen to its events.")
l(3, "The cost: no joins across services, / and no single transaction.")

l(4, "Synchronous communication. / One service calls another and waits: rest or G R P C.", "Synchronous communication. One service calls another and waits: REST or gRPC.")
l(4, "Orders calls payments, / and payments calls fraud check.")
l(4, "If fraud check is down, / payments fails, and so does orders.", hold=1.5)
l(4, "Simple to reason about, / but it couples availability: / the chain is only as up as its weakest link.")

l(5, "Asynchronous communication. / Services publish events to a broker, like Kafka or Rabbit M Q.", "Asynchronous communication. Services publish events to a broker, like Kafka or RabbitMQ.")
l(5, "Orders publishes: order placed. / It doesn't wait for anyone.")
l(5, "Email, billing and analytics each consume the event / in their own time.", hold=1.5)
l(5, "Decoupled and resilient, / but eventually consistent, and harder to trace.")

l(6, "A P I gateway. / Clients shouldn't need to know fifty service addresses.", "API gateway. Clients shouldn't need to know fifty service addresses.")
l(6, "One front door: / it routes each request to the right service.")
l(6, "It also checks auth, / enforces rate limits, / and can merge several calls into one response.", hold=1)
l(6, "Keep it thin: / routing and policy, not business logic.")

l(7, "Service discovery. / Instances come and go, and their addresses change.")
l(7, "Each instance registers itself in a registry / and sends heartbeats.")
l(7, "Callers ask the registry where payments lives today. / Dead instances drop out.", hold=1)
l(7, "Consul, Eureka, / or Kubernetes D N S does it for you.", "Consul, Eureka, or Kubernetes DNS does it for you.")

l(8, "Load balancing. / A service runs as several identical instances.")
l(8, "Spread requests across them: / round robin, or least connections.", hold=1.5)
l(8, "Server side, a balancer sits in front. / Client side, the caller picks from the registry list.")
l(8, "Unhealthy instances / are taken out of rotation.")

l(9, "Circuit breaker. / When a dependency is failing, stop hammering it.")
l(9, "Closed: calls flow normally. / After too many failures, the breaker trips open.", hold=1)
l(9, "Open: calls fail fast, / or return a fallback, with no waiting.", hold=1)
l(9, "After a cool down, half open: / let a trial call through. / Success closes it again.")

l(10, "Retries, timeouts and backoff. / Networks fail briefly, so retry, but carefully.")
l(10, "Always set a timeout. / A call that never returns ties up threads forever.")
l(10, "Back off exponentially: / wait one, two, four, eight, / plus random jitter so clients don't retry in lockstep.", "Back off exponentially: wait 1, 2, 4, 8, plus random jitter so clients don't retry in lockstep.", hold=1)
l(10, "Only retry idempotent calls. / Retrying a payment could charge twice.")

l(11, "The saga pattern. / One business action spans several services, / and there is no global transaction.")
l(11, "So chain local transactions: / create order, take payment, reserve stock.", hold=1)
l(11, "If reserving stock fails, / run compensating steps backwards: / refund the payment, cancel the order.", hold=1.5)
l(11, "Choreographed by events, or run by an orchestrator. / Each step must be undoable.")

l(12, "Event sourcing. / Instead of storing the current state, / store every change as an event.")
l(12, "Account opened. Deposited one hundred. / Withdrew thirty. Deposited fifty.", "Account opened. Deposited 100. Withdrew 30. Deposited 50.")
l(12, "Replay the events in order / to rebuild the state: / a balance of one hundred and twenty.", "Replay the events in order to rebuild the state: a balance of 120.", hold=1)
l(12, "You get a full audit trail and time travel, / but you need snapshots, and schemas that evolve.")

l(13, "C Q R S. / Command query responsibility segregation.", "CQRS. Command Query Responsibility Segregation.")
l(13, "Writes go to a model built for rules and consistency.")
l(13, "Changes flow to a separate read model, / shaped for fast queries and scaled on its own.", hold=1.5)
l(13, "Great when reads dwarf writes, / but the read side lags slightly behind.")

l(14, "The outbox pattern. / Save an order, then publish an event. / What if the publish fails?")
l(14, "You either lose the event, / or publish one for an order that was never saved.")
l(14, "Instead, write the order and the event / to an outbox table, in the same transaction.", hold=1)
l(14, "A relay reads the outbox and publishes. / At least once, so consumers must handle duplicates.")

l(15, "Containers. / It works on my machine, is not a deployment strategy.", "Containers. \"It works on my machine\" is not a deployment strategy.")
l(15, "Docker packs the code, runtime and libraries / into one image.")
l(15, "The same image runs in dev, / in test, / and in production.", hold=1.5)
l(15, "Lightweight and fast to start, / because containers share the host's kernel.", "Lightweight and fast to start, because containers share the host's kernel.")

l(16, "Orchestration. / Hundreds of containers need a conductor: Kubernetes.")
l(16, "You declare what you want: three copies of payments. / It schedules them onto nodes.", hold=1)
l(16, "A container crashes? / It restarts it. / A node dies? It moves the work.", hold=1)
l(16, "It scales on load, / and rolls out new versions without downtime.")

l(17, "Configuration and secrets. / Never bake settings into the code.")
l(17, "The same image gets different config / in each environment: / from environment variables or config maps.")
l(17, "Passwords and keys live in a vault, / injected at runtime, rotated, / and never committed to git.", hold=1)
l(17, "Build once, configure everywhere.")

l(18, "Distributed tracing. / One click can touch ten services. / Where did the time go?")
l(18, "The gateway stamps a trace I D. / Every service passes it along and records a span.", "The gateway stamps a trace ID. Every service passes it along and records a span.", hold=1)
l(18, "Jaeger lines the spans up on a timeline. / The slow one stands out.", hold=1)
l(18, "Open Telemetry is the standard way / to instrument your services.", "OpenTelemetry is the standard way to instrument your services.")

l(19, "Centralised logging and monitoring. / You can't log in to fifty containers one by one.")
l(19, "Ship every log to one place: / the E L K stack, / searchable by trace I D.", "Ship every log to one place: the ELK stack, searchable by trace ID.")
l(19, "Prometheus scrapes metrics, / Grafana graphs them, / and alerts fire on error rate and latency.", hold=1)
l(19, "Health checks tell the platform / which instances are alive, and ready.")

l(20, "C I C D. / Each service has its own pipeline: / build, test, ship, on every merge.", "CI/CD. Each service has its own pipeline: build, test, ship, on every merge.")
l(20, "Blue green: / run the new version beside the old, / then switch all traffic at once.", "Blue-green: run the new version beside the old, then switch all traffic at once.", hold=1)
l(20, "Canary: / send five percent of traffic to the new version, / watch the metrics, then widen.", "Canary: send 5% of traffic to the new version, watch the metrics, then widen.", hold=1.5)
l(20, "Rolling: / replace instances a few at a time. / Every strategy needs a fast rollback.")

l(21, "Twenty concepts. / Split by business capability, / give each service its own data, / and design for failure.", "20 concepts. Split by business capability, give each service its own data, and design for failure.")
l(21, "And remember: / start with a modular monolith, / and split when you must.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
