# Narration for the System design film. say = what Kokoro speaks ("/" = short pause); cap = the caption (defaults to say).
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "System design interviews / keep coming back to about twenty ideas.")
l(0, "Each one fixes a real problem: / too much traffic, too much data, or a machine that dies.")
l(0, "And every fix buys one thing / and costs another. / Learn to name both.")

l(1, "Vertical versus horizontal scaling. / Your one server is running out of room.")
l(1, "Scale up: / buy a bigger machine. / Simple, but there's a ceiling, and it's still one box.")
l(1, "Scale out: / add more machines, / and put a load balancer in front.", hold=1.5)
l(1, "The catch: / servers must be stateless, / so any one of them can take any request.")

l(2, "Load balancing. / One address in front, many servers behind.")
l(2, "Round robin hands requests out in turn. / Least connections picks the server doing the least.", hold=1)
l(2, "Consistent hashing sends the same user / to the same server every time.", hold=1)
l(2, "But the balancer is now a single point of failure, / so run two.")

l(3, "Caching. / The same hot data is read again and again.")
l(3, "Keep a copy in memory, / in Reddis or mem cached.", "Keep a copy in memory, in Redis or Memcached.")
l(3, "A cache hit takes about one millisecond. / A miss goes to the database: / fifty.", "A cache hit takes about 1 ms. A miss goes to the database: 50 ms.", hold=1.5)
l(3, "The cost: / stale data. / Knowing when to throw a copy away is the hard part.")

l(4, "Cache strategies. / Cache aside: / the app checks the cache, and on a miss, loads from the database.", "Cache strategies. Cache-aside: the app checks the cache, and on a miss, loads from the database.", hold=1)
l(4, "Write through: / every write goes to the cache and the database together.", "Write-through: every write goes to the cache and the database together.", hold=1)
l(4, "Write back: / write to the cache now, the database later. / Fast, but a crash loses data.", "Write-back: write to the cache now, the database later. Fast, but a crash loses data.", hold=1)
l(4, "When it's full, evict: / L R U drops the least recently used, / L F U the least frequently used.", "When it's full, evict: LRU drops the least recently used, LFU the least frequently used.")

l(5, "Content delivery networks. / Your users are far from your server.")
l(5, "A C D N copies your images, video and scripts / to edge servers near every user.", "A CDN copies your images, video and scripts to edge servers near every user.", hold=1)
l(5, "A trip across the world: / two hundred milliseconds. / To the nearest edge: twenty.", "A trip across the world: 200 ms. To the nearest edge: 20 ms.", hold=1)
l(5, "The cost: / you pay for the network, / and changes take time to purge from every edge.")

l(6, "Sequel versus No sequel.", "SQL vs NoSQL.")
l(6, "Sequel databases store tables, / with joins, and acid transactions.", "SQL databases store tables, with joins and ACID transactions.", hold=1)
l(6, "No sequel stores come in four shapes: / key value, document, wide column, and graph.", "NoSQL stores come in four shapes: key-value, document, wide-column and graph.", hold=1)
l(6, "They scale out more easily, / but give up some joins and some consistency.")

l(7, "Database indexing. / Without an index, a lookup scans every row.")
l(7, "A B tree keeps keys sorted, / so a lookup walks down a few levels instead.", "A B-tree keeps keys sorted, so a lookup walks down a few levels instead.", hold=1.5)
l(7, "A million rows, / about three hops instead of a million reads.", "A million rows: about 3 hops instead of a million reads.")
l(7, "The cost: / every write must update the index too, / and it takes space.")

l(8, "Replication. / Keep copies of the data on several machines.")
l(8, "Writes go to the leader. / Followers copy them, and serve the reads.", hold=1.5)
l(8, "If the leader dies, / a follower takes over.", hold=1)
l(8, "The cost: / replication lag. / Read from a follower too soon, and you get old data.")

l(9, "Sharding. / The data no longer fits on one machine.")
l(9, "Split it by a key. / Users A to H on shard one, I to P on shard two, and so on.", "Split it by a key. Users A–H on shard 1, I–P on shard 2, and so on.", hold=1.5)
l(9, "Each shard holds less, / and takes a share of the load.")
l(9, "The cost: / queries across shards, / moving data when you reshard, / and one hot key melting one shard.")

l(10, "Consistent hashing. / With hash mod n, adding one server moves almost every key.", "Consistent hashing. With hash mod N, adding one server moves almost every key.")
l(10, "Instead, put servers and keys on a ring. / Each key belongs to the next server clockwise.", hold=1.5)
l(10, "Add a server, / and only the keys just behind it move: / about one in n.", "Add a server, and only the keys just behind it move: about 1/N.", hold=1)
l(10, "Use virtual nodes, / many points per server, / so the load stays even.")

l(11, "The cap theorem. / Consistency, availability, and partition tolerance.", "The CAP theorem. Consistency, Availability, Partition tolerance.")
l(11, "A network partition cuts your cluster in two. / Partitions will happen.", hold=1)
l(11, "Now choose. / Refuse requests until it heals, and stay consistent. / Or keep answering, and risk stale data.", hold=1.5)
l(11, "Banks lean consistent. / Social feeds lean available.")

l(12, "Consistency models. / After a write, what does the next read see?")
l(12, "Strong consistency: / every read sees the latest write. / Every copy must agree first.", hold=1)
l(12, "Eventual consistency: / copies catch up soon, / and a read might be briefly old.", hold=1.5)
l(12, "Read your writes / is the middle ground users notice. / Strong is safer, but slower.", "Read-your-writes is the middle ground users notice. Strong is safer, but slower.")

l(13, "Message queues. / A sudden spike of work hits your servers.")
l(13, "Put a queue in between. / Producers drop messages in, / workers take them out at their own pace.", hold=1.5)
l(13, "Kafka, Rabbit M Q, S Q S. / The spike becomes a backlog, not an outage.", "Kafka, RabbitMQ, SQS. The spike becomes a backlog, not an outage.", hold=1)
l(13, "The cost: / ordering, retries, / and messages that arrive twice.")

l(14, "Pub sub, and event driven design.", "Pub/sub and event-driven design.")
l(14, "A service publishes one event: / order placed.", hold=0.5)
l(14, "Email, billing and analytics / each subscribe, and react on their own.", hold=1.5)
l(14, "Adding a subscriber changes nothing upstream. / But the flow gets harder to trace.")

l(15, "Rate limiting. / One client is flooding your A P I.", "Rate limiting. One client is flooding your API.")
l(15, "Token bucket: / tokens drip in at a steady rate. / Each request spends one.", hold=1)
l(15, "Bucket empty? / The request is rejected, / with error four twenty nine.", "Bucket empty? The request is rejected, with error 429.", hold=1.5)
l(15, "Across many servers, / the counters must live in shared state, like Reddis.", "Across many servers, the counters must live in shared state, like Redis.")

l(16, "Proxies and A P I gateways.", "Proxies and API gateways.")
l(16, "A forward proxy sits with the clients. / A reverse proxy sits in front of the servers.", hold=1)
l(16, "A gateway is a smart reverse proxy: / it checks auth, limits rates, and routes each path to its service.", hold=1.5)
l(16, "Everything passes through it, / so it can become the bottleneck.")

l(17, "Availability and redundancy. / Find every single point of failure.")
l(17, "Run two of everything, / so when one dies, the other takes over.", hold=1.5)
l(17, "Three nines, ninety nine point nine percent, / still allows almost nine hours down a year.", "Three nines, 99.9%, still allows almost 9 hours down a year.", hold=1)
l(17, "Four nines: under an hour. / Each extra nine costs far more.", "Four nines: under an hour. Each extra nine costs far more.")

l(18, "Latency versus throughput. / Latency is the time for one request.")
l(18, "Throughput is how many requests per second.", hold=1)
l(18, "Look at percentiles, not averages. / P fifty is typical. / P ninety nine is your slowest one percent.", "Look at percentiles, not averages. p50 is typical. p99 is your slowest 1%.", hold=1)
l(18, "Batching raises throughput, / but each request waits longer.")

l(19, "Back of the envelope estimation. / State your assumptions, then multiply.")
l(19, "A U R L shortener: / one hundred million new links a month.", "A URL shortener: 100 million new links a month.", hold=0.5)
l(19, "Times twelve months, / times five years, / times five hundred bytes each.", "× 12 months × 5 years × 500 bytes each.", hold=1.5)
l(19, "About three terabytes. / And forty writes a second.", "About 3 TB. And about 40 writes a second.")

l(20, "Observability. / Something is slow, and you need to know where.")
l(20, "Logs say what happened. / Metrics say how much. / Traces follow one request across every service.", hold=1.5)
l(20, "Alerts wake someone up / when a metric crosses a line.", hold=1)
l(20, "The cost: / storage, / and noise. / Alert on symptoms users feel.")

l(21, "Twenty concepts. / For each: the problem it solves, / and the price it charges.", "20 concepts. For each: the problem it solves, and the price it charges.")
l(21, "In the interview, / say the trade off out loud / before anyone asks.", "In the interview, say the trade-off out loud before anyone asks.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
