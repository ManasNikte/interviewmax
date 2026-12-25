"""python3 tools/content/dsa_build.py

Builds the DSA course ("DSA: 20 patterns"):
  content/lessons/dsa.json   - 20 lessons (summary, key points, quiz, assignment)
  content/problems/dsa.json  - one coding problem per lesson (JS + Python starter and reference solution)

Expected test outputs are NOT typed by hand: each test lists only its arguments, and the expected value is computed by
running the Python reference solution through the browser's own harness (assets/js/runner/harness.py). Where a
simple brute force exists it is run too, and the build stops if the two disagree. The build also checks that the
Python starter fails at least one test. Run node tools/validate.mjs dsa afterwards to check the JS solutions agree.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "assets/js/runner"))
import harness  # noqa: E402

LESSONS = []
PROBLEMS = []


def lesson(num, title, summary, key_points, quiz, assignment, problem_id):
    LESSONS.append({
        "id": f"dsa-{num:02d}", "title": title, "summary": summary, "keyPoints": key_points,
        "quiz": [spread(k + num, q, o, a, w) for k, (q, o, a, w) in enumerate(quiz)],
        "assignment": assignment, "problem": problem_id,
    })


def spread(seed, q, options, answer, why):
    """Move the correct option to a position that varies across questions, so answers are not always 'B'."""
    others = [o for i, o in enumerate(options) if i != answer]
    pos = (seed * 3 + 1) % len(options)
    opts = others[:pos] + [options[answer]] + others[pos:]
    return {"q": q, "options": opts, "answer": pos, "why": why}


def assignment(title, brief, deliverables, rubric, *, steps=None, minutes=None, template=None):
    a = {"title": title, "brief": brief, "deliverables": deliverables, "rubric": rubric}
    if steps: a["steps"] = steps
    if minutes: a["minutes"] = minutes
    if template: a["template"] = template
    return a


def problem(num, slug, title, difficulty, *, fn=None, cls=None, params=None, statement, constraints, hints,
            starter, solution, tests, samples=2, compare="exact", brute=None, explain=None):
    """tests: list of arg-lists (function) or op-lists (class). The first `samples` tests are shown as samples."""
    p = {"id": f"dsa-{num:02d}-{slug}", "lesson": f"dsa-{num:02d}", "title": title, "difficulty": difficulty}
    if cls:
        p.update({"kind": "class", "class": {"javascript": cls, "python": cls}})
    else:
        p.update({"kind": "function", "function": {"javascript": fn[0], "python": fn[1]}, "params": params})
    p.update({"statement": statement.strip(), "examples": [], "constraints": constraints, "hints": hints,
              "starter": starter, "solution": solution, "compare": compare})
    key = "ops" if cls else "args"
    raw = [{key: t, "expected": None} for t in tests]
    res = json.loads(harness.run(json.dumps(p), solution["python"], json.dumps(raw)))
    out = []
    for i, (t, r) in enumerate(zip(tests, res)):
        if "error" in r:
            sys.exit(f"{p['id']}: reference solution crashed on test {i + 1}: {r['error']}")
        exp = r["got"]
        if brute is not None:
            want = brute(*json.loads(json.dumps(t)))
            if not harness.equal(exp, want, compare):
                sys.exit(f"{p['id']}: solution {exp} != brute force {want} on test {i + 1} {t}")
        tt = {key: t, "expected": exp}
        if i < samples:
            tt["sample"] = True
        out.append(tt)
    p["tests"] = out
    # examples come from the sample tests so they can never drift from the real expected values
    for i, t in enumerate(out[:samples]):
        if cls:
            inp = " -> ".join(f"{o[0]}({', '.join(json.dumps(a) for a in o[1:])})" for o in t["ops"])
        else:
            inp = ", ".join(f"{n} = {json.dumps(a)}" for n, a in zip(params, t["args"]))
        ex = {"input": inp, "output": json.dumps(t["expected"])}
        if explain and i < len(explain) and explain[i]:
            ex["explain"] = explain[i]
        p["examples"].append(ex)
    # the starter must not pass by accident
    sres = json.loads(harness.run(json.dumps(p), starter["python"], json.dumps(out)))
    if all(r["ok"] for r in sres):
        sys.exit(f"{p['id']}: Python starter passes every test")
    assert 6 <= len(out) <= 12, (p["id"], len(out))
    PROBLEMS.append(p)
    return p["id"]


def py_stub(name, params):
    return f"def {name}({', '.join(params)}):\n    # your code here\n    pass\n"


def js_stub(name, params):
    return f"function {name}({', '.join(params)}) {{\n  // your code here\n}}\n"


def stubs(js, py, params):
    return {"javascript": js_stub(js, params), "python": py_stub(py, params)}


# ----------------------------------------------------------------------------------------------------------------
# Shared helpers given to the learner in starters (linked lists and trees arrive as JSON arrays)
# ----------------------------------------------------------------------------------------------------------------
PY_LIST = r"""class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def build_list(values):
    dummy = ListNode(0)
    tail = dummy
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next


def to_array(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out
"""
JS_LIST = r"""class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}

function buildList(values) {
  const dummy = new ListNode(0);
  let tail = dummy;
  for (const v of values) { tail.next = new ListNode(v); tail = tail.next; }
  return dummy.next;
}

function toArray(head) {
  const out = [];
  for (; head; head = head.next) out.push(head.val);
  return out;
}
"""
PY_TREE = r"""class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def build_tree(values):
    # level-order array with None for missing children, e.g. [3, 9, 20, None, None, 15, 7]
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue, i = [root], 1
    for node in queue:
        if i < len(values) and values[i] is not None:
            node.left = TreeNode(values[i])
            queue.append(node.left)
        i += 1
        if i < len(values) and values[i] is not None:
            node.right = TreeNode(values[i])
            queue.append(node.right)
        i += 1
        if i >= len(values):
            break
    return root
"""
JS_TREE = r"""class TreeNode {
  constructor(val, left = null, right = null) { this.val = val; this.left = left; this.right = right; }
}

// level-order array with null for missing children, e.g. [3, 9, 20, null, null, 15, 7]
function buildTree(values) {
  if (!values.length || values[0] === null) return null;
  const root = new TreeNode(values[0]);
  const queue = [root];
  let i = 1;
  for (let q = 0; q < queue.length && i < values.length; q++) {
    const node = queue[q];
    if (i < values.length && values[i] !== null) { node.left = new TreeNode(values[i]); queue.push(node.left); }
    i++;
    if (i < values.length && values[i] !== null) { node.right = new TreeNode(values[i]); queue.push(node.right); }
    i++;
  }
  return root;
}
"""
JS_HEAP = r"""class MinHeap {
  // less(a, b) is true when a should come out before b
  constructor(less) { this.a = []; this.less = less; }
  get size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(x) {
    const a = this.a; a.push(x);
    for (let i = a.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]]; i = p;
    }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]]; i = m;
      }
    }
    return top;
  }
}
"""


def py_tree_brute_levels(values):
    """reference tree builder for brute-force checks: returns dict index->(left_idx,right_idx) style nodes"""
    if not values or values[0] is None:
        return None
    nodes = [{"val": values[0], "l": None, "r": None}]
    queue, i, q = [nodes[0]], 1, 0
    while q < len(queue) and i < len(values):
        n = queue[q]; q += 1
        for side in ("l", "r"):
            if i < len(values) and values[i] is not None:
                c = {"val": values[i], "l": None, "r": None}
                n[side] = c; queue.append(c)
            i += 1
    return nodes[0]


# =================================================================================================================
# 01 Two pointers
# =================================================================================================================
def brute_pair(nums, target):
    pairs = [[i, j] for i in range(len(nums)) for j in range(i + 1, len(nums)) if nums[i] + nums[j] == target]
    assert len(pairs) <= 1, ("test must have at most one pair", nums, target)
    return pairs[0] if pairs else []


p01 = problem(1, "pair-sum", "Pair with target sum", "Easy", fn=("pairSum", "pair_sum"), params=["numbers", "target"],
    statement="""
You are given an array `numbers` sorted in ascending order and an integer `target`. Return the indices `[i, j]` (0-based, `i < j`) of the two numbers that add up to `target`, or `[]` if no such pair exists.

Every input has at most one valid pair. Use O(1) extra space: no hash map. Start one pointer at each end and move them toward each other.
""",
    constraints=["0 <= numbers.length <= 10^4", "numbers is sorted ascending (duplicates allowed)", "-10^9 <= numbers[i], target <= 10^9", "At most one pair sums to target"],
    hints=["If the sum of the two ends is too small, which end can never be part of the answer?",
           "Sum too small: move the left pointer right. Sum too big: move the right pointer left. Stop when they meet."],
    starter=stubs("pairSum", "pair_sum", ["numbers", "target"]),
    solution={"python": r"""def pair_sum(numbers, target):
    lo, hi = 0, len(numbers) - 1
    while lo < hi:
        s = numbers[lo] + numbers[hi]
        if s == target:
            return [lo, hi]
        if s < target:
            lo += 1   # numbers[lo] is too small even with the largest partner
        else:
            hi -= 1   # numbers[hi] is too big even with the smallest partner
    return []
""", "javascript": r"""function pairSum(numbers, target) {
  let lo = 0, hi = numbers.length - 1;
  while (lo < hi) {
    const s = numbers[lo] + numbers[hi];
    if (s === target) return [lo, hi];
    if (s < target) lo++;   // numbers[lo] is too small even with the largest partner
    else hi--;              // numbers[hi] is too big even with the smallest partner
  }
  return [];
}
"""},
    tests=[[[1, 2, 4, 7, 11], 15], [[1, 2, 3], 10], [[2, 3], 5], [[], 5], [[5], 10], [[-8, -3, 0, 4, 9], -4],
           [[2, 2, 5], 4], [[1, 3, 5, 7, 9, 20], 29], [[-1000000000, 1, 999999999], 1000000000], [[0, 0], 0]],
    brute=brute_pair, explain=["4 + 11 = 15, at indices 2 and 4.", "No two numbers add up to 10."])

lesson(1, "Two pointers",
    "Two pointers walks two indices through a sequence, usually from both ends inward or both forward at different speeds, so one linear pass replaces a nested loop. Reach for it when the input is sorted (or can be sorted) and you are looking for a pair, a partition, or an in-place rewrite. Each step discards at least one candidate for good, which is what makes it O(n) time with O(1) extra space.",
    ["Sorted input plus 'find a pair or triple' is the classic cue: pair sum, 3-sum, container with most water.",
     "Opposite-ends pointers move inward: sum too small means the left value can never work, so advance left.",
     "Same-direction pointers (read/write) rewrite arrays in place: remove duplicates, move zeroes, partition.",
     "Correctness rests on an invariant: every pair you skip has been proven impossible, not merely unlikely.",
     "Cost is O(n) after an O(n log n) sort if the input is not already sorted; 3-sum becomes O(n^2), not O(n^3)."],
    [("In a sorted array, numbers[lo] + numbers[hi] is less than the target. Why is it safe to increment lo?",
      ["Because numbers[lo] paired with any index below hi gives an even smaller sum, so numbers[lo] is in no valid pair",
       "Because the array has no duplicates", "Because hi has already been checked against every element",
       "Because incrementing lo always increases the sum by exactly one"], 0,
      "numbers[hi] is the largest partner still available. If even that is too small, numbers[lo] cannot be in any answer, so dropping it loses nothing."),
     ("What is the time and extra space of two-pointer pair sum on an already sorted array of n numbers?",
      ["O(n log n) time, O(1) space", "O(n^2) time, O(1) space", "O(n) time, O(1) space", "O(n) time, O(n) space"], 2,
      "Each step moves one pointer inward, so there are at most n steps and only two indices are stored. The hash-map version is also O(n) time but needs O(n) space."),
     ("You must remove duplicates from a sorted array in place and return the new length. Which shape of two pointers fits?",
      ["Opposite ends moving inward", "A slow write pointer and a fast read pointer moving the same way",
       "Two pointers in two different arrays", "A pointer that doubles its step each time"], 1,
      "The read pointer scans every element; the write pointer only advances when it sees a new value, so the prefix up to it is the deduplicated array."),
     ("For 3-sum (all unique triples summing to zero) the standard approach sorts, then for each i runs two pointers on the rest. Complexity?",
      ["O(n)", "O(n log n)", "O(n^3)", "O(n^2)"], 3,
      "Sorting is O(n log n), then n outer iterations each run an O(n) two-pointer scan, giving O(n^2) overall, down from the O(n^3) brute force.")],
    assignment("Trace two-pointer pair sum by hand",
        "You'll run the two-pointer pair-sum algorithm by hand on a small sorted array, explain why it can't miss the answer, and compare its work with the brute-force double loop. Write everything in the box below: plain-text tables are fine.",
        ["The trace table: step, lo, hi, numbers[lo], numbers[hi], sum, action (one row per step)",
         "The loop invariant, in one sentence",
         "Why the array must be sorted, with a small unsorted counter-example",
         "Comparison counts: two pointers vs brute force",
         "Four edge cases, each with its input and expected return value"],
        ["The trace returns [2, 3] (values 1 and 2) after 6 comparisons",
         "The brute force needs 12 comparisons to reach the same pair (6 + 5 + 1)",
         "The invariant says every pair with an index outside lo..hi has already been ruled out",
         "The counter-example shows a pointer move throwing away the only correct pair",
         "Edge cases: [] returns []; [5] returns []; [2, 2, 3] with target 4 returns [0, 1]; a no-pair input returns []"],
        minutes=25,
        steps=[
            "Use `numbers = [-4, -1, 1, 2, 5, 8, 11]` (indices 0 to 6) and `target = 3`. The function returns the indices `[i, j]` (with `i < j`) of two numbers that add up to `target`, or `[]` if there are none, exactly like this lesson's code problem.",
            "**Trace it.** Start with `lo = 0` and `hi = 6`. Each step, compute `sum = numbers[lo] + numbers[hi]`: if `sum == target`, return `[lo, hi]`; if `sum < target`, move `lo` one right; if `sum > target`, move `hi` one left. If `lo` reaches `hi`, return `[]`. Write one table row per step.",
            "**State the invariant.** In one sentence, say what is true at the start of every step that guarantees the answer, if there is one, is still between `lo` and `hi`.",
            "**Explain why sorting matters.** In two or three sentences, say which step of the trace relies on the order. Then give a small unsorted array and target where the same rules return the wrong answer.",
            "**Count the work.** A comparison is one check of a sum against the target. Count the comparisons your trace made. Then count the brute force's: it checks the pairs (0,1), (0,2), ... (0,6), then (1,2), (1,3), ... in that order and stops at the first match.",
            "**List four edge cases** with the input and the expected return value: an empty array, a single element, an array with a duplicate (for example `[2, 2, 3]` with target 4), and an array where no pair adds up.",
        ],
        template="""Trace (numbers = [-4, -1, 1, 2, 5, 8, 11], target = 3)
step | lo | hi | numbers[lo] | numbers[hi] | sum | action
1    | 0  | 6  | -4          | 11          | 7   | 7 > 3, so hi = 5
2    |    |    |             |             |     |

Invariant:

Why it must be sorted (and a counter-example):

Comparisons: two pointers =    brute force =

Edge cases (input -> expected return):
1.
2.
3.
4.
"""),
    p01)

# =================================================================================================================
# 02 Sliding window
# =================================================================================================================
def brute_unique(s):
    best = 0
    for i in range(len(s)):
        seen = set()
        for j in range(i, len(s)):
            if s[j] in seen:
                break
            seen.add(s[j])
            best = max(best, j - i + 1)
    return best


p02 = problem(2, "longest-unique-substring", "Longest substring without repeats", "Medium",
    fn=("longestUnique", "longest_unique"), params=["s"],
    statement="""
Given a string `s`, return the length of the longest contiguous substring in which no character appears twice.

Aim for one pass over the string: keep a window `[lo, i]` with no repeats, and when the new character is already inside the window, jump `lo` past its previous position.
""",
    constraints=["0 <= s.length <= 5 * 10^4", "s may contain letters, digits, spaces and symbols"],
    hints=["Track the last index where each character was seen.",
           "When s[i] was last seen at index k >= lo, the window must start at k + 1. Never move lo backwards (think of \"abba\")."],
    starter=stubs("longestUnique", "longest_unique", ["s"]),
    solution={"python": r"""def longest_unique(s):
    last = {}          # char -> last index seen
    lo = best = 0
    for i, ch in enumerate(s):
        if ch in last and last[ch] >= lo:
            lo = last[ch] + 1          # shrink: jump past the previous copy
        last[ch] = i
        best = max(best, i - lo + 1)
    return best
""", "javascript": r"""function longestUnique(s) {
  const last = new Map(); // char -> last index seen
  let lo = 0, best = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (last.has(ch) && last.get(ch) >= lo) lo = last.get(ch) + 1; // jump past the previous copy
    last.set(ch, i);
    best = Math.max(best, i - lo + 1);
  }
  return best;
}
"""},
    tests=[["abcabcbb"], ["bbbbb"], ["pwwkew"], [""], ["a"], ["abba"], ["dvdf"], [" "], ["abcdefghij"], ["tmmzuxt"],
           ["au b!au"], ["aab"]],
    samples=3, brute=brute_unique,
    explain=["\"abc\" has length 3.", "Every window with two characters repeats 'b'.", "\"wke\"; note \"pwke\" is not contiguous."])

lesson(2, "Sliding window",
    "A sliding window keeps a contiguous range [lo, hi] over an array or string and updates an aggregate (sum, counts, distinct set) as the right edge grows and the left edge shrinks. The cue is 'longest / shortest / count of contiguous subarrays or substrings that satisfy a condition'. Each index enters and leaves the window at most once, so the cost is O(n) time plus O(k) space for the window's bookkeeping.",
    ["Fixed-size window: add a[hi], remove a[hi-k], read the answer; no inner loop needed.",
     "Variable-size window: grow hi every step, then shrink lo while the window is invalid (or while it is still valid, for 'shortest').",
     "It only works when validity is monotonic: shrinking a valid window keeps it valid (or growing an invalid one keeps it invalid).",
     "With negative numbers, 'sum <= k' is not monotonic, so switch to prefix sums plus a hash map or deque.",
     "Amortised O(n): lo and hi each move at most n times, even though there is a while loop inside the for loop."],
    [("Why is the variable-size sliding window O(n) even though it has a while loop nested inside a for loop?",
      ["The while loop runs at most once per iteration", "lo only moves forward, so across the whole run it moves at most n times",
       "The window size is bounded by a constant", "Hash map operations are O(1)"], 1,
      "Amortised analysis: hi advances n times and lo advances at most n times in total, so total work is O(2n)."),
     ("Which problem is NOT a good fit for a plain sliding window?",
      ["Longest substring with at most k distinct characters", "Maximum sum of any subarray of length exactly k",
       "Shortest subarray with sum >= S when all numbers are positive", "Count subarrays whose sum equals k when numbers can be negative"], 3,
      "With negatives, growing the window can lower the sum, so you cannot decide which edge to move. Use prefix sums and a hash map of counts instead."),
     ("In the longest-substring-without-repeats problem on \"abba\", what goes wrong if you always set lo = last[ch] + 1 without checking last[ch] >= lo?",
      ["Nothing, the answer is still 2", "lo moves backwards to 1 when the final 'a' arrives, giving the wrong answer 3",
       "It throws an index error", "The window becomes empty and returns 0"], 1,
      "At i = 3, 'a' was last seen at 0, so lo would jump back from 2 to 1, and the window 'bba' (length 3) would be counted even though it repeats 'b'."),
     ("A fixed window of size k slides over n numbers to report every window's sum. What is the total cost?",
      ["O(n * k)", "O(k)", "O(n log k)", "O(n)"], 3,
      "Each slide adds one element and subtracts one, O(1) per step, so n - k + 1 windows cost O(n) overall.")],
    assignment("Design a window for 'at most K distinct'",
        "You'll solve 'longest substring with at most K distinct characters' by hand with a variable-size sliding window, then show why the same idea breaks for sums when numbers can be negative. Write everything in the answer box below: plain-text tables are fine.",
        ["The trace table: hi, char added, lo after shrinking, counts map, window, best (one row per character)",
         "The invalid-window rule, written as a condition on the counts map",
         "The number of times lo moved, and one sentence on why the whole run is O(n)",
         "The three window sums for [3, -2, 4] and two or three sentences on why negatives break the window, naming the replacement technique"],
        ["The final answer is 3 (\"ece\"); after the last character the window is \"ba\" with lo = 3",
         "The rule is 'invalid while the counts map has more than K keys', that is, more than 2 keys",
         "lo moved 3 times in total (twice when 'b' arrives, once when 'a' arrives), and never moved backwards",
         "The sums are 3, 1, 5: adding -2 made the sum smaller, so growing the window does not always increase it",
         "The replacement named is prefix sums plus a hash map of earlier prefix totals"],
        minutes=25,
        steps=[
            "Use `s = \"eceba\"` (indices 0 to 4) and `K = 2`. The answer is the length of the longest contiguous substring that contains at most 2 different characters.",
            "**Trace the window.** Start with `lo = 0`, an empty counts map and `best = 0`. For each `hi` from 0 to 4: add `s[hi]` to the counts map; then, while the map has more than `K` keys, subtract one from the count of `s[lo]`, delete that key if its count reaches 0, and move `lo` one right; finally set `best = max(best, hi - lo + 1)`. Write one table row per `hi`, showing the state after shrinking.",
            "**Write the invalid rule** as one condition on the counts map (for example `len(counts) ...`).",
            "**Count the moves.** Count how many times `lo` moved across the whole trace. In one sentence, say why a `while` loop inside a `for` loop still costs O(n) here.",
            "**Break it with negatives.** For `nums = [3, -2, 4]`, write the sums of the windows `[3]`, `[3, -2]` and `[3, -2, 4]`. In two or three sentences, explain why a window cannot decide which edge to move when looking for subarrays that sum to a target, and name the technique the lesson uses instead.",
        ],
        template="""Trace (s = "eceba", K = 2)
hi | char | lo | counts         | window | best
0  | e    | 0  | {e:1}          | e      | 1
1  |      |    |                |        |

Invalid when:

lo moved    times. Why O(n):

Window sums for [3, -2, 4]:
[3] =      [3, -2] =      [3, -2, 4] =
Why negatives break it:
Use instead:
"""),
    p02)

# =================================================================================================================
# 03 Fast and slow pointers
# =================================================================================================================
def brute_cycle(nxt):
    seen = set()
    cur = 0 if nxt else -1
    while cur != -1:
        if cur in seen:
            return cur
        seen.add(cur)
        cur = nxt[cur]
    return -1


p03 = problem(3, "cycle-start", "Where does the cycle begin?", "Medium", fn=("cycleStart", "cycle_start"), params=["next"],
    statement="""
A linked list is stored as an array: node `i` points to node `next[i]`, and `-1` means \"no next node\". The head is node `0` (an empty array is an empty list).

Return the index of the node where the list's cycle begins, or `-1` if following `next` from the head reaches the end.

Solve it with O(1) extra space using Floyd's tortoise and hare: no visited set.
""",
    constraints=["0 <= next.length <= 10^4", "next[i] is -1 or a valid node index", "Nodes not reachable from the head may exist; ignore them"],
    hints=["Move slow one step and fast two steps. If fast hits -1 there is no cycle.",
           "After they meet, put one pointer back at the head and move both one step at a time. They meet again at the cycle's entrance."],
    starter=stubs("cycleStart", "cycle_start", ["next"]),
    solution={"python": r"""def cycle_start(next):
    if not next:
        return -1
    slow = fast = 0
    while True:
        if next[fast] == -1 or next[next[fast]] == -1:
            return -1                     # fast fell off the end: no cycle
        slow = next[slow]
        fast = next[next[fast]]
        if slow == fast:
            break
    slow = 0                              # distance head->entry == distance meet->entry (mod cycle length)
    while slow != fast:
        slow = next[slow]
        fast = next[fast]
    return slow
""", "javascript": r"""function cycleStart(next) {
  if (next.length === 0) return -1;
  let slow = 0, fast = 0;
  while (true) {
    if (next[fast] === -1 || next[next[fast]] === -1) return -1; // fast fell off the end
    slow = next[slow];
    fast = next[next[fast]];
    if (slow === fast) break;
  }
  slow = 0; // distance head->entry == distance meet->entry (mod cycle length)
  while (slow !== fast) { slow = next[slow]; fast = next[fast]; }
  return slow;
}
"""},
    tests=[[[1, 2, 3, 1]], [[1, 2, 3, -1]], [[0]], [[-1]], [[]], [[1, 0]], [[1, 2, 3, 4, 5, 6, 7, 3]],
           [[1, 2, 3, 4, 5, 5]], [[3, -1, 1, 2]], [[2, 0, 4, 1, 3]], [[1, 2, -1, 0]]],
    brute=brute_cycle,
    explain=["0 -> 1 -> 2 -> 3 -> 1: the cycle starts at node 1.", "0 -> 1 -> 2 -> 3 -> end."])

lesson(3, "Fast and slow pointers",
    "Fast and slow pointers (Floyd's tortoise and hare) move two references through a linked structure at different speeds, typically one and two steps. If there is a cycle the fast one laps the slow one; if not, the fast one hits the end. The same trick finds the middle of a list, the start of a cycle, and duplicates in an array of indices, all in O(n) time and O(1) space.",
    ["Cycle detection: fast moves 2, slow moves 1; they meet inside the cycle if and only if one exists.",
     "Cycle entrance: after they meet, restart one pointer at the head; stepping both by one, they meet at the entrance.",
     "Middle of a list: when fast reaches the end, slow is at the middle (decide which middle for even lengths).",
     "Works on any 'next' function, not just nodes: happy numbers and find-the-duplicate (values as pointers).",
     "The win over a visited set is space: O(1) instead of O(n)."],
    [("Why must the fast pointer eventually meet the slow one when a cycle exists?",
      ["Fast skips over slow forever in some cycles", "Once both are in the cycle, the gap between them shrinks by one each step, so it hits zero",
       "Because the cycle length is always even", "Because slow stops moving once it enters the cycle"], 1,
      "Relative speed is one node per step. Inside the cycle the distance from fast to slow decreases by exactly one each iteration, so it cannot jump past zero."),
     ("After slow and fast meet, why does resetting one pointer to the head and moving both one step at a time find the cycle entrance?",
      ["The head-to-entrance distance equals the meeting-point-to-entrance distance, modulo the cycle length",
       "Because the meeting point is always the entrance", "Because slow has travelled exactly half the list",
       "It only works when the cycle length is a power of two"], 0,
      "If the tail is a and they meet b steps into the cycle of length c, then 2(a + b) = a + b + kc, so a = kc - b: walking a steps from the meeting point lands on the entrance."),
     ("What is the extra space of Floyd's cycle detection versus storing visited nodes in a hash set?",
      ["O(n) vs O(1)", "O(log n) vs O(n)", "O(1) vs O(n)", "Both O(1)"], 2,
      "Floyd only keeps two references. The hash-set approach must remember every node it has seen."),
     ("You have an array of n + 1 integers each in 1..n with exactly one repeated value, and you may not modify it or use extra memory. What works?",
      ["Sort it and scan neighbours", "Treat nums[i] as a next pointer and run Floyd's cycle-entrance algorithm",
       "Sum the array and subtract n(n+1)/2", "Binary search on the index of the duplicate"], 1,
      "Sorting modifies the array, and the sum trick fails when the duplicate appears more than twice. Following i -> nums[i] forms a list whose cycle entrance is the duplicate.")],
    assignment("Prove the meeting-point formula",
        "You'll run Floyd's tortoise and hare by hand on a list with a cycle, find where the cycle starts, and check the formula a = kc - b with your own numbers. Write everything in the answer box below.",
        ["The phase-one table: step, slow, fast (one row per step until they meet)",
         "The values of a, c, b and k for this list, and the formula checked with them",
         "The phase-two table: step, slow, fast (until they meet) and the entrance node",
         "Two or three sentences explaining why phase two lands on the entrance",
         "Two edge cases with the expected return value"],
        ["Phase one meets at node 5 after 5 steps (slow 1, 2, 3, 4, 5; fast 2, 4, 6, 3, 5)",
         "a = 3, c = 5, b = 2, k = 1, and 3 = 1 * 5 - 2 holds",
         "Phase two takes 3 steps and both pointers meet at node 3, the entrance",
         "The explanation starts from 2(a + b) = a + b + kc and ends at a = kc - b",
         "Edge cases: next = [0] returns 0; next = [1, 2, -1] returns -1, stopped by the -1 check before the double step"],
        minutes=30,
        steps=[
            "Use `next = [1, 2, 3, 4, 5, 6, 7, 3]`: node `i` points to node `next[i]`, the head is node 0, and `-1` means no next node, exactly like this lesson's code problem. Draw it first: 0 -> 1 -> 2 -> 3 -> ... -> 7 -> back to 3.",
            "**Run phase one.** Start with `slow = fast = 0`. Each step, set `slow = next[slow]` and `fast = next[next[fast]]` (before moving, if `next[fast]` or `next[next[fast]]` is -1, return -1). Stop when `slow == fast`. Write one table row per step.",
            "**Measure the list.** Write `a` (the number of nodes before the cycle starts), `c` (the cycle length), `b` (how many steps past the entrance the meeting node is) and `k` (the number of whole laps in `a = kc - b`). Check the formula with your numbers.",
            "**Run phase two.** Put `slow` back at node 0 and leave `fast` at the meeting node. Each step, move both by one. Stop when they are equal: that node is the entrance. Write one table row per step.",
            "**Explain phase two.** In two or three sentences, start from 'fast walked twice as far as slow' and show why walking `a` steps from the meeting point lands on the entrance.",
            "**Give two edge cases** with the expected return value: a single node that points to itself (`next = [0]`) and a list with no cycle (`next = [1, 2, -1]`).",
        ],
        template="""Phase one (next = [1, 2, 3, 4, 5, 6, 7, 3])
step | slow | fast
0    | 0    | 0
1    | 1    | 2
2    |      |

a =     c =     b =     k =
Check: a = kc - b ->

Phase two
step | slow | fast
0    | 0    |
1    |      |
Entrance:

Why phase two works:

Edge cases (input -> expected return):
1. next = [0] ->
2. next = [1, 2, -1] ->
"""),
    p03)

# =================================================================================================================
# 04 Prefix sums (class problem)
# =================================================================================================================
p04 = problem(4, "range-sum-queries", "Range sum queries", "Easy", cls="RangeSum",
    statement="""
Design a class `RangeSum` that is built once from an integer array and then answers many queries.

- `RangeSum(nums)` stores the array.
- `sum(left, right)` returns `nums[left] + nums[left + 1] + ... + nums[right]` (inclusive, `0 <= left <= right < nums.length`).

There can be many more queries than elements, so each `sum` call must run in O(1). Do the O(n) work once in the constructor.
""",
    constraints=["1 <= nums.length <= 10^4", "-10^5 <= nums[i] <= 10^5", "Up to 10^4 calls to sum"],
    hints=["Store prefix[i] = sum of the first i numbers, with prefix[0] = 0.",
           "sum(left, right) = prefix[right + 1] - prefix[left]. The extra leading 0 removes the left == 0 special case."],
    starter={"python": "class RangeSum:\n    def __init__(self, nums):\n        # precompute here\n        pass\n\n    def sum(self, left, right):\n        # answer in O(1)\n        pass\n",
             "javascript": "class RangeSum {\n  constructor(nums) {\n    // precompute here\n  }\n\n  sum(left, right) {\n    // answer in O(1)\n  }\n}\n"},
    solution={"python": r"""class RangeSum:
    def __init__(self, nums):
        self.prefix = [0]                 # prefix[i] = nums[0] + ... + nums[i - 1]
        for x in nums:
            self.prefix.append(self.prefix[-1] + x)

    def sum(self, left, right):
        return self.prefix[right + 1] - self.prefix[left]
""", "javascript": r"""class RangeSum {
  constructor(nums) {
    this.prefix = [0]; // prefix[i] = nums[0] + ... + nums[i - 1]
    for (const x of nums) this.prefix.push(this.prefix[this.prefix.length - 1] + x);
  }

  sum(left, right) {
    return this.prefix[right + 1] - this.prefix[left];
  }
}
"""},
    tests=[[["RangeSum", [-2, 0, 3, -5, 2, -1]], ["sum", 0, 2], ["sum", 2, 5], ["sum", 0, 5]],
           [["RangeSum", [7]], ["sum", 0, 0]],
           [["RangeSum", [1, 2, 3, 4, 5]], ["sum", 1, 3], ["sum", 4, 4], ["sum", 0, 4], ["sum", 0, 0]],
           [["RangeSum", [0, 0, 0]], ["sum", 0, 2], ["sum", 1, 1]],
           [["RangeSum", [-5, -5, -5, -5]], ["sum", 1, 2], ["sum", 0, 3]],
           [["RangeSum", [100000, -100000, 100000, -100000, 100000]], ["sum", 0, 4], ["sum", 1, 4], ["sum", 2, 2]],
           [["RangeSum", [3, 1, 4, 1, 5, 9, 2, 6]], ["sum", 2, 6], ["sum", 3, 3], ["sum", 5, 7], ["sum", 0, 7]]],
    samples=2, explain=["(-2) + 0 + 3 = 1; 3 + (-5) + 2 + (-1) = -1; the whole array sums to -3."])

lesson(4, "Prefix sums",
    "A prefix sum array stores the running total prefix[i] = a[0] + ... + a[i-1], so any range sum becomes one subtraction: prefix[r+1] - prefix[l]. Use it whenever you answer many range queries on a static array, or when you need 'subarray sums to k' with negative numbers (pair it with a hash map of prefix counts). Building costs O(n); each query is O(1).",
    ["Pad with a leading 0 so prefix has n + 1 entries and the l = 0 case needs no special branch.",
     "Subarray sum equals k: count earlier prefixes equal to current - k with a hash map, O(n) even with negatives.",
     "2D prefix sums answer rectangle sums with inclusion-exclusion: four lookups per query.",
     "Difference arrays are the inverse: add v to a range in O(1) by marking d[l] += v, d[r+1] -= v, then prefix-sum once.",
     "Prefix sums suit static data; if values change between queries, use a Fenwick or segment tree (O(log n) both ways)."],
    [("With prefix[i] defined as the sum of the first i elements (prefix[0] = 0), which expression gives a[l] + ... + a[r]?",
      ["prefix[r] - prefix[l]", "prefix[r + 1] - prefix[l]", "prefix[r] - prefix[l - 1]", "prefix[r + 1] - prefix[l + 1]"], 1,
      "prefix[r + 1] covers a[0..r] and prefix[l] covers a[0..l-1]; their difference is exactly a[l..r]. The other forms are off by one."),
     ("You must count subarrays whose sum is exactly k, and the array contains negative numbers. What is the standard O(n) approach?",
      ["Sliding window that shrinks when the sum exceeds k", "Sort, then two pointers",
       "Running prefix sum with a hash map counting how often each prefix value has been seen", "Binary search on the prefix array"], 2,
      "A subarray (i, j] sums to k when prefix[j] - prefix[i] = k. For each j, add the count of earlier prefixes equal to prefix[j] - k. Sliding window fails with negatives."),
     ("An array of n numbers receives q range-sum queries and also q point updates, interleaved. Why is a plain prefix array a poor choice?",
      ["Each update can force O(n) prefix entries to change", "Prefix arrays cannot store negative numbers",
       "Queries become O(log n)", "It needs O(n^2) memory"], 0,
      "Changing a[i] changes every prefix after i. A Fenwick tree handles both updates and queries in O(log n)."),
     ("You need to add +5 to every element in ranges [2, 7], [4, 9] and [0, 3] of a zero array, then read the final array. What is the cheapest approach?",
      ["Loop over every range and add element by element", "Use a difference array: d[l] += 5, d[r + 1] -= 5 per range, then one prefix-sum pass",
       "Sort the ranges by start and merge them", "Use a heap of range ends"], 1,
      "Each range update is O(1) in the difference array and the final prefix pass is O(n), so the total is O(n + number of ranges).")],
    assignment("Build prefix tables by hand",
        "You'll build a prefix-sum array, answer range queries with one subtraction each, count subarrays that sum to k with a hash map, and use a small 2D prefix table. Write everything in the answer box below.",
        ["The prefix array with its leading 0",
         "The three range sums, each with its subtraction shown",
         "The hash-map trace table for k = 4 and the final count",
         "The 2D prefix table and the rectangle sum with its four lookups",
         "One sentence on what to use if values change between queries"],
        ["prefix = [0, 3, 2, 6, 7, 2, 11, 13]: 8 entries for 7 numbers",
         "sum(0, 3) = 7 - 0 = 7; sum(2, 5) = 11 - 2 = 9; sum(4, 6) = 13 - 7 = 6",
         "The count is 3: [-1, 4, 1], [4] and [-5, 9]. Matches happen at indices 2, 3 and 5",
         "The 2D table's last row is [0, 12, 27, 45], and the rectangle sum is 45 - 6 - 12 + 1 = 28 (5 + 6 + 8 + 9)",
         "The answer names a Fenwick tree or a segment tree (O(log n) per update and per query), because one change rewrites every later prefix"],
        minutes=35,
        steps=[
            "Use `a = [3, -1, 4, 1, -5, 9, 2]` (indices 0 to 6).",
            "**Build the prefix array** with a leading 0: `prefix[0] = 0` and `prefix[i + 1] = prefix[i] + a[i]`, so it has 8 entries.",
            "**Answer three range queries** with `sum(l, r) = prefix[r + 1] - prefix[l]` (both ends inclusive, like this lesson's `RangeSum` problem): `sum(0, 3)`, `sum(2, 5)` and `sum(4, 6)`. Show the subtraction for each.",
            "**Count subarrays that sum to k = 4.** Start with `running = 0`, `count = 0` and the map `{0: 1}`. For each element: add it to `running`; add `map[running - 4]` (0 if missing) to `count`; then add 1 to `map[running]`. Write one row per element: i, a[i], running, running - 4, matches added, count. Then list the subarrays that were counted.",
            "**Use a 2D prefix table.** For the grid with rows `[1, 2, 3]`, `[4, 5, 6]`, `[7, 8, 9]`, build a 4 x 4 table `P` where `P[r][c]` is the sum of all cells above and to the left of row `r`, column `c` (row 0 and column 0 are all zeros). Then find the sum of the rectangle with rows 1..2 and columns 1..2 (0-based, inclusive) as `P[3][3] - P[1][3] - P[3][1] + P[1][1]`, writing the four values you looked up.",
            "**Say what breaks with updates.** In one sentence: if `a[2]` changes between queries, what happens to the prefix array, and which structure would you use instead?",
        ],
        template="""a = [3, -1, 4, 1, -5, 9, 2]
prefix =

sum(0, 3) = prefix[4] - prefix[0] =
sum(2, 5) =
sum(4, 6) =

Subarrays summing to 4 (map starts {0: 1})
i | a[i] | running | running - 4 | matches added | count
0 | 3    | 3       | -1          | 0             | 0
1 |      |         |             |               |
Counted subarrays:

2D prefix table P (4 x 4)
0  0  0  0
0
0
0
Rectangle rows 1..2, cols 1..2 = P[3][3] - P[1][3] - P[3][1] + P[1][1] =

If values change:
"""),
    p04)

# =================================================================================================================
# 05 Hashing
# =================================================================================================================
def brute_two_sum(nums, target):
    pairs = [[i, j] for i in range(len(nums)) for j in range(i + 1, len(nums)) if nums[i] + nums[j] == target]
    assert len(pairs) == 1, (nums, target, pairs)
    return pairs[0]


p05 = problem(5, "two-sum", "Two sum (unsorted)", "Easy", fn=("twoSum", "two_sum"), params=["nums", "target"],
    statement="""
Given an unsorted integer array `nums` and an integer `target`, return the indices `[i, j]` with `i < j` such that `nums[i] + nums[j] == target`.

Every input has exactly one answer, and you may not use the same element twice. Do it in one pass with a hash map from value to index: O(n) time.
""",
    constraints=["2 <= nums.length <= 10^4", "-10^9 <= nums[i], target <= 10^9", "Exactly one valid pair exists"],
    hints=["For each number x, the partner you need is target - x.",
           "Check the map for the partner before inserting x, so an element is never paired with itself."],
    starter=stubs("twoSum", "two_sum", ["nums", "target"]),
    solution={"python": r"""def two_sum(nums, target):
    seen = {}                      # value -> index
    for j, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], j]
        seen[x] = j
    return []
""", "javascript": r"""function twoSum(nums, target) {
  const seen = new Map(); // value -> index
  for (let j = 0; j < nums.length; j++) {
    const need = target - nums[j];
    if (seen.has(need)) return [seen.get(need), j];
    seen.set(nums[j], j);
  }
  return [];
}
"""},
    tests=[[[2, 7, 11, 15], 9], [[3, 2, 4], 6], [[3, 3], 6], [[-3, 4, 3, 90], 0], [[0, 4, 3, 0], 0],
           [[1, 5, 9, 2, 8], 17], [[1000000000, -999999999, 5], 1], [[5, 1, 7, -2, 11], 9], [[-1, -2, -3, -4, -5], -8]],
    brute=brute_two_sum, explain=["nums[0] + nums[1] = 2 + 7 = 9.", "3 + 3 would reuse index 0; the pair is 2 + 4."])

lesson(5, "Hashing",
    "Hashing trades memory for time: a hash map or set gives average O(1) insert and lookup, so 'have I seen X?' or 'how many times?' stops costing a scan. The cue is any nested loop whose inner loop searches for a complement, a duplicate or a group key. Watch the costs: O(n) extra space, O(n) worst case under collisions, and keys must be immutable and hashable.",
    ["Complement lookup: store what you have seen, ask for target - x. Turns O(n^2) pair search into O(n).",
     "Frequency counting: a counts map answers anagram, majority and 'first unique' questions in one pass.",
     "Grouping: pick a canonical key (sorted letters, count tuple) and bucket items under it.",
     "Check before insert when an element must not pair with itself.",
     "Average O(1) is not guaranteed: adversarial keys or a bad hash can degrade to O(n) per operation."],
    [("Why does two-sum check the map for target - x before inserting x?",
      ["To keep the map sorted", "So an element is never paired with itself, e.g. x = 3, target = 6",
       "Because inserting first is slower", "Because Python dictionaries reject duplicate keys"], 1,
      "If you insert first, a lone 3 with target 6 finds itself. Checking first means only earlier indices can be partners."),
     ("You need to group words that are anagrams of each other. Which key is both correct and O(k) per word of length k (lowercase letters only)?",
      ["The word's length", "The sum of character codes", "A 26-slot letter-count tuple", "The first and last letters"], 2,
      "A count tuple is identical exactly for anagrams and builds in O(k). Sorting the letters also works but costs O(k log k); length and code sums collide for non-anagrams."),
     ("What is the worst-case time of a single hash map lookup, and when does it happen?",
      ["O(1) always", "O(log n), when the table resizes", "O(n), when many keys collide into the same bucket", "O(n^2), when the load factor exceeds 1"], 2,
      "With many collisions a bucket becomes a long chain (or probe sequence). Good hash functions and randomised seeds make this unlikely, not impossible."),
     ("In JavaScript, why is a plain object a risky hash map for arbitrary string keys compared with Map?",
      ["Objects are slower to create", "Keys like '__proto__' or 'constructor' collide with inherited properties",
       "Objects cannot hold more than 1,000 keys", "Objects sort numeric keys alphabetically"], 1,
      "Plain objects inherit from Object.prototype, so some keys misbehave. Map has no inherited keys, accepts any key type and keeps insertion order.")],
    assignment("Replace a nested loop with a hash map",
        "You'll write the brute-force and hash-map versions of two sum, trace the hash-map version by hand, and say when hashing is the wrong tool. Write everything in the answer box below: pseudocode and plain-text tables are fine.",
        ["The brute-force pseudocode with its time and space cost",
         "The hash-map pseudocode with its time and space cost",
         "The trace table: i, nums[i], complement, found?, map before the step, and the returned indices",
         "One or two sentences on why the lookup comes before the insert, using [3, 2, 4] and target 6",
         "One input where two pointers beats hashing, and why"],
        ["Brute force: two nested loops over i < j, O(n^2) time and O(1) extra space",
         "Hash map: one loop that looks up target - x and then stores x -> index, O(n) time and O(n) extra space",
         "The trace stops at i = 2 and returns [0, 2] (4 + 1 = 5); the map then holds {4: 0, 7: 1}",
         "With insert first, 3 is stored, then 6 - 3 = 3 finds 3 itself; looking up first means only earlier indices can be partners, giving [1, 2]",
         "The two-pointer case has sorted input and requires O(1) extra space"],
        minutes=25,
        steps=[
            "The task matches this lesson's code problem: given `nums` and `target`, return the indices `[i, j]` with `i < j` such that `nums[i] + nums[j] == target`.",
            "**Write the brute force** in pseudocode: check every pair `i < j`. State its time and extra space in big O.",
            "**Write the hash-map version** in pseudocode: one pass with a map from value to index. For each `nums[i]`, first look up `target - nums[i]`; if it is in the map, return `[map[target - nums[i]], i]`; otherwise store `nums[i] -> i`. State its time and extra space.",
            "**Trace it** on `nums = [4, 7, 1, -3, 2]` and `target = 5`. Write one row per index until it returns, and write the returned indices.",
            "**Explain the order.** Run the version that inserts first and then looks up on `nums = [3, 2, 4]`, `target = 6`, and say in one or two sentences what goes wrong and why looking up first fixes it.",
            "**Name a case for two pointers.** Describe one input and constraint where the lesson's two-pointer approach is the better choice than a hash map, in one or two sentences.",
        ],
        template="""Brute force:

Time:        Extra space:

Hash map:

Time:        Extra space:

Trace (nums = [4, 7, 1, -3, 2], target = 5)
i | nums[i] | complement | found? | map before the step
0 | 4       | 1          | no     | {}
1 |         |            |        |
Returns:

Why look up before inserting ([3, 2, 4], target 6):

When two pointers beats hashing:
"""),
    p05)

# =================================================================================================================
# 06 Binary search
# =================================================================================================================
def brute_index(nums, target):
    return nums.index(target) if target in nums else -1


p06 = problem(6, "search-rotated", "Search a rotated sorted array", "Medium", fn=("searchRotated", "search_rotated"),
    params=["nums", "target"],
    statement="""
An array of distinct integers was sorted ascending and then rotated at an unknown pivot, so `[0, 1, 2, 4, 5, 6, 7]` might become `[4, 5, 6, 7, 0, 1, 2]`.

Given the rotated array `nums` and a `target`, return the index of `target`, or `-1` if it is not present. Your solution must run in O(log n).
""",
    constraints=["0 <= nums.length <= 5000", "All values are distinct", "nums is an ascending array rotated by 0..n-1 positions"],
    hints=["At any mid, at least one half ([lo, mid] or [mid, hi]) is sorted. Compare nums[lo] with nums[mid] to see which.",
           "If the target lies inside the sorted half's value range, search there; otherwise search the other half."],
    starter=stubs("searchRotated", "search_rotated", ["nums", "target"]),
    solution={"python": r"""def search_rotated(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:                  # left half is sorted
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                      # right half is sorted
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
""", "javascript": r"""function searchRotated(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {               // left half is sorted
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {                                   // right half is sorted
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}
"""},
    tests=[[[4, 5, 6, 7, 0, 1, 2], 0], [[4, 5, 6, 7, 0, 1, 2], 3], [[1], 0], [[1], 1], [[], 5], [[3, 1], 1],
           [[1, 3], 3], [[5, 1, 3], 5], [[6, 7, 8, 9, 10, 1, 2, 3, 4, 5], 9], [[6, 7, 8, 9, 10, 1, 2, 3, 4, 5], 2],
           [[1, 2, 3, 4, 5, 6], 4], [[-10, -5, 0, 5, -20, -15], -15]],
    brute=brute_index, explain=["0 sits at index 4.", "3 is not in the array."])

lesson(6, "Binary search",
    "Binary search halves a search space each step by testing a predicate that is false then true (monotonic). It applies to sorted arrays, but also to answers: 'smallest capacity that ships in D days' is a binary search over capacities. The cost is O(log n) predicate checks; the hard part is choosing boundaries and the loop condition so it never loops forever or skips the answer.",
    ["Frame every variant as 'find the first index where predicate(i) is true'; lower_bound and upper_bound follow.",
     "Pick one convention and stick to it: closed [lo, hi] with while lo <= hi, or half-open [lo, hi) with while lo < hi.",
     "Binary search on the answer: if feasible(x) is monotonic in x, search x instead of an index.",
     "Rotated arrays: one half around mid is always sorted; decide by comparing nums[lo] and nums[mid].",
     "Use mid = lo + (hi - lo) // 2 in fixed-width integer languages to avoid overflow."],
    [("What property must a predicate have for binary search over a range to be correct?",
      ["It must be O(1) to evaluate", "It must be monotonic: once true, it stays true for every larger value",
       "It must be true for exactly one value", "The range must contain distinct values"], 1,
      "Binary search discards half the range based on one check. That is only safe if the answer is on a predictable side, which monotonicity guarantees."),
     ("Packages with weights w must ship within D days in order; find the minimum ship capacity. What do you binary search over?",
      ["Indices of the weights array", "The number of days D", "Capacities from max(w) to sum(w), checking feasibility greedily", "The sorted weights"], 2,
      "Feasibility is monotonic in capacity: if C works, C + 1 works. Each check is a greedy O(n) pass, so the total is O(n log(sum w))."),
     ("With while lo < hi and mid = (lo + hi) // 2, which update can cause an infinite loop?",
      ["hi = mid", "lo = mid + 1", "lo = mid", "hi = mid - 1"], 2,
      "When hi = lo + 1, mid equals lo, so lo = mid makes no progress. Use lo = mid + 1, or round mid up when you need lo = mid."),
     ("In a rotated sorted array, nums[lo] <= nums[mid]. What does that tell you?",
      ["The right half [mid, hi] is sorted", "The left half [lo, mid] is sorted", "The array is not rotated", "The target is in the left half"], 1,
      "No rotation point lies between lo and mid, so that half is in order and you can range-check the target against its ends.")],
    assignment("Binary search on the answer",
        "You'll find the smallest eating speed that finishes on time by binary searching over speeds instead of indices, the same idea as the lesson's ship-capacity example. Write everything in the answer box below.",
        ["The feasibility function hours(k) and the hours for k = 3 and k = 4",
         "The search range and one sentence on why each end is correct",
         "The probe table: lo, hi, mid, hours(mid), decision (one row per probe)",
         "The invariant and the reason the loop always ends",
         "The time complexity in terms of n piles and the largest pile m"],
        ["hours(k) adds up ceil(pile / k) over the piles; hours(3) = 10 and hours(4) = 8",
         "The range is lo = 1 (the slowest possible speed) and hi = 11 (the largest pile, which finishes every pile in one hour each, 4 hours)",
         "There are 4 probes: mid = 6, 3, 5, 4 (hours 6, 10, 8, 8), and the answer is k = 4",
         "The invariant says the answer is always in [lo, hi]; every step either sets hi = mid or lo = mid + 1, so the range shrinks",
         "Each probe is an O(n) pass and there are O(log m) probes: O(n log m)"],
        minutes=30,
        steps=[
            "Koko has `piles = [3, 6, 7, 11]` bananas and `h = 8` hours. At speed `k` she picks one pile each hour and eats up to `k` bananas from it; if fewer than `k` are left, she finishes the pile and waits for the next hour. Find the smallest `k` that finishes every pile within 8 hours.",
            "**Write the feasibility function.** `hours(k)` is the total hours at speed `k`: add up `ceil(pile / k)` over all piles. `k` is feasible when `hours(k) <= h`. Compute `hours(3)` and `hours(4)` as a check.",
            "**Pick the range.** Use `lo = 1` and `hi = max(piles)`. In one sentence each, say why no answer is below `lo` and why `hi` is always feasible.",
            "**Run the search.** While `lo < hi`: set `mid = (lo + hi) // 2`; if `mid` is feasible, set `hi = mid`; otherwise set `lo = mid + 1`. When the loop ends, `lo` is the answer. Write one table row per probe.",
            "**State the invariant** (what is true about `lo`, `hi` and the answer at the start of every step) and why the loop cannot run forever. Also say in one sentence why `hours(k)` never goes up as `k` grows.",
            "**Give the complexity** in terms of `n` (the number of piles) and `m` (the largest pile).",
        ],
        template="""hours(k) =
hours(3) =       hours(4) =

Range: lo = 1 because
       hi = 11 because

Probes (piles = [3, 6, 7, 11], h = 8)
lo | hi | mid | hours(mid) | decision
1  | 11 | 6   | 6          | 6 <= 8, feasible, so hi = 6
   |    |     |            |
Answer: k =

Invariant:
Why it ends:
Why hours(k) never goes up as k grows:

Complexity:
"""),
    p06)

# =================================================================================================================
# 07 Merge intervals
# =================================================================================================================
def brute_merge(intervals):
    pts = set()
    for s, e in intervals:
        pts.update(range(2 * s, 2 * e + 1))
    out, run = [], None
    for x in sorted(pts):
        if run and x == run[1] + 1:
            run[1] = x
        else:
            if run: out.append(run)
            run = [x, x]
    if run: out.append(run)
    return [[a // 2, b // 2] for a, b in out]


p07 = problem(7, "merge-intervals", "Merge overlapping intervals", "Medium", fn=("mergeIntervals", "merge_intervals"),
    params=["intervals"],
    statement="""
Given a list of closed intervals `[start, end]` in any order, merge every group of overlapping intervals and return the result sorted by start.

Intervals that only touch, like `[1, 3]` and `[3, 5]`, overlap and merge into `[1, 5]`.
""",
    constraints=["0 <= intervals.length <= 10^4", "start <= end", "-10^6 <= start, end <= 10^6"],
    hints=["Sort by start. Then an interval can only overlap the last merged one.",
           "If start <= last end, extend: last end = max(last end, end). Otherwise start a new merged interval."],
    starter=stubs("mergeIntervals", "merge_intervals", ["intervals"]),
    solution={"python": r"""def merge_intervals(intervals):
    merged = []
    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)   # overlaps: extend the last one
        else:
            merged.append([start, end])
    return merged
""", "javascript": r"""function mergeIntervals(intervals) {
  const sorted = intervals.map((iv) => [iv[0], iv[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end); // overlaps: extend
    else merged.push([start, end]);
  }
  return merged;
}
"""},
    tests=[[[[1, 3], [2, 6], [8, 10], [15, 18]]], [[[1, 4], [4, 5]]], [[]], [[[5, 7]]], [[[8, 10], [1, 3], [2, 6]]],
           [[[1, 10], [2, 3], [4, 5]]], [[[1, 2], [3, 4], [5, 6]]], [[[-5, -1], [-3, 2], [3, 3]]], [[[2, 2], [2, 2]]],
           [[[6, 8], [1, 9], [2, 4], [4, 7]]]],
    brute=brute_merge, explain=["[1,3] and [2,6] overlap; the rest stand alone.", "Touching intervals merge."])

lesson(7, "Merge intervals",
    "Interval problems become easy once you sort by start: then any overlap can only involve the most recent interval, and one linear sweep merges, inserts or counts. The cues are meetings, bookings, ranges and 'do these overlap'. Sorting dominates the cost at O(n log n); the sweep is O(n). For 'how many overlap at once' use a sweep line over start and end events or a min-heap of end times.",
    ["Sort by start, then compare each interval only with the last merged one.",
     "Overlap test for closed intervals: a.start <= b.end and b.start <= a.end. Decide up front whether touching counts.",
     "When extending, take max(last end, new end); a long interval can swallow shorter ones that follow.",
     "Meeting rooms (max concurrent): min-heap of end times, or sort starts and ends separately and sweep.",
     "Insert interval into a sorted list: copy the ones before, merge the overlapping run, copy the rest, O(n)."],
    [("After sorting by start, why do you only need to compare the current interval with the last merged interval?",
      ["Because intervals never overlap more than two at a time", "Every earlier merged interval ends before the last one starts, so it cannot reach the current one",
       "Because sorting also sorts the ends", "Because the last interval is always the longest"], 1,
      "Merged intervals are disjoint and in order of start, so if the current one does not reach the last merged interval it cannot reach any earlier one."),
     ("Merging [1, 10], [2, 3], [4, 5]: what goes wrong if you set last.end = new.end instead of max(last.end, new.end)?",
      ["Nothing", "The result becomes [1, 5], shrinking the interval", "It produces three separate intervals", "It throws because of the sort"], 1,
      "[2, 3] lies inside [1, 10]; overwriting the end with 3 then 5 loses the true end of 10."),
     ("What is the minimum number of meeting rooms for [[0, 30], [5, 10], [15, 20]]?",
      ["1", "3", "2", "0"], 2,
      "[0, 30] overlaps both others, but [5, 10] and [15, 20] do not overlap each other, so two rooms suffice. A heap of end times reaches size 2 at most."),
     ("What dominates the time of merging n unsorted intervals?",
      ["The linear sweep, O(n)", "Sorting, O(n log n)", "Checking all pairs, O(n^2)", "The output size"], 1,
      "The merge sweep is linear; the up-front sort is O(n log n). If the input is already sorted, the whole thing is O(n).")],
    assignment("Plan a meeting-room scheduler",
        "You'll merge a day of meetings into busy blocks, then count how many rooms they need with a min-heap of end times, and see how the rule for back-to-back meetings changes the answer. Write everything in the answer box below.",
        ["The merge trace: one row per meeting with the merged list after it",
         "The heap trace with back-to-back allowed, and the room count",
         "The room count with back-to-back not allowed, and the meeting where the two traces differ",
         "The comparison that changes in code (< versus <=) and both time complexities"],
        ["The merged list ends as [[9, 15]]: one busy block",
         "With back-to-back allowed, the heap is [10], [10, 12], [12, 13], [13, 14], [14, 15], so 2 rooms",
         "With back-to-back not allowed, 3 rooms are needed; the traces first differ at [12, 14], where the meeting ending at 12 is no longer popped",
         "Back-to-back allowed pops while earliest end <= start; not allowed pops while earliest end < start",
         "Both the merge and the room count are O(n log n) time, dominated by the sort; the sweep itself is O(n)"],
        minutes=30,
        steps=[
            "Use the meetings `[[9, 10], [9, 12], [11, 13], [12, 14], [13, 15]]` (start and end hours). They are already sorted by start.",
            "**Merge the busy blocks.** Go through the meetings in order. If a meeting starts at or before the end of the last merged block (touching counts, as in this lesson's code problem), set that block's end to `max(last end, new end)`; otherwise start a new block. Write the merged list after each meeting.",
            "**Count rooms, back-to-back allowed.** A meeting ending at 12 frees its room for one starting at 12. Keep a min-heap of end times. For each meeting: pop while the smallest end is `<=` its start, then push its end. The answer is the largest heap size. Write the heap contents after each meeting.",
            "**Count rooms, back-to-back not allowed.** Repeat step 3, but pop only while the smallest end is `<` the start. Give the room count and the first meeting where the two traces differ.",
            "**Sum up.** In one or two sentences, say which comparison changes in code for each rule and give the time complexity of the merge and of the room count.",
        ],
        template="""Merge (touching counts)
meeting  | merged list after it
[9, 10]  | [[9, 10]]
[9, 12]  |

Rooms, back-to-back allowed (pop while end <= start)
meeting  | heap after it
[9, 10]  | [10]
[9, 12]  |
Rooms:

Rooms, back-to-back not allowed (pop while end < start)
meeting  | heap after it
[9, 10]  | [10]
Rooms:          First difference at:

Comparison in code:
Complexity:
"""),
    p07)

# =================================================================================================================
# 08 Cyclic sort
# =================================================================================================================
p08 = problem(8, "missing-numbers", "All the missing numbers", "Easy", fn=("findMissing", "find_missing"), params=["nums"],
    statement="""
An array `nums` of length `n` holds numbers from `1` to `n`. Some numbers appear twice, so others are missing. Return every number in `1..n` that does not appear, in ascending order.

Use cyclic sort: place each value `v` at index `v - 1` by swapping, then any index `i` that does not hold `i + 1` reveals a missing number. O(n) time; aside from the output, do not allocate another array of size n (work on a copy of the input if your language passes it by reference and you do not want to mutate it).
""",
    constraints=["1 <= n <= 10^5", "1 <= nums[i] <= n"],
    hints=["While nums[i] is not at its home index nums[i] - 1, and the home does not already hold the same value, swap it home.",
           "Each swap puts one value home permanently, so there are at most n swaps in total."],
    starter=stubs("findMissing", "find_missing", ["nums"]),
    solution={"python": r"""def find_missing(nums):
    nums = nums[:]
    i = 0
    while i < len(nums):
        home = nums[i] - 1
        if nums[i] != nums[home]:
            nums[i], nums[home] = nums[home], nums[i]   # send nums[i] to its home
        else:
            i += 1                                      # home already holds this value (or i is home)
    return [i + 1 for i, v in enumerate(nums) if v != i + 1]
""", "javascript": r"""function findMissing(nums) {
  nums = nums.slice();
  let i = 0;
  while (i < nums.length) {
    const home = nums[i] - 1;
    if (nums[i] !== nums[home]) [nums[i], nums[home]] = [nums[home], nums[i]]; // send nums[i] home
    else i++;                                                                  // already home or duplicate
  }
  const out = [];
  for (let k = 0; k < nums.length; k++) if (nums[k] !== k + 1) out.push(k + 1);
  return out;
}
"""},
    tests=[[[4, 3, 2, 7, 8, 2, 3, 1]], [[1, 1]], [[1]], [[2, 2]], [[1, 2, 3, 4, 5]], [[5, 5, 5, 5, 5]],
           [[3, 1, 3, 1]], [[2, 3, 4, 5, 6, 1]], [[6, 6, 6, 1, 1, 1]]],
    brute=lambda nums: [v for v in range(1, len(nums) + 1) if v not in nums],
    explain=["5 and 6 never appear.", "2 is missing."])

lesson(8, "Cyclic sort",
    "Cyclic sort applies when values live in a known range like 1..n: each value has a home index (v - 1), so you can swap values home in place. After one pass, any index not holding its own value exposes a missing number, a duplicate or the first missing positive. It runs in O(n) time with O(1) extra space, beating both sorting (O(n log n)) and a hash set (O(n) space).",
    ["Cue: 'numbers in the range 1..n' (or 0..n) plus 'find missing / duplicate' with O(1) space.",
     "Swap nums[i] to index nums[i] - 1 until index i holds its own value or a duplicate; only then advance i.",
     "Each swap fixes one value permanently, so total swaps are at most n despite the inner loop.",
     "Guard the swap with nums[i] != nums[home] or a duplicate will swap with itself forever.",
     "First missing positive: ignore values outside 1..n while placing, then scan for the first index i without i + 1."],
    [("Why is cyclic sort O(n) when it can swap several times before advancing i?",
      ["Because the array is short", "Each swap puts at least one value in its final home, and that can happen at most n times",
       "Because swaps are O(1)", "It is actually O(n log n)"], 1,
      "Amortised counting: a value placed at home is never moved again, so across the whole run there are at most n useful swaps plus n increments of i."),
     ("What happens if you drop the nums[i] != nums[home] check when the input has duplicates?",
      ["The output is unsorted", "Infinite loop: a duplicate keeps swapping with the identical value already at home",
       "Index out of range", "Nothing, the check is only an optimisation"], 1,
      "If home already holds the same value, the swap changes nothing and i never advances."),
     ("Which problem is a good fit for cyclic sort?",
      ["Find the k-th largest number in an arbitrary array", "Find the first missing positive integer in O(n) time and O(1) space",
       "Sort an array of strings", "Merge two sorted arrays"], 1,
      "The answer is in 1..n+1, so values in range can be placed home and out-of-range values ignored. The others lack a fixed value range."),
     ("Compared with a boolean 'seen' array of size n, cyclic sort's main trade-off is:",
      ["It is slower asymptotically", "It uses O(1) extra space but mutates the input (or needs a copy)",
       "It cannot handle duplicates", "It needs the input to be sorted first"], 1,
      "Both are O(n) time. Cyclic sort saves the extra array by reusing the input, which is a problem if the caller needs the input unchanged.")],
    assignment("Trace cyclic sort with duplicates",
        "You'll run cyclic sort by hand on two arrays: one to find the first missing positive, one to find every missing number and every duplicate. Logging each swap shows why the method stays O(n). Write everything in the answer box below.",
        ["The swap log for [3, 4, -1, 1]: i, value, home, array after the swap",
         "The final array for [3, 4, -1, 1] and its first missing positive",
         "The swap log for [2, 3, 3, 1, 5, 5] and its final array",
         "The missing numbers and the duplicates for [2, 3, 3, 1, 5, 5], each in ascending order",
         "Your rule for out-of-range values and for duplicates, in one or two sentences",
         "The swap count for each input"],
        ["The first log has 3 swaps and ends with [1, -1, 3, 4]",
         "The first missing positive of [3, 4, -1, 1] is 2 (index 1 does not hold 2)",
         "The second log has 2 swaps and ends with [1, 2, 3, 3, 5, 5]",
         "Missing: [4, 6]. Duplicates: [3, 5] (the values sitting at indices 3 and 5)",
         "Out-of-range values (like -1) are skipped, and a value whose home already holds the same value is skipped, so no swap loops forever",
         "3 swaps and 2 swaps: both are at most n"],
        minutes=30,
        steps=[
            "**Use this rule.** Each value `v` in `1..n` has a home at index `v - 1`. Start at `i = 0`. Let `v = nums[i]`. If `1 <= v <= n` and `nums[v - 1] != v`, swap `nums[i]` with `nums[v - 1]` and stay at `i`. Otherwise move to `i + 1`. Stop when `i` reaches `n`.",
            "**Log the first input.** Run the rule on `nums = [3, 4, -1, 1]` (n = 4). Write one row per swap: i, v, home, the array after the swap. Then scan the final array for the first index `i` that does not hold `i + 1`: the first missing positive is `i + 1` (or `n + 1` if every index is right).",
            "**Log the second input.** Run the same rule on `nums = [2, 3, 3, 1, 5, 5]` (n = 6), one row per swap.",
            "**Read off the answers.** In the final array, every index `i` that does not hold `i + 1` gives a missing number `i + 1` and a duplicate (the value sitting there). List the missing numbers in ascending order, as this lesson's code problem returns them, and the duplicates in ascending order.",
            "**State your rule** for values outside `1..n` and for a value whose home already holds the same value, and say what would happen without the second check.",
            "**Count the swaps** for each input and say why the total can never exceed n.",
        ],
        template="""Input 1: [3, 4, -1, 1], n = 4
i | v | home | array after the swap
0 | 3 | 2    | [-1, 4, 3, 1]
  |   |      |
Final array:
First missing positive:

Input 2: [2, 3, 3, 1, 5, 5], n = 6
i | v | home | array after the swap
  |   |      |
Final array:
Missing:
Duplicates:

Rule for out-of-range values and duplicates:

Swaps: input 1 =    input 2 =    Why at most n:
"""),
    p08)

# =================================================================================================================
# 09 Linked list reversal
# =================================================================================================================
p09 = problem(9, "reverse-sublist", "Reverse part of a linked list", "Medium", fn=("reverseBetween", "reverse_between"),
    params=["values", "left", "right"],
    statement="""
A singly linked list is given as an array of its values, front to back. Reverse the nodes from position `left` to position `right` (1-based, inclusive) and return the list's values in the new order.

The starter code includes a `ListNode` class plus `build_list` / `buildList` and `to_array` / `toArray` helpers. Practise the real pattern: build the list, rewire `next` pointers in one pass with O(1) extra space, then convert back. (Slicing the array would pass the tests but skips the skill this lesson is about.)
""",
    constraints=["1 <= values.length <= 500", "1 <= left <= right <= values.length", "-500 <= values[i] <= 500"],
    hints=["Use a dummy node before the head so reversing from position 1 needs no special case.",
           "Walk prev to the node just before position left. Then right - left times, take the node after cur and move it to the front of the reversed section (right after prev)."],
    starter={"python": PY_LIST + "\n\n" + py_stub("reverse_between", ["values", "left", "right"]).replace(
        "    # your code here\n", "    head = build_list(values)\n    # reverse positions left..right, then return to_array(head)\n"),
        "javascript": JS_LIST + "\n" + js_stub("reverseBetween", ["values", "left", "right"]).replace(
        "  // your code here\n", "  const head = buildList(values);\n  // reverse positions left..right, then return toArray(head)\n")},
    solution={"python": PY_LIST + r"""

def reverse_between(values, left, right):
    dummy = ListNode(0, build_list(values))
    prev = dummy
    for _ in range(left - 1):          # prev = node just before the section
        prev = prev.next
    cur = prev.next                    # becomes the section's tail
    for _ in range(right - left):
        moved = cur.next               # pull the next node out...
        cur.next = moved.next
        moved.next = prev.next         # ...and insert it at the front of the section
        prev.next = moved
    return to_array(dummy.next)
""", "javascript": JS_LIST + r"""
function reverseBetween(values, left, right) {
  const dummy = new ListNode(0, buildList(values));
  let prev = dummy;
  for (let k = 1; k < left; k++) prev = prev.next; // node just before the section
  const cur = prev.next;                           // becomes the section's tail
  for (let k = 0; k < right - left; k++) {
    const moved = cur.next;                        // pull the next node out...
    cur.next = moved.next;
    moved.next = prev.next;                        // ...and insert it at the front
    prev.next = moved;
  }
  return toArray(dummy.next);
}
"""},
    tests=[[[1, 2, 3, 4, 5], 2, 4], [[5], 1, 1], [[1, 2, 3, 4, 5], 1, 5], [[1, 2], 1, 2], [[3, 5], 2, 2],
           [[1, 2, 3, 4, 5, 6], 1, 3], [[1, 2, 3, 4, 5, 6], 4, 6], [[7, 7, -1, 0, 7], 2, 5], [[10, 20, 30], 2, 3]],
    brute=lambda v, l, r: v[:l - 1] + v[l - 1:r][::-1] + v[r:],
    explain=["Positions 2..4 hold 2, 3, 4; reversed they read 4, 3, 2.", "One node: nothing changes."])

lesson(9, "Linked list reversal",
    "In-place reversal rewires next pointers while walking the list, using three references (prev, cur, next) so no node is lost. Whole-list reversal, reversing a sublist, reversing in groups of k and checking palindromes all reduce to it. It costs O(n) time and O(1) space; the risk is pointer bugs, which a dummy head and a drawn diagram prevent.",
    ["Iterative reversal: save next = cur.next, set cur.next = prev, then advance prev = cur, cur = next.",
     "A dummy node before the head removes the special case when the head itself changes.",
     "Sublist reversal: stop at the node before position left, then repeatedly move the next node to the front of the section.",
     "Reverse in k-groups: check that k nodes remain, reverse them, reconnect the group's tail to the next group.",
     "Recursive reversal is elegant but uses O(n) stack, which can overflow on long lists."],
    [("In iterative reversal, what goes wrong if you set cur.next = prev before saving cur.next?",
      ["Nothing, the order does not matter", "You lose the reference to the rest of the list", "The list becomes circular", "prev becomes null"], 1,
      "Overwriting cur.next destroys the only pointer to the remaining nodes. Always store next first."),
     ("Why use a dummy head when reversing positions 1..k?",
      ["It makes the code faster", "It gives a real 'node before the section' even when the section starts at the head",
       "It avoids allocating new nodes", "It is required by the language"], 1,
      "Many list operations need the predecessor of a node. The head has none, so a dummy node supplies one and the head case disappears."),
     ("What are the time and extra space of recursive whole-list reversal on n nodes?",
      ["O(n) time, O(1) space", "O(n) time, O(n) space", "O(n log n) time, O(1) space", "O(n^2) time, O(n) space"], 1,
      "Each node is visited once, but each recursive call adds a stack frame, so space is O(n). The iterative version is O(1) space."),
     ("To check whether a linked list is a palindrome in O(1) space, which combination is standard?",
      ["Copy to an array and compare ends", "Find the middle with fast/slow pointers, reverse the second half, compare, then restore",
       "Use a hash set of values", "Sort the list and compare"], 1,
      "Fast/slow finds the middle in one pass; reversing the second half in place lets you walk both halves together without extra memory.")],
    assignment("Draw every pointer move",
        "You'll reverse a linked list in groups of k by hand, drawing the list as text after each group, then write the pseudocode and check it against edge cases. Write everything in the answer box below: arrows like 3 -> 2 are fine.",
        ["The list after each full group, with prevGroup and the next unprocessed node marked",
         "The four pointer moves for reversing one node, in order, and what breaks if the first is skipped",
         "Pseudocode for reverse-in-k-groups that starts from a dummy node",
         "Three edge cases, each with its input and expected output"],
        ["After group 1: 3 -> 2 -> 1 -> 4 -> 5 -> 6 -> 7. After group 2: 3 -> 2 -> 1 -> 6 -> 5 -> 4 -> 7. 7 is left alone",
         "After group 1, prevGroup is node 1 and the next unprocessed node is 4; after group 2, prevGroup is node 4 and the next unprocessed node is 7",
         "The order is next = cur.next; cur.next = prev; prev = cur; cur = next. Skipping the save loses the rest of the list",
         "The pseudocode checks that k nodes remain before reversing, returns dummy.next, and uses O(n) time and O(1) extra space",
         "Edge cases: k = 1 gives 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7; k = 7 gives 7 -> 6 -> 5 -> 4 -> 3 -> 2 -> 1; k = 8 leaves the list unchanged"],
        minutes=35,
        steps=[
            "Use the list `1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7` and `k = 3`. Reverse each full group of 3 nodes; a last group with fewer than 3 nodes stays as it is. Put a `dummy` node before node 1 and a pointer `prevGroup = dummy` (the node just before the group being reversed).",
            "**Reverse one group at a time.** For each group: check that 3 nodes follow `prevGroup`; reverse them with the three-pointer method; then link `prevGroup` to the group's new first node and the group's new last node to the first node of the next group; finally move `prevGroup` to the group's new last node. After each group, write the whole list and name the nodes `prevGroup` and the next unprocessed node point to.",
            "**Write the pointer moves.** List, in order, the four assignments that reverse one node with `prev`, `cur` and `next`. In one sentence, say what goes wrong if you set `cur.next = prev` before saving `cur.next`.",
            "**Write the pseudocode** for reverse-in-k-groups using the dummy node, and state its time and extra space.",
            "**Check three edge cases** on the same 7-node list, writing the expected output for each: `k = 1`, `k = 7` (the whole list) and `k = 8` (fewer than k nodes from the start).",
        ],
        template="""Start: dummy -> 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7, k = 3, prevGroup = dummy

After group 1:
prevGroup =        next unprocessed node =
After group 2:
prevGroup =        next unprocessed node =
Last group:

Pointer moves for one node:
1.
2.
3.
4.
If cur.next = prev comes before saving it:

Pseudocode:

Time:        Extra space:

Edge cases (input -> expected output):
k = 1 ->
k = 7 ->
k = 8 ->
"""),
    p09)

# =================================================================================================================
# 10 Monotonic stack
# =================================================================================================================
def brute_temps(t):
    out = []
    for i in range(len(t)):
        d = 0
        for j in range(i + 1, len(t)):
            if t[j] > t[i]:
                d = j - i
                break
        out.append(d)
    return out


p10 = problem(10, "daily-temperatures", "Days until warmer", "Medium", fn=("dailyTemperatures", "daily_temperatures"),
    params=["temps"],
    statement="""
`temps[i]` is the temperature on day `i`. For each day, return how many days you must wait for a strictly warmer temperature, or `0` if no warmer day follows.

Use a monotonic stack of day indices whose temperatures are decreasing, so the whole answer takes O(n).
""",
    constraints=["0 <= temps.length <= 10^5", "-50 <= temps[i] <= 60"],
    hints=["Keep a stack of days still waiting for a warmer day.",
           "When today is warmer than the day on top of the stack, that day's wait is today - that day; pop it and repeat."],
    starter=stubs("dailyTemperatures", "daily_temperatures", ["temps"]),
    solution={"python": r"""def daily_temperatures(temps):
    answer = [0] * len(temps)
    stack = []                                    # indices; temps on the stack are decreasing
    for i, t in enumerate(temps):
        while stack and temps[stack[-1]] < t:
            j = stack.pop()
            answer[j] = i - j                     # day j finally found a warmer day
        stack.append(i)
    return answer
""", "javascript": r"""function dailyTemperatures(temps) {
  const answer = new Array(temps.length).fill(0);
  const stack = []; // indices; temps on the stack are decreasing
  for (let i = 0; i < temps.length; i++) {
    while (stack.length && temps[stack[stack.length - 1]] < temps[i]) {
      const j = stack.pop();
      answer[j] = i - j; // day j finally found a warmer day
    }
    stack.push(i);
  }
  return answer;
}
"""},
    tests=[[[73, 74, 75, 71, 69, 72, 76, 73]], [[30, 40, 50, 60]], [[60, 50, 40]], [[]], [[42]], [[50, 50, 50, 51]],
           [[-5, -10, -3, -20, 0]], [[1, 3, 2, 4, 1, 5]], [[89, 62, 70, 58, 47, 47, 46, 76, 100, 70]]],
    brute=brute_temps, explain=["Day 2 (75) waits 4 days for 76 on day 6.", "Each day is warmer than the last."])

lesson(10, "Monotonic stack",
    "A monotonic stack keeps elements in increasing or decreasing order; when a new element breaks the order you pop, and each pop answers a question such as 'what is the next greater element of the popped item?'. Use it for next/previous greater or smaller, stock spans, largest rectangle in a histogram and trapping rain water. Every element is pushed and popped once, so it is O(n) time and O(n) space.",
    ["Next greater element: keep a decreasing stack; the element that pops you is your answer.",
     "Store indices, not values, so you can compute distances and read values from the array.",
     "Decreasing stack finds next greater; increasing stack finds next smaller.",
     "Largest rectangle in a histogram: when a bar pops, its width spans from the new stack top to the current index.",
     "Circular arrays: iterate 2n times with index i % n, pushing only during the first pass."],
    [("To find each element's next strictly greater element to the right, what order does the stack keep (bottom to top)?",
      ["Increasing", "Decreasing (non-increasing)", "Sorted by index only", "Random"], 1,
      "Items wait on the stack until something bigger arrives. Anything bigger pops them, so what remains is non-increasing from bottom to top."),
     ("Why is the monotonic stack O(n) despite the while loop that pops?",
      ["The while loop runs at most once", "Each index is pushed once and popped at most once", "The stack has constant size", "It is actually O(n log n)"], 1,
      "Total pops cannot exceed total pushes, which is n, so the combined work is O(n)."),
     ("In largest-rectangle-in-histogram, a bar of height h is popped at index i and the new stack top is index s. What is the rectangle's width?",
      ["i - s", "i - s - 1", "h", "i"], 1,
      "Bars between s and i (exclusive) are all at least h tall, so the rectangle spans indices s+1..i-1, which is i - s - 1 bars."),
     ("Why store indices instead of values on the stack in 'days until warmer'?",
      ["Indices use less memory", "The answer is a distance, so you need positions, and values are still available as temps[i]",
       "Values cannot be compared", "Stacks cannot store numbers"], 1,
      "The output is i - j, which needs positions. Storing the index keeps both pieces of information.")],
    assignment("Trace a stack through a histogram",
        "You'll find the largest rectangle in a histogram with an increasing monotonic stack, logging every push and pop, and see how a sentinel bar of height 0 empties the stack for you. Write everything in the answer box below.",
        ["The trace table: i, height, popped index, s (new stack top), width, area, stack after the push (one row per pop, one per push)",
         "The largest area and the bars that form it",
         "The push and pop counts",
         "Two or three sentences on the sentinel trick"],
        ["Pops happen at i = 1 (index 0, area 2), i = 4 (index 3, area 6; index 2, area 10) and i = 6 (index 5, area 3; index 4, area 8; index 1, area 6)",
         "The largest area is 10: heights 5 and 6 at indices 2 and 3, width 2",
         "Every width is i - s - 1, or i when the stack is empty after the pop (index 0 at i = 1 has width 1; index 1 at i = 6 has width 6)",
         "There are 7 pushes (including the sentinel) and 6 pops: each at most n + 1 = 7",
         "The sentinel of height 0 is shorter than every bar, so it pops everything left on the stack without a second loop after the main one"],
        minutes=35,
        steps=[
            "Use `heights = [2, 1, 5, 6, 2, 3]` and append a sentinel bar of height 0, so you process indices 0 to 6. The stack holds indices, and their heights increase from bottom to top.",
            "**Trace the stack.** For each `i`: while the stack is not empty and `heights[top] > heights[i]`, pop `j = top`. After the pop, let `s` be the new top. The popped bar's width is `i - s - 1`, or `i` if the stack is now empty, and its area is `heights[j] * width`. When no more pops apply, push `i`. Write one row per pop and one row per push.",
            "**Read off the answer.** Give the largest area and which bars (indices and heights) form it.",
            "**Count the work.** Count all pushes and all pops, and say in one sentence why the total is O(n) even though there is a `while` inside a `for`.",
            "**Explain the sentinel.** In two or three sentences, say what would be left on the stack at the end without the 0 bar and what extra code you would need.",
        ],
        template="""heights = [2, 1, 5, 6, 2, 3] + sentinel 0
i | height | popped | s    | width | area | stack after push
0 | 2      | -      | -    | -     | -    | [0]
1 | 1      | 0      | none | 1     | 2    |
1 | 1      | -      | -    | -     | -    | [1]
  |        |        |      |       |      |

Largest area:      bars:

Pushes =     Pops =     Why O(n):

Sentinel:
"""),
    p10)

# =================================================================================================================
# 11 Tree BFS
# =================================================================================================================
def brute_zigzag(values):
    root = py_tree_brute_levels(values)
    levels, frontier = [], [root] if root else []
    while frontier:
        levels.append([n["val"] for n in frontier])
        frontier = [c for n in frontier for c in (n["l"], n["r"]) if c]
    return [lv if d % 2 == 0 else lv[::-1] for d, lv in enumerate(levels)]


p11 = problem(11, "zigzag-levels", "Zigzag level order", "Medium", fn=("zigzagLevels", "zigzag_levels"), params=["tree"],
    statement="""
A binary tree is given as a level-order array where `null` (`None` in Python) marks a missing child, the same format LeetCode uses: `[3, 9, 20, null, null, 15, 7]` is a root 3 with children 9 and 20, and 20 has children 15 and 7.

Return the node values level by level, alternating direction: the first level left to right, the next right to left, and so on. An empty tree returns `[]`.

The starter includes a `TreeNode` class and a `build_tree` / `buildTree` helper. Use breadth-first search with a queue, processing one whole level per round.
""",
    constraints=["0 <= number of nodes <= 2000", "-100 <= node value <= 100"],
    hints=["Record the queue's length at the start of a round: that many nodes form the current level.",
           "Collect the level left to right, then reverse it on odd-numbered levels."],
    starter={"python": PY_TREE + "\n\n" + py_stub("zigzag_levels", ["tree"]).replace(
        "    # your code here\n", "    root = build_tree(tree)\n    # breadth-first search, one level at a time\n"),
        "javascript": JS_TREE + "\n" + js_stub("zigzagLevels", ["tree"]).replace(
        "  // your code here\n", "  const root = buildTree(tree);\n  // breadth-first search, one level at a time\n")},
    solution={"python": PY_TREE + r"""

from collections import deque


def zigzag_levels(tree):
    root = build_tree(tree)
    if root is None:
        return []
    out, queue = [], deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):        # exactly the nodes of this level
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        out.append(level if len(out) % 2 == 0 else level[::-1])
    return out
""", "javascript": JS_TREE + r"""
function zigzagLevels(tree) {
  const root = buildTree(tree);
  if (!root) return [];
  const out = [];
  let level = [root];
  while (level.length) {
    const vals = level.map((n) => n.val);
    out.push(out.length % 2 === 0 ? vals : vals.reverse());
    const next = [];
    for (const n of level) { if (n.left) next.push(n.left); if (n.right) next.push(n.right); }
    level = next; // whole next level at once (an index-based queue works too)
  }
  return out;
}
"""},
    tests=[[[3, 9, 20, None, None, 15, 7]], [[1]], [[]], [[1, 2, 3, 4, 5, 6, 7]], [[1, 2, None, 3, None, 4]],
           [[1, None, 2, None, 3]], [[1, 2, 3, 4, None, None, 5, 6, None, None, 7]], [[0, -1, 1, -2, None, None, 2]],
           [[5, 4, 8, 11, None, 13, 4, 7, 2, None, None, 5, 1]]],
    brute=brute_zigzag, explain=["Level 2 is read right to left: 20 then 9.", "A single node is one level."])

lesson(11, "Tree BFS",
    "Breadth-first search visits a tree level by level using a FIFO queue. Snapshot the queue's size at the start of each round and you get clean per-level processing: level order, zigzag, right-side view, level averages and minimum depth. It costs O(n) time and O(w) space, where w is the widest level (up to about n/2 in a complete tree).",
    ["Queue, not stack: FIFO order is what makes it level by level.",
     "Per-level loop: size = len(queue); process exactly size nodes; their children form the next level.",
     "Minimum depth: BFS can stop at the first leaf it meets; DFS would have to explore everything.",
     "Right-side view = last node of each level; level averages = sum / size per round.",
     "In Python use collections.deque; list.pop(0) is O(n) per call."],
    [("Why does BFS find the minimum depth of a tree faster than DFS in many trees?",
      ["BFS uses less memory", "BFS reaches the shallowest leaf first and can stop there", "DFS cannot detect leaves", "BFS sorts the nodes"], 1,
      "BFS explores in order of depth, so the first leaf it dequeues is the shallowest. DFS may dive deep into a long branch first."),
     ("What is the peak memory of BFS on a perfect binary tree with n nodes?",
      ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 2,
      "The last level holds about n/2 nodes, and they all sit in the queue at once. DFS on the same tree needs only O(log n)."),
     ("How do you know where one level ends and the next begins in a single queue?",
      ["Check whether a node is a left child", "Record the queue length before processing a round and pop exactly that many",
       "Push a sentinel after every node", "Compare node values"], 1,
      "At the start of a round the queue contains exactly the current level. Its length tells you how many pops belong to that level."),
     ("In Python, why use collections.deque for the queue instead of a list with pop(0)?",
      ["deque is sorted", "list.pop(0) shifts every element, O(n) per pop, making BFS O(n^2)", "Lists cannot hold objects", "deque uses less memory per item"], 1,
      "deque.popleft() is O(1). Popping the front of a list moves all remaining elements.")],
    assignment("Run BFS by hand on a full and a skewed tree",
        "You'll run level-by-level BFS on two trees of very different shapes, read three answers off each, and compare how much memory BFS and DFS need on each shape. Write everything in the answer box below.",
        ["Each tree drawn as text, one level per line",
         "The queue at the start of every round, for both trees",
         "Level order, zigzag order and right-side view for both trees",
         "The largest queue size and the tree height for both trees, and two sentences comparing BFS and DFS memory"],
        ["The full tree has 1 on top, 2 and 3 below, then 4, 5, 6, 7; the skewed tree is a chain 1, 2, 3, 4 going down the left side",
         "Full tree rounds start with [1], [2, 3], [4, 5, 6, 7]; skewed tree rounds start with [1], [2], [3], [4]",
         "Full tree: levels [[1], [2, 3], [4, 5, 6, 7]], zigzag [[1], [3, 2], [4, 5, 6, 7]], right view [1, 3, 7]",
         "Skewed tree: levels [[1], [2], [3], [4]], zigzag [[1], [2], [3], [4]], right view [1, 2, 3, 4]",
         "Full tree: queue up to 4, height 3, so DFS needs less memory. Skewed tree: queue 1, height 4, so BFS needs less, since every level holds one node"],
        minutes=30,
        steps=[
            "Both trees use the level-order array format of this lesson's code problem, where `None` means a missing child: tree A is `[1, 2, 3, 4, 5, 6, 7]` and tree B is `[1, 2, None, 3, None, 4]`. **Draw each tree** as text, one level per line.",
            "**Run BFS on each tree.** Start with the root in the queue. Each round: record `size = len(queue)` and write down the queue; pop exactly `size` nodes, left to right, and push each popped node's left child, then its right child. Stop when the queue is empty.",
            "**Read off three answers** for each tree: the level order (one list per round), the zigzag order (reverse every second level, starting with the second) and the right-side view (the last node of each round).",
            "**Compare memory.** For each tree, give the largest number of nodes in the queue at any moment and the tree height (nodes on the longest root-to-leaf path, which is how deep DFS's stack gets). In two sentences, say which search uses less memory on each shape and why.",
        ],
        template="""Tree A: [1, 2, 3, 4, 5, 6, 7]

Queue at the start of each round:
round 1: [1]
round 2:
Level order:
Zigzag:
Right view:

Tree B: [1, 2, None, 3, None, 4]

Queue at the start of each round:
round 1: [1]
Level order:
Zigzag:
Right view:

Largest queue: A =    B =      Height: A =    B =
BFS vs DFS memory:
"""),
    p11)

# =================================================================================================================
# 12 Tree DFS
# =================================================================================================================
def brute_diameter(values):
    root = py_tree_brute_levels(values)
    nodes, adj, stack = [], {}, [root] if root else []
    while stack:
        n = stack.pop(); nodes.append(id(n)); adj.setdefault(id(n), [])
        for c in (n["l"], n["r"]):
            if c:
                adj.setdefault(id(c), []); adj[id(n)].append(id(c)); adj[id(c)].append(id(n)); stack.append(c)
    best = 0
    for s in nodes:  # BFS from every node: O(n^2) but simple
        dist, q = {s: 0}, [s]
        for u in q:
            for v in adj[u]:
                if v not in dist:
                    dist[v] = dist[u] + 1; q.append(v)
        best = max(best, max(dist.values()))
    return best


p12 = problem(12, "tree-diameter", "Diameter of a binary tree", "Easy", fn=("diameter", "diameter"), params=["tree"],
    statement="""
A binary tree is given as a level-order array with `null` (`None` in Python) for missing children, e.g. `[1, 2, 3, 4, 5]`.

Return the tree's diameter: the number of edges on the longest path between any two nodes. The path does not have to pass through the root. An empty tree or a single node has diameter `0`.

The starter includes a `TreeNode` class and a `build_tree` / `buildTree` helper. Solve it with one post-order depth-first search.
""",
    constraints=["0 <= number of nodes <= 2000", "-100 <= node value <= 100"],
    hints=["Let height(node) be the number of nodes on the longest downward path from node. The longest path that bends at node has height(left) + height(right) edges.",
           "Compute heights bottom-up and update a running best at every node."],
    starter={"python": PY_TREE + "\n\n" + py_stub("diameter", ["tree"]).replace(
        "    # your code here\n", "    root = build_tree(tree)\n    # post-order DFS: compute heights, track the best path\n"),
        "javascript": JS_TREE + "\n" + js_stub("diameter", ["tree"]).replace(
        "  // your code here\n", "  const root = buildTree(tree);\n  // post-order DFS: compute heights, track the best path\n")},
    solution={"python": PY_TREE + r"""

def diameter(tree):
    root = build_tree(tree)
    best = 0

    def height(node):                   # nodes on the longest downward path
        nonlocal best
        if node is None:
            return 0
        left, right = height(node.left), height(node.right)
        best = max(best, left + right)  # edges on the longest path bending here
        return 1 + max(left, right)

    height(root)
    return best
""", "javascript": JS_TREE + r"""
function diameter(tree) {
  const root = buildTree(tree);
  let best = 0;
  const height = (node) => {            // nodes on the longest downward path
    if (!node) return 0;
    const l = height(node.left), r = height(node.right);
    best = Math.max(best, l + r);       // edges on the longest path bending here
    return 1 + Math.max(l, r);
  };
  height(root);
  return best;
}
"""},
    tests=[[[1, 2, 3, 4, 5]], [[1, 2]], [[]], [[1]], [[1, 2, 3]], [[1, 2, None, 3, None, 4, None, 5]],
           [[1, 2, 3, None, None, 4, 5, 6, None, None, 7, 8, None, None, 9]], [[4, -7, -3, None, None, -9, -3, 9, -7, -4, None, 6, None, -6, -6]],
           [[1, 2, 3, 4, 5, 6, 7, 8, None, None, None, None, None, None, 9]]],
    brute=brute_diameter, explain=["The path 4 -> 2 -> 1 -> 3 has 3 edges.", "One edge."])

lesson(12, "Tree DFS",
    "Depth-first search explores a tree branch by branch, recursively or with an explicit stack. Choose the visit order by what each node needs: pre-order to pass information down (path sums, bounds), in-order for sorted BST output, post-order when a node's answer depends on its children (height, diameter, balanced check). It is O(n) time and O(h) stack space, where h is the height: O(log n) if balanced, O(n) if skewed.",
    ["Pre-order passes state down (running sum, allowed BST range); post-order combines results coming up.",
     "Return one thing to the parent (e.g. height) and track the global answer separately (e.g. best diameter).",
     "In-order traversal of a BST visits keys in sorted order: validate a BST or find the k-th smallest.",
     "Deep or skewed trees can overflow the recursion stack; convert to an explicit stack when depth may reach thousands.",
     "Root-to-leaf problems must check for a leaf (no children), not just a null node."],
    [("Computing the diameter needs each node's left and right heights. Which traversal order fits?",
      ["Pre-order", "In-order", "Post-order", "Level order"], 2,
      "A node can only combine its children's heights after both subtrees have been processed, which is exactly post-order."),
     ("What is the worst-case extra space of recursive DFS on a tree with n nodes?",
      ["O(1)", "O(log n)", "O(n), for a skewed tree", "O(n^2)"], 2,
      "Stack depth equals the tree height. A degenerate tree (a linked list) has height n."),
     ("Validating a BST by only checking node.left.val < node.val < node.right.val at every node fails on which tree?",
      ["[2, 1, 3]", "[5, 1, 6, null, null, 3, 7]", "[1]", "[]"], 1,
      "3 is less than 5 but sits in 5's right subtree. Pass a (low, high) range down with pre-order, or check in-order output is increasing."),
     ("For 'has a root-to-leaf path summing to target', why is checking 'node is None and remaining == 0' a bug?",
      ["It is slower", "A node with one child would count its empty side as a leaf, accepting a path that stops early",
       "It never returns true", "None nodes cannot be compared"], 1,
      "For tree [1, 2] and target 1, the missing right child of 1 looks like a leaf. Check node.left is None and node.right is None instead.")],
    assignment("Design the return value",
        "You'll decide, for three tree problems, what each DFS call hands back to its parent and what it keeps on the side, then trace maximum path sum by hand on a tree with a negative root. Write everything in the answer box below.",
        ["The design table: problem, visit order, value returned upward, global state",
         "The trace table: node, left gain, right gain, path through the node, value returned, best so far",
         "The final answer and the path that gives it",
         "One or two sentences on why negative gains are clamped to 0",
         "The recursion depth for a balanced tree and for a skewed tree of n nodes"],
        ["All three are post-order: a node needs both children's results before it can compute its own",
         "Max depth returns a height and needs no global state; is-balanced returns a height (or a 'not balanced' signal such as -1); max path sum returns the best one-sided gain and keeps the best full path in a global",
         "The trace visits 9, 15, 7, 20, -10 in that order; node 20 has path 15 + 20 + 7 = 42 and returns 35; the root has path 9 - 10 + 35 = 34 and returns 25",
         "The answer is 42 (15 -> 20 -> 7), and it does not pass through the root",
         "Clamping says: a subtree with a negative gain is better left out, so take max(gain, 0)",
         "The depth is about log n when balanced and n when skewed, which can overflow the stack for thousands of levels"],
        minutes=35,
        steps=[
            "Trees use the level-order array format of this lesson's code problem, with `None` for a missing child. Three problems: **maximum depth** (the number of nodes on the longest root-to-leaf path), **is-balanced** (at every node, the heights of the left and right subtrees differ by at most 1) and **maximum path sum** (the largest sum of values along any path between two nodes; the path need not pass through the root).",
            "**Fill in the design table.** For each problem, write the visit order (pre, in or post), the single value each call returns to its parent, and the global state it keeps, or 'none'.",
            "**Trace maximum path sum** on `[-10, 9, 20, None, None, 15, 7]`. At each node: `left = max(gain(left child), 0)`, `right = max(gain(right child), 0)`, with an empty child giving 0; update `best` with `node + left + right`; return `node + max(left, right)`. Write one row per node in the order the calls finish.",
            "**Give the answer** and write the path of nodes that produces it.",
            "**Explain the clamp.** In one or two sentences, say why a negative gain is replaced by 0 rather than added.",
            "**State the stack depth** of the recursion for a balanced tree and for a skewed tree (a chain) of `n` nodes, and what you would do if the depth could reach thousands.",
        ],
        template="""Design
problem        | order | returns upward | global state
max depth      |       |                |
is-balanced    |       |                |
max path sum   |       |                |

Trace: [-10, 9, 20, None, None, 15, 7]
node | left gain | right gain | path through node | returns | best
9    | 0         | 0          | 9                 | 9       | 9
     |           |            |                   |         |

Answer:      path:

Why clamp to 0:

Stack depth: balanced =      skewed =
"""),
    p12)

# =================================================================================================================
# 13 Graph traversal
# =================================================================================================================
def brute_fill(image, sr, sc, color):
    img = [row[:] for row in image]
    old = img[sr][sc]
    changed = True
    img[sr][sc] = -999
    while changed:  # repeat relaxation until nothing changes
        changed = False
        for r in range(len(img)):
            for c in range(len(img[0])):
                if img[r][c] == old:
                    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        rr, cc = r + dr, c + dc
                        if 0 <= rr < len(img) and 0 <= cc < len(img[0]) and img[rr][cc] == -999:
                            img[r][c] = -999; changed = True; break
    return [[color if v == -999 else v for v in row] for row in img]


p13 = problem(13, "flood-fill", "Flood fill", "Easy", fn=("floodFill", "flood_fill"), params=["image", "sr", "sc", "color"],
    statement="""
An image is a grid of integers, one per pixel. Starting at pixel `(sr, sc)`, repaint it and every pixel connected to it with `color`. Two pixels are connected when they share an edge (up, down, left, right) and have the same original colour as the starting pixel.

Return the repainted image. A grid is a graph: each pixel is a node and its four neighbours are its edges, so use BFS or DFS with a visited check.
""",
    constraints=["1 <= rows, cols <= 50", "0 <= image[r][c], color < 2^16", "(sr, sc) is inside the grid"],
    hints=["If the start pixel already has the new colour, return the image unchanged, otherwise your visited check (same old colour) never stops.",
           "Use an explicit stack or queue of cells; repaint a cell when you push it so it is never pushed twice."],
    starter=stubs("floodFill", "flood_fill", ["image", "sr", "sc", "color"]),
    solution={"python": r"""def flood_fill(image, sr, sc, color):
    old = image[sr][sc]
    if old == color:
        return image
    rows, cols = len(image), len(image[0])
    image[sr][sc] = color
    stack = [(sr, sc)]
    while stack:                                   # iterative DFS: no recursion limit worries
        r, c = stack.pop()
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and image[nr][nc] == old:
                image[nr][nc] = color              # repaint on push = mark visited
                stack.append((nr, nc))
    return image
""", "javascript": r"""function floodFill(image, sr, sc, color) {
  const old = image[sr][sc];
  if (old === color) return image;
  const rows = image.length, cols = image[0].length;
  image[sr][sc] = color;
  const stack = [[sr, sc]];
  while (stack.length) {                         // iterative DFS
    const [r, c] = stack.pop();
    for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && image[nr][nc] === old) {
        image[nr][nc] = color;                   // repaint on push = mark visited
        stack.push([nr, nc]);
      }
    }
  }
  return image;
}
"""},
    tests=[[[[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2], [[[0, 0, 0], [0, 0, 0]], 0, 0, 0], [[[5]], 0, 0, 7],
           [[[1, 0, 1], [0, 1, 0], [1, 0, 1]], 1, 1, 3], [[[2, 2, 2, 2], [2, 3, 3, 2], [2, 3, 3, 2], [2, 2, 2, 2]], 0, 0, 9],
           [[[2, 2, 2, 2], [2, 3, 3, 2], [2, 3, 3, 2], [2, 2, 2, 2]], 2, 2, 9], [[[1, 2, 1, 2, 1]], 0, 2, 4],
           [[[0, 1], [1, 0]], 0, 1, 0], [[[4, 4, 0], [0, 4, 0], [0, 4, 4], [4, 0, 4]], 0, 0, 1]],
    brute=brute_fill, explain=["The bottom-right 1 is not edge-connected to the start, so it stays.", "Already the target colour: no change."])

lesson(13, "Graph traversal",
    "Graph traversal visits every node reachable from a start using BFS (queue, explores by distance) or DFS (stack or recursion, explores by depth), with a visited set so cycles do not loop forever. Grids, friend networks, dependency maps and state spaces are all graphs. Both run in O(V + E) time and O(V) space; BFS additionally gives shortest paths when every edge has the same weight.",
    ["Always mark visited when you push, not when you pop, or a node can be queued many times.",
     "BFS gives shortest path lengths in unweighted graphs; DFS does not.",
     "Connected components / number of islands: start a traversal from every unvisited node and count the starts.",
     "Grids are implicit graphs: neighbours are (r +/- 1, c) and (r, c +/- 1) inside the bounds.",
     "Multi-source BFS (all rotten oranges, all gates) starts with every source in the queue at distance 0."],
    [("You need the fewest moves for a knight to go between two squares on a chessboard. Which traversal and why?",
      ["DFS, because it explores deeper first", "BFS, because every move costs the same, so the first time you reach the target is the shortest",
       "Dijkstra with a heap is required", "Topological sort"], 1,
      "With unit edge weights BFS visits nodes in order of distance. Dijkstra also works but is unnecessary overhead."),
     ("What is the time complexity of BFS or DFS on a graph stored as adjacency lists?",
      ["O(V^2)", "O(V + E)", "O(E log V)", "O(V log V)"], 1,
      "Each vertex is enqueued once and each adjacency list is scanned once. An adjacency matrix would make it O(V^2)."),
     ("A BFS marks nodes visited when popped instead of when pushed. What is the consequence?",
      ["Wrong distances", "The same node can be pushed many times, blowing up time and memory on dense graphs",
       "Infinite loop on any tree", "No consequence"], 1,
      "Two neighbours can both push the same unvisited node before it is popped. Marking on push guarantees one entry per node."),
     ("How do you count the number of islands (groups of connected 1s) in a grid?",
      ["Count all 1 cells", "Run a traversal from each unvisited 1, marking its whole island, and count how many traversals you start",
       "Sort the cells by row", "Use binary search on each row"], 1,
      "Each traversal consumes exactly one connected component, so the number of starts equals the number of islands. Cost is O(rows * cols).")],
    assignment("Rotting oranges, by hand",
        "You'll run multi-source BFS by hand to find how many minutes it takes for rot to reach every orange, find a grid where it never does, and explain why DFS gets the minutes wrong. Write everything in the answer box below.",
        ["The minute table: minute, oranges that rot during it (as (row, col)), queue for the next minute",
         "The final grid and the minute count",
         "The second grid's answer and the cell that never rots",
         "Two or three sentences on marking on push, and the time cost",
         "Two or three sentences on why DFS gives wrong times"],
        ["Minute 1 rots (1, 0) and (0, 1); minute 2 rots (1, 1) and (0, 2); minute 3 rots (2, 1); minute 4 rots (2, 2)",
         "The final grid is [[2, 2, 2], [2, 2, 0], [0, 2, 2]], and the answer is 4 minutes",
         "The second grid returns -1: the orange at (2, 0) is walled off by empty cells",
         "Marking rotten when enqueued stops two neighbours from queuing the same orange twice; the cost is O(rows * cols)",
         "DFS follows one chain deep before trying neighbours, so the first time it reaches an orange is not the shortest number of minutes"],
        minutes=30,
        steps=[
            "Use the grid `[[2, 1, 1], [1, 1, 0], [0, 1, 1]]`: 2 is rotten, 1 is fresh, 0 is empty. Each minute, every rotten orange rots its fresh neighbours up, down, left and right (not diagonally). The answer is the number of minutes until no fresh orange is left, or -1 if one never rots.",
            "**Seed the queue.** Put every rotten orange in the queue at minute 0 and count the fresh ones.",
            "**Run one round per minute.** Each round, pop exactly the oranges that were in the queue when the round started. For each, check its four neighbours inside the grid: if one is fresh, set it to 2 right away (mark on push), lower the fresh count and push it. Stop when the fresh count is 0 or the queue is empty. Write one row per minute.",
            "**Write the final grid** and the answer.",
            "**Find a -1 case.** Run the same rules on `[[2, 1, 1], [0, 1, 1], [1, 0, 1]]`. Give the answer and the cell that never rots.",
            "**Explain the choices.** In two or three sentences, say why oranges are marked rotten when pushed rather than when popped, and give the time cost. Then, in two or three sentences, say why a DFS from the rotten orange would report wrong times.",
        ],
        template="""Grid: [[2, 1, 1], [1, 1, 0], [0, 1, 1]]
Minute 0 queue: [(0, 0)]   fresh = 6

minute | rots during this minute | queue for the next minute
1      | (1, 0), (0, 1)          | [(1, 0), (0, 1)]
2      |                         |

Final grid:
Answer:

Second grid answer:     cell that never rots:

Mark on push, and cost:

Why DFS gets the minutes wrong:
"""),
    p13)

# =================================================================================================================
# 14 Topological sort
# =================================================================================================================
def brute_course(n, prereqs):
    done, order = set(), []
    while len(order) < n:
        ready = [c for c in range(n) if c not in done and all(b in done for a, b in prereqs if a == c)]
        if not ready:
            return []
        done.add(ready[0]); order.append(ready[0])
    return order


p14 = problem(14, "course-order", "Course order", "Medium", fn=("courseOrder", "course_order"), params=["n", "prereqs"],
    statement="""
There are `n` courses labelled `0` to `n - 1`. Each pair `[a, b]` in `prereqs` means course `b` must be taken before course `a`.

Return an order in which to take all the courses. Many orders can be valid, so to make the answer unique: whenever several courses are available (all their prerequisites taken), always take the smallest label first. If the prerequisites contain a cycle and no complete order exists, return `[]`.

Use Kahn's algorithm (in-degrees plus a queue of ready courses); a min-heap as the queue gives the smallest-first rule.
""",
    constraints=["1 <= n <= 2000", "0 <= prereqs.length <= 5000", "0 <= a, b < n, a != b", "No duplicate pairs"],
    hints=["Build adjacency lists b -> a and count each course's in-degree (number of prerequisites).",
           "Start with every in-degree-0 course in a min-heap. Pop the smallest, append it, decrement its dependants and push any that reach 0. If you output fewer than n courses, there is a cycle."],
    starter=stubs("courseOrder", "course_order", ["n", "prereqs"]),
    solution={"python": r"""import heapq


def course_order(n, prereqs):
    after = [[] for _ in range(n)]          # b -> courses that need b
    indeg = [0] * n
    for a, b in prereqs:
        after[b].append(a)
        indeg[a] += 1
    ready = [c for c in range(n) if indeg[c] == 0]
    heapq.heapify(ready)                    # smallest available label first
    order = []
    while ready:
        c = heapq.heappop(ready)
        order.append(c)
        for nxt in after[c]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                heapq.heappush(ready, nxt)
    return order if len(order) == n else []   # leftovers sit on a cycle
""", "javascript": JS_HEAP + r"""
function courseOrder(n, prereqs) {
  const after = Array.from({ length: n }, () => []); // b -> courses that need b
  const indeg = new Array(n).fill(0);
  for (const [a, b] of prereqs) { after[b].push(a); indeg[a]++; }
  const ready = new MinHeap((x, y) => x < y);        // smallest available label first
  for (let c = 0; c < n; c++) if (indeg[c] === 0) ready.push(c);
  const order = [];
  while (ready.size) {
    const c = ready.pop();
    order.push(c);
    for (const nxt of after[c]) if (--indeg[nxt] === 0) ready.push(nxt);
  }
  return order.length === n ? order : []; // leftovers sit on a cycle
}
"""},
    tests=[[4, [[1, 0], [2, 0], [3, 1], [3, 2]]], [2, [[1, 0], [0, 1]]], [1, []], [3, []], [3, [[0, 2], [1, 2]]],
           [5, [[0, 4], [4, 3], [3, 2], [2, 1]]], [4, [[1, 0], [2, 1], [3, 2], [1, 3]]], [6, [[5, 0], [4, 0], [5, 2], [2, 3], [3, 1], [4, 1]]],
           [3, [[1, 0], [2, 0], [2, 1]]], [5, [[1, 0], [2, 1], [0, 2], [4, 3]]]],
    brute=brute_course, explain=["0 first, then 1 and 2 (smallest first), then 3.", "0 and 1 need each other: a cycle."])

lesson(14, "Topological sort",
    "A topological order lists the nodes of a directed acyclic graph so every edge points forward: prerequisites before courses, build steps before the steps that use them. Kahn's algorithm repeatedly removes nodes with in-degree 0; DFS emits nodes in reverse post-order. Both take O(V + E), and both detect cycles: Kahn's outputs fewer than V nodes, DFS finds a back edge to a node still on the stack.",
    ["Only DAGs have a topological order; a cycle means 'impossible' (course schedule, circular imports).",
     "Kahn's: compute in-degrees, queue all zeros, pop, decrement neighbours, enqueue new zeros.",
     "Cycle check with Kahn's: if the output has fewer than V nodes, the rest lie on or behind a cycle.",
     "DFS version: three colours (unvisited, in progress, done); an edge to an in-progress node is a cycle.",
     "Orders are not unique; a min-heap instead of a queue gives the lexicographically smallest one at O((V + E) log V)."],
    [("Kahn's algorithm finished and output 7 of 10 nodes. What does that mean?",
      ["The graph is disconnected", "There is a cycle; the 3 remaining nodes never reached in-degree 0",
       "The graph has 3 sources", "The algorithm has a bug: it always outputs every node"], 1,
      "Nodes on a cycle always keep at least one incoming edge from another cycle node, so they never become ready. Disconnected DAGs still output every node."),
     ("In DFS-based topological sort, when is a node added to the output list?",
      ["When it is first discovered", "After all of its descendants have finished (post-order), then the list is reversed",
       "When its in-degree reaches 0", "In order of label"], 1,
      "A node finishes only after everything it points to has finished. Reversing finish order therefore puts every node before its dependants."),
     ("For prerequisites given as [course, prereq], which direction should edges point for Kahn's algorithm?",
      ["course -> prereq", "prereq -> course", "Both directions", "Direction does not matter"], 1,
      "Edges must point from what comes first to what depends on it, so in-degree counts unmet prerequisites."),
     ("What is the time complexity of Kahn's algorithm with a plain FIFO queue?",
      ["O(V^2)", "O(V + E)", "O(E log V)", "O(V log V + E^2)"], 1,
      "Each node is enqueued and dequeued once and each edge decrements one in-degree once. A min-heap adds a log V factor.")],
    assignment("Order a build pipeline",
        "You'll order a build's tasks with Kahn's algorithm, read off which tasks can run in parallel, then add one bad edge and show how both Kahn's algorithm and the DFS method catch the cycle. Write everything in the answer box below.",
        ["The in-degree table before you start",
         "The rounds table: round, ready tasks, and the full order",
         "The tasks that can run in parallel, read off the rounds",
         "The Kahn's result with the extra edge, and why",
         "The DFS trace with the extra edge: the path in progress and the edge that reveals the cycle"],
        ["In-degrees: lint 0, compile 1, test 1, docs 1, package 2, deploy 1",
         "Rounds: [lint], [compile], [docs, test], [package], [deploy]; the order is lint, compile, docs, test, package, deploy",
         "test and docs can run in parallel: they come out in the same round",
         "With deploy -> lint, every task has in-degree at least 1, so nothing is ever ready and the output is empty (fewer than 6 tasks means a cycle)",
         "The DFS path in progress is lint, compile, test, package, deploy, and the edge deploy -> lint points at lint, which is still in progress"],
        minutes=30,
        steps=[
            "Tasks: `lint`, `compile`, `test`, `docs`, `package`, `deploy`. An edge `a -> b` means `a` must finish before `b` starts: lint -> compile, compile -> test, compile -> docs, test -> package, docs -> package, package -> deploy.",
            "**Count in-degrees.** For each task, count the edges pointing into it.",
            "**Run Kahn's algorithm in rounds.** Round 1 is every task with in-degree 0. Each round, output all ready tasks (alphabetically when there are several), subtract 1 from the in-degree of each task they point to, and the tasks that drop to 0 form the next round. Write one row per round, then the full order.",
            "**Find the parallel work.** Say which tasks can run at the same time and how the rounds show it.",
            "**Add a cycle with Kahn's.** Add the edge `deploy -> lint` and rerun from step 2. Give the output and say how Kahn's algorithm tells you a cycle exists.",
            "**Catch it with DFS.** With the extra edge, run DFS with three colours (unvisited, in progress, done) starting at `lint`, following each task's edges in the order listed above. Stop at the first edge that points to a task still in progress, and write the path in progress at that moment and that edge.",
        ],
        template="""In-degrees
task    | in-degree
lint    | 0
compile |
test    |
docs    |
package |
deploy  |

Rounds
round | ready tasks
1     | lint
2     |
Order:

Parallel:

With deploy -> lint
In-degrees:
Kahn's output:      Why it shows a cycle:

DFS path in progress:
Edge that reveals the cycle:
"""),
    p14)

# =================================================================================================================
# 15 Union-Find
# =================================================================================================================
def brute_redundant(edges):
    n = len(edges)
    for k in range(n - 1, -1, -1):
        rest = edges[:k] + edges[k + 1:]
        adj = {i: [] for i in range(1, n + 1)}
        for a, b in rest:
            adj[a].append(b); adj[b].append(a)
        seen, st = {1}, [1]
        while st:
            u = st.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v); st.append(v)
        if len(seen) == n:
            return edges[k]
    return []


p15 = problem(15, "redundant-connection", "Redundant connection", "Medium", fn=("redundantConnection", "redundant_connection"),
    params=["edges"],
    statement="""
A network started as a tree of `n` nodes labelled `1` to `n`, then one extra undirected edge was added, creating exactly one cycle. `edges` lists all `n` edges.

Return the edge that can be removed so the remaining edges form a tree again. If several edges qualify, return the one that appears last in `edges`.

Use Union-Find (disjoint set union): process edges in order, and the first edge whose two ends are already connected is the answer.
""",
    constraints=["3 <= n == edges.length <= 1000", "1 <= a, b <= n, a != b", "No repeated edges", "The graph is connected"],
    hints=["find(x) follows parents to the root; union(a, b) links one root under the other.",
           "If find(a) == find(b) before you union them, edge [a, b] closes the cycle. Add path compression and union by size for near-O(1) operations."],
    starter=stubs("redundantConnection", "redundant_connection", ["edges"]),
    solution={"python": r"""def redundant_connection(edges):
    parent = list(range(len(edges) + 1))
    size = [1] * (len(edges) + 1)

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]      # path halving
            x = parent[x]
        return x

    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra == rb:
            return [a, b]                      # already connected: this edge closes the cycle
        if size[ra] < size[rb]:
            ra, rb = rb, ra
        parent[rb] = ra                        # union by size
        size[ra] += size[rb]
    return []
""", "javascript": r"""function redundantConnection(edges) {
  const parent = Array.from({ length: edges.length + 1 }, (_, i) => i);
  const size = new Array(edges.length + 1).fill(1);
  const find = (x) => {
    while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } // path halving
    return x;
  };
  for (const [a, b] of edges) {
    let ra = find(a), rb = find(b);
    if (ra === rb) return [a, b]; // already connected: this edge closes the cycle
    if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
    parent[rb] = ra;              // union by size
    size[ra] += size[rb];
  }
  return [];
}
"""},
    tests=[[[[1, 2], [1, 3], [2, 3]]], [[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]], [[[3, 1], [1, 2], [2, 3]]],
           [[[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]]], [[[2, 3], [5, 2], [1, 5], [4, 2], [4, 1]]],
           [[[1, 4], [3, 4], [1, 3], [1, 2], [4, 5]]], [[[1, 2], [1, 3], [1, 4], [1, 5], [4, 6], [5, 6]]],
           [[[9, 10], [5, 8], [2, 6], [1, 5], [3, 8], [4, 9], [8, 10], [4, 10], [6, 8], [7, 9]]]],
    brute=brute_redundant, explain=["Removing [2, 3] leaves a tree.", "The cycle is 1-2-3-4-1; [1, 4] comes last among its edges."])

lesson(15, "Union-Find",
    "Union-Find (disjoint set union) tracks which items belong to the same group under merges. find(x) returns a group's representative; union(a, b) merges two groups. With path compression and union by rank or size, each operation costs amortised O(alpha(n)), effectively constant. Use it for dynamic connectivity, counting components, detecting cycles in undirected graphs and Kruskal's minimum spanning tree.",
    ["Two operations: find (with path compression) and union (attach the smaller tree under the larger).",
     "Cycle in an undirected graph: an edge whose endpoints already share a root closes a cycle.",
     "Count components: start at n, subtract one for every successful union.",
     "Kruskal's MST: sort edges by weight, keep each edge that joins two different components.",
     "It handles merges only; it cannot split groups or detect cycles in directed graphs."],
    [("What do path compression and union by size together give you?",
      ["O(log n) worst case per operation", "Amortised O(alpha(n)) per operation, effectively constant", "O(1) worst case per operation", "O(n) per operation"], 1,
      "Each alone gives O(log n) amortised. Together the amortised bound is the inverse Ackermann function, which is at most 4 for any realistic n."),
     ("Processing edges of an undirected graph, find(a) == find(b) for edge (a, b). What does it mean?",
      ["a and b are the same node", "a and b are already connected, so this edge would form a cycle", "The graph is directed", "The union failed"], 1,
      "Same root means a path between them already exists; adding the edge creates a second path, which is a cycle."),
     ("Why is Union-Find the wrong tool for detecting a cycle in a directed graph?",
      ["It is too slow", "It ignores edge direction, so a -> b, a -> c, b -> c looks like a cycle even though it is a DAG",
       "It needs edge weights", "It only works on trees"], 1,
      "Union-Find tracks undirected connectivity. Use DFS colouring or Kahn's algorithm for directed cycles."),
     ("You start with n separate nodes and perform k unions, of which s were successful (joined different groups). How many components remain?",
      ["n - k", "n - s", "k - s", "n"], 1,
      "Only successful unions reduce the count. Unions within an existing group change nothing.")],
    assignment("Kruskal's algorithm by hand",
        "You'll build a minimum spanning tree with Kruskal's algorithm, using Union-Find to decide which edges to keep, and write the parent array after every step. Write everything in the answer box below.",
        ["The edges sorted by weight",
         "The decision table: edge, find(u), find(v), keep or reject, parent array after the step, root sizes",
         "The kept edges, their total weight and the edge count",
         "One or two sentences on what path compression changed"],
        ["Sorted: A-C 1, B-C 2, D-E 3, A-B 4, B-D 5, C-D 8, C-E 9",
         "Kept: A-C, B-C, D-E, B-D. Rejected: A-B, C-D, C-E, each because both ends already had root A",
         "After B-D the parent array is A:A, B:A, C:A, D:A, E:D and root A has size 5",
         "Total weight 11 with 4 edges, which is V - 1 for 5 nodes",
         "Path compression changed E's parent from D to A during the find for C-E; no other parent changed"],
        minutes=35,
        steps=[
            "Use the undirected graph with nodes A to E and edges (u, v, weight): (A, B, 4), (A, C, 1), (B, C, 2), (B, D, 5), (C, D, 8), (D, E, 3), (C, E, 9).",
            "**Sort the edges** by weight, smallest first.",
            "**Set up Union-Find.** Every node starts as its own root (`parent[x] = x`) with size 1. `find(x)` climbs from `x` to the root and, as it climbs, points each node it passes at its grandparent (path compression). `union` attaches the root of the smaller group under the root of the larger; on a tie, attach `v`'s root under `u`'s root.",
            "**Run Kruskal's algorithm.** For each edge in sorted order, compute `find(u)` and `find(v)`. Different roots: keep the edge and union them. Same root: reject it, because a path already exists and the edge would close a cycle. Process all seven edges, and write the parent array and root sizes after each one.",
            "**Sum up** the kept edges, their total weight and how many there are, and check the count against V - 1.",
            "**Spot path compression.** In one or two sentences, say which parent changed during a `find` (not a `union`), and in which step.",
        ],
        template="""Sorted edges:

edge     | find(u) | find(v) | decision | parent after (A B C D E) | root sizes
A-C 1    | A       | C       | keep     | A B A D E                | A:2 B:1 D:1 E:1
B-C 2    |         |         |          |                          |

MST edges:
Total weight:      Edge count:      V - 1 =

Path compression changed:
"""),
    p15)

# =================================================================================================================
# 16 Heap / top K
# =================================================================================================================
def brute_topk(nums, k):
    from collections import Counter
    c = Counter(nums)
    return sorted(c, key=lambda v: (-c[v], v))[:k]


p16 = problem(16, "top-k-frequent", "Top K frequent numbers", "Medium", fn=("topKFrequent", "top_k_frequent"), params=["nums", "k"],
    statement="""
Given an integer array `nums` and an integer `k`, return the `k` most frequent values.

Order the result by frequency, highest first; break ties by the smaller value first. `k` is at most the number of distinct values.

Aim for O(n log k): count with a hash map, then keep only the best `k` candidates in a min-heap of size `k` whose top is the weakest of them.
""",
    constraints=["1 <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4", "1 <= k <= number of distinct values"],
    hints=["Define 'worse': lower count, or the same count and a larger value. The heap's top should be the worst candidate.",
           "Push each (count, value); when the heap grows past k, pop the worst. At the end pop everything and reverse."],
    starter=stubs("topKFrequent", "top_k_frequent", ["nums", "k"]),
    solution={"python": r"""import heapq
from collections import Counter


def top_k_frequent(nums, k):
    counts = Counter(nums)
    heap = []                                  # (count, -value): the top is the worst candidate
    for value, cnt in counts.items():
        heapq.heappush(heap, (cnt, -value))
        if len(heap) > k:
            heapq.heappop(heap)                # drop the weakest, keep size k
    out = []
    while heap:
        cnt, neg = heapq.heappop(heap)
        out.append(-neg)
    return out[::-1]                           # best first
""", "javascript": JS_HEAP + r"""
function topKFrequent(nums, k) {
  const counts = new Map();
  for (const x of nums) counts.set(x, (counts.get(x) || 0) + 1);
  // the top is the worst candidate: lower count, or same count and larger value
  const worse = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] > b[1]);
  const heap = new MinHeap(worse);
  for (const [value, cnt] of counts) {
    heap.push([cnt, value]);
    if (heap.size > k) heap.pop(); // drop the weakest, keep size k
  }
  const out = [];
  while (heap.size) out.push(heap.pop()[1]);
  return out.reverse(); // best first
}
"""},
    tests=[[[1, 1, 1, 2, 2, 3], 2], [[7], 1], [[4, 4, 5, 5, 6, 6], 2], [[-1, -1, 2, 2, 2, 3], 3], [[5, 3, 1, 3, 5, 3], 1],
           [[1, 2, 3, 4, 5], 5], [[9, 9, 8, 8, 8, 7, 7, 7, 7, 6], 3], [[0, 0, -3, -3, 10, 10, 10], 2], [[2, 1, 2, 1, 2, 1, 3, 3, 3], 2]],
    brute=brute_topk, explain=["1 appears 3 times, 2 twice.", "A single value."])

lesson(16, "Heap / top K",
    "A heap (priority queue) keeps the minimum (or maximum) at the top with O(log n) push and pop and O(1) peek. For 'top K' questions keep a heap of size k whose top is the weakest of your current best, so each new item either replaces it or is discarded: O(n log k) time, O(k) space. Heaps also power running medians (two heaps), task schedulers and Dijkstra.",
    ["Top K largest: use a MIN-heap of size k; the top is the cut-off, evict it when something bigger arrives.",
     "Python's heapq is a min-heap; for a max-heap push negated keys or tuples like (-priority, item).",
     "heapify builds a heap from n items in O(n), cheaper than n pushes.",
     "Running median: max-heap for the lower half, min-heap for the upper half, rebalance so sizes differ by at most one.",
     "When k is close to n, sorting (O(n log n)) or quickselect (O(n) average) may be simpler or faster."],
    [("To keep the k largest numbers from a stream, which heap do you use?",
      ["A max-heap of all numbers", "A min-heap of size k", "A max-heap of size k", "Two heaps of size k/2"], 1,
      "The min-heap's top is the smallest of the k best. A new number only enters if it beats that cut-off, which is one O(log k) operation."),
     ("What is the time to find the top k of n items with a size-k heap?",
      ["O(n)", "O(k log n)", "O(n log k)", "O(n^2)"], 2,
      "n pushes, each into a heap of at most k + 1 items, costs O(log k) apiece."),
     ("How do you maintain a running median as numbers arrive?",
      ["One sorted array with binary insertion", "A max-heap for the lower half and a min-heap for the upper half, kept balanced",
       "A single min-heap", "A hash map of counts"], 1,
      "The two tops are the middle elements. Insertion and rebalancing are O(log n); reading the median is O(1). A sorted array insert is O(n)."),
     ("What does heapify cost on an unsorted array of n elements?",
      ["O(n log n)", "O(n)", "O(log n)", "O(n^2)"], 1,
      "Bottom-up sift-down does little work for the many nodes near the leaves; the sum is bounded by O(n).")],
    assignment("Simulate a size-k heap",
        "You'll keep the three largest numbers of a stream in a min-heap of size 3, writing the heap as an array after every number, then compare its cost with sorting. Write everything in the answer box below.",
        ["The step table: number, action (push, evict x, or drop), heap array after the step",
         "The final heap drawn as a tree, and the order the three values pop out",
         "The two cost estimates for n = 10^7 and k = 10, rounded to the nearest million",
         "One or two sentences on when quickselect or sorting beats the heap"],
        ["Actions: push 5, push 1, push 9, 3 evicts 1, 7 evicts 3, 8 evicts 5, drop 2, drop 6",
         "Heap arrays: [5], [1, 5], [1, 5, 9], [3, 5, 9], [5, 7, 9], [7, 8, 9], [7, 8, 9], [7, 8, 9]",
         "The final heap has 7 on top with children 8 and 9, and pops out as 7, 8, 9",
         "n log2 k is about 33 million steps; n log2 n is about 233 million",
         "Quickselect (O(n) average) or sorting is the better choice when k is close to n"],
        minutes=25,
        steps=[
            "Use the stream `5, 1, 9, 3, 7, 8, 2, 6` and `k = 3`. The heap is a min-heap stored as an array: the node at index `i` has children at `2i + 1` and `2i + 2`, and the smallest value is at index 0.",
            "**Process the stream.** For each number: if the heap holds fewer than 3 values, push it (add it at the end and swap it up while it is smaller than its parent). Otherwise, if the number is bigger than the top, replace the top with it and swap it down with its smaller child while it is bigger than that child (evict). Otherwise, drop it. Write the action and the heap array after each number.",
            "**Draw the final heap** as a tree, then write the order the three values come out if you pop the heap until it is empty.",
            "**Compare costs.** For `n = 10^7` and `k = 10`, compute `n * log2(k)` for the heap and `n * log2(n)` for sorting, rounded to the nearest million.",
            "**Say when to skip the heap.** In one or two sentences, name the alternative the lesson gives and when it is the better choice.",
        ],
        template="""Stream: 5, 1, 9, 3, 7, 8, 2, 6   k = 3
number | action   | heap array after
5      | push     | [5]
1      |          |

Final heap as a tree:

Pop order:

Heap: n log2 k =         Sort: n log2 n =

When to skip the heap:
"""),
    p16)

# =================================================================================================================
# 17 K-way merge
# =================================================================================================================
p17 = problem(17, "merge-k-sorted", "Merge K sorted lists", "Hard", fn=("mergeKSorted", "merge_k_sorted"), params=["lists"],
    statement="""
You are given `k` lists, each sorted in ascending order (a sorted linked list in the classic version; here each is a JSON array). Merge them into one ascending list and return it.

Let `N` be the total number of values. Concatenating and sorting is O(N log N); do better with a min-heap holding the current head of every list: O(N log k).
""",
    constraints=["0 <= k <= 10^4", "0 <= each list's length <= 500", "-10^4 <= value <= 10^4", "Each list is sorted ascending"],
    hints=["Push (value, list index, position) for the first element of every non-empty list.",
           "Pop the smallest, append its value, and push the next element from the same list if there is one."],
    starter=stubs("mergeKSorted", "merge_k_sorted", ["lists"]),
    solution={"python": r"""import heapq


def merge_k_sorted(lists):
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]   # (value, list, position)
    heapq.heapify(heap)
    out = []
    while heap:
        value, i, j = heapq.heappop(heap)
        out.append(value)
        if j + 1 < len(lists[i]):
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))       # that list's next head
    return out
""", "javascript": JS_HEAP + r"""
function mergeKSorted(lists) {
  // entries are [value, list, position]; ties broken by list index for determinism
  const heap = new MinHeap((a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]));
  lists.forEach((lst, i) => { if (lst.length) heap.push([lst[0], i, 0]); });
  const out = [];
  while (heap.size) {
    const [value, i, j] = heap.pop();
    out.push(value);
    if (j + 1 < lists[i].length) heap.push([lists[i][j + 1], i, j + 1]); // that list's next head
  }
  return out;
}
"""},
    tests=[[[[1, 4, 5], [1, 3, 4], [2, 6]]], [[]], [[[]]], [[[1, 2, 3]]], [[[], [-1, 5, 11], [], [6, 10]]],
           [[[5], [4], [3], [2], [1]]], [[[1, 1, 1], [1, 1], [1]]], [[[-10, -5, 0], [-7, -6, 100], [-10000, 10000]]],
           [[[2, 4, 6, 8, 10], [1, 3, 5, 7, 9], [0, 11]]], [[list(range(0, 60, 3)), list(range(1, 60, 4)), list(range(2, 60, 5))]]],
    brute=lambda lists: sorted(x for l in lists for x in l), explain=["All values in ascending order.", "No lists at all."])

lesson(17, "K-way merge",
    "K-way merge combines k sorted sequences into one by keeping a min-heap of the current head of each sequence: pop the smallest, then push the next element from the same sequence. It merges k sorted lists, finds the k-th smallest in a sorted matrix, and drives external sorting of files too large for memory. The cost is O(N log k) for N total elements with only O(k) extra space.",
    ["The heap holds at most one entry per list, so its size is k, not N.",
     "Store (value, list id, position) so you know where to fetch the next element; the id also breaks ties.",
     "Divide and conquer (merge pairs, then pairs of pairs) is also O(N log k) and needs no heap.",
     "Merging lists one by one into a growing result is O(N k), much worse for large k.",
     "External sort: sort chunks that fit in RAM, write them out, then k-way merge the chunk files with streaming reads."],
    [("Why does the heap store (value, list index, position) rather than just the value?",
      ["To use less memory", "So that after popping you know which list to take the next element from, and ties compare cleanly",
       "Because heaps cannot store integers", "To keep the output stable by value"], 1,
      "The value alone does not say where it came from. The index pair tells you which list to advance; in Python it also avoids comparing incomparable objects on ties."),
     ("What is the time complexity of merging k sorted lists with N total elements using a heap?",
      ["O(N k)", "O(N log N)", "O(N log k)", "O(k log N)"], 2,
      "Every element is pushed and popped once, and the heap never holds more than k items."),
     ("Sequentially merging list 1 with list 2, then the result with list 3, and so on costs:",
      ["O(N log k)", "O(N k) in the worst case, because early elements are re-copied in every merge", "O(N)", "O(k^2)"], 1,
      "Elements from the first lists are copied again in each later merge, up to k times. Pairwise divide and conquer fixes this."),
     ("You must sort a 200 GB log file on a machine with 16 GB of RAM. Where does k-way merge fit?",
      ["It does not apply", "Sort 16 GB chunks in memory, write them to disk, then merge all chunk files with a heap reading each sequentially",
       "Load the file into a heap", "Use binary search on the file"], 1,
      "This is external merge sort. The final pass holds only the current line of each chunk in the heap.")],
    assignment("Smallest range covering K lists",
        "You'll find the smallest range that holds at least one number from each of three sorted lists, using a min-heap of the current heads plus a running maximum, the same machinery as k-way merge. Write everything in the answer box below.",
        ["The step table: heap values, min, max, width, best range so far, list advanced",
         "The final answer",
         "The stop condition and why it is correct, in one or two sentences",
         "Why advancing the minimum is the only useful move, in one or two sentences",
         "The time and space complexity in terms of N and k"],
        ["There are 9 steps; the first range is [0, 5] (width 5) and the best stays [0, 5] until step 9",
         "Step 9 has heap values [20, 22, 24], range [20, 24], width 4: the answer is [20, 24]",
         "The search stops when popping 20 empties list 1: no later range can include a number from that list",
         "Moving any other head can only raise the max or leave it, so only advancing the min can shrink the range",
         "O(N log k) time and O(k) space, with N = 13 numbers and k = 3 lists here"],
        minutes=35,
        steps=[
            "Use list 0 = `[4, 10, 15, 24, 26]`, list 1 = `[0, 9, 12, 20]`, list 2 = `[5, 18, 22, 30]`. A range `[a, b]` covers the lists if each list has at least one number from `a` to `b` inclusive. The width is `b - a`.",
            "**Set up.** Push the first value of each list into a min-heap as `(value, list index, position)`, as in this lesson's code problem. Set `max` to the largest of the three first values.",
            "**Run the loop.** Each step: the range is `[heap top, max]`; if its width is strictly smaller than the best so far, it becomes the best. Then pop the top. If its list has no next value, stop. Otherwise push the next value from that list and set `max = max(max, new value)`. Write one row per step.",
            "**Give the answer** and say in one or two sentences why stopping when one list runs out is correct.",
            "**Explain the move.** In one or two sentences, say why popping the minimum is the only move that can make the range smaller.",
            "**State the complexity** in terms of `N` (the total number of values) and `k` (the number of lists).",
        ],
        template="""step | heap values  | min | max | width | best so far | advance list
1    | [0, 4, 5]    | 0   | 5   | 5     | [0, 5]      | 1
2    |              |     |     |       |             |

Answer:
Why stop when a list runs out:

Why only the minimum moves:

Time:        Space:
"""),
    p17)

# =================================================================================================================
# 18 Backtracking
# =================================================================================================================
QUEENS = {1: 1, 2: 0, 3: 0, 4: 2, 5: 10, 6: 4, 7: 40, 8: 92, 9: 352}
p18 = problem(18, "n-queens-count", "Count N-Queens placements", "Hard", fn=("nQueens", "n_queens"), params=["n"],
    statement="""
Place `n` queens on an `n x n` chessboard so that no two attack each other: no two share a row, a column or a diagonal. Return the number of distinct valid placements.

Backtracking: place one queen per row, try each column, skip columns and diagonals already under attack, recurse to the next row, then undo the choice and try the next column.
""",
    constraints=["1 <= n <= 9"],
    hints=["Track used columns, used 'row - col' diagonals and used 'row + col' anti-diagonals in three sets (or bitmasks).",
           "When row == n you have placed all queens: count one solution. Remove the queen from all three sets after the recursive call returns."],
    starter=stubs("nQueens", "n_queens", ["n"]),
    solution={"python": r"""def n_queens(n):
    cols, diag, anti = set(), set(), set()

    def place(row):
        if row == n:
            return 1                                   # every row has a queen
        count = 0
        for c in range(n):
            if c in cols or row - c in diag or row + c in anti:
                continue                               # prune: square is attacked
            cols.add(c); diag.add(row - c); anti.add(row + c)       # choose
            count += place(row + 1)                                 # explore
            cols.remove(c); diag.remove(row - c); anti.remove(row + c)  # un-choose
        return count

    return place(0)
""", "javascript": r"""function nQueens(n) {
  const cols = new Set(), diag = new Set(), anti = new Set();
  const place = (row) => {
    if (row === n) return 1;                        // every row has a queen
    let count = 0;
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || diag.has(row - c) || anti.has(row + c)) continue; // prune
      cols.add(c); diag.add(row - c); anti.add(row + c);          // choose
      count += place(row + 1);                                    // explore
      cols.delete(c); diag.delete(row - c); anti.delete(row + c); // un-choose
    }
    return count;
  };
  return place(0);
}
"""},
    tests=[[4], [1], [2], [3], [5], [6], [7], [8], [9]],
    brute=lambda n: QUEENS[n], explain=["Two mirror-image placements.", "One queen on one square."])

lesson(18, "Backtracking",
    "Backtracking builds candidates one choice at a time and abandons a partial candidate as soon as it cannot lead to a valid answer: choose, explore, un-choose. It enumerates subsets, permutations, combinations, N-Queens, Sudoku and word search. The search is exponential in the worst case (2^n subsets, n! permutations), so pruning early is what makes it practical.",
    ["Template: if complete, record; for each option: if valid, choose, recurse, undo.",
     "Undo exactly what you did, or state leaks between branches (the most common backtracking bug).",
     "Copy the current path when recording it; appending the live list records a reference that later changes.",
     "Prune with constraints (attacked squares, remaining sum < 0, sorted input to skip duplicates) as early as possible.",
     "Count of results bounds the time: subsets O(n * 2^n), permutations O(n * n!)."],
    [("In Python, result.append(path) inside a backtracking function produces a list of empty lists at the end. Why?",
      ["append is slow", "path is the same list object every time; after all the undos it is empty", "Recursion depth was exceeded", "Lists cannot be nested"], 1,
      "You stored references to one mutable list. Store a copy: result.append(path[:]) or list(path)."),
     ("How many subsets does a set of n distinct elements have, and what is the cost of generating them all?",
      ["n^2 subsets, O(n^2)", "2^n subsets, O(n * 2^n) including copying each one", "n! subsets, O(n!)", "n subsets, O(n)"], 1,
      "Each element is in or out, giving 2^n subsets, and copying each one into the result costs up to n."),
     ("For combination sum with input [2, 2, 3] you get duplicate combinations. What is the standard fix?",
      ["Use a set of tuples at the end only", "Sort the input and, at the same recursion level, skip a candidate equal to the previous one",
       "Shuffle the input", "Limit the recursion depth"], 1,
      "Sorting puts duplicates side by side; skipping equal siblings stops identical branches at the source instead of filtering afterwards."),
     ("In N-Queens, why is 'row - col' a good key for a diagonal?",
      ["It is always positive", "Every square on the same top-left to bottom-right diagonal has the same row - col", "It identifies the column", "It counts the queens"], 1,
      "Moving one step down-right adds 1 to both row and col, so their difference stays constant. row + col plays the same role for anti-diagonals.")],
    assignment("Draw the decision tree",
        "You'll draw two backtracking trees as indented text: every permutation of [1, 2, 3], and 4-Queens with pruning. Counting nodes with and without pruning shows why pruning matters. Write everything in the answer box below.",
        ["The permutation tree as an indented outline, with its node count",
         "The choose, recurse and undo lines for permutations, and what breaks if you skip the undo or the copy",
         "The pruned 4-Queens tree as an indented outline, with the solutions marked",
         "Node counts for 4-Queens with and without pruning"],
        ["The permutation tree has 1 + 3 + 6 + 6 = 16 nodes and 6 leaves: 123, 132, 213, 231, 312, 321",
         "Skipping the undo leaves numbers marked as used, so later branches miss options; appending the path without a copy stores one list that ends up empty",
         "The pruned 4-Queens tree has 17 nodes counting the root: [0], [0, 2], [0, 3], [0, 3, 1], [1], [1, 3], [1, 3, 0], [1, 3, 0, 2], [2], [2, 0], [2, 0, 3], [2, 0, 3, 1], [3], [3, 0], [3, 0, 2], [3, 1]",
         "The solutions are [1, 3, 0, 2] and [2, 0, 3, 1]",
         "Without pruning there are 1 + 4 + 16 + 64 + 256 = 341 nodes; with pruning, 17"],
        minutes=40,
        steps=[
            "Count a **node** as one call of the recursive function, including the first call with an empty path. Write each tree as an indented outline: one line per node showing the path so far, children indented two spaces under their parent, options tried in increasing order.",
            "**Draw the permutation tree** for `[1, 2, 3]`: at each node, try every number not yet used. Count its nodes and leaves.",
            "**Write the three lines** that choose, recurse and undo, using a `path` list and a `used` set. In one sentence each, say what goes wrong if you skip the undo, and if you record `path` itself instead of a copy.",
            "**Draw the pruned 4-Queens tree.** Place one queen per row, from row 0 down. A path like `[1, 3]` means row 0 has its queen in column 1 and row 1 in column 3. Try columns 0 to 3, and skip a column if a queen above shares its column, its `row - col` or its `row + col`. Only draw nodes you actually visit, and mark the complete placements.",
            "**Count the work.** Give the number of nodes with pruning (from your tree) and without pruning (if every row tried all 4 columns and you only checked at the end).",
        ],
        template="""Permutations of [1, 2, 3]
[]
  [1]
    [1, 2]
      [1, 2, 3]
    [1, 3]

Nodes:      Leaves:

Choose / recurse / undo:

Skip the undo:
Skip the copy:

4-Queens (pruned)
[]
  [0]
    [0, 2]

Solutions:
Nodes with pruning:      without pruning:
"""),
    p18)

# =================================================================================================================
# 19 Dynamic programming
# =================================================================================================================
def brute_edit(a, b):
    from functools import lru_cache

    @lru_cache(maxsize=None)
    def go(i, j):
        if i == len(a): return len(b) - j
        if j == len(b): return len(a) - i
        if a[i] == b[j]: return go(i + 1, j + 1)
        return 1 + min(go(i + 1, j), go(i, j + 1), go(i + 1, j + 1))
    return go(0, 0)


p19 = problem(19, "edit-distance", "Edit distance", "Hard", fn=("editDistance", "edit_distance"), params=["a", "b"],
    statement="""
Return the minimum number of single-character edits that turn string `a` into string `b`. An edit is one of:

- insert a character
- delete a character
- replace a character with another

This is the Levenshtein distance. Define `dp[i][j]` as the distance between the first `i` characters of `a` and the first `j` characters of `b`, fill the table bottom-up, and you get O(len(a) * len(b)) time. Keeping only two rows brings space down to O(len(b)).
""",
    constraints=["0 <= a.length, b.length <= 500", "a and b consist of lowercase English letters"],
    hints=["Base cases: dp[i][0] = i (delete everything) and dp[0][j] = j (insert everything).",
           "If a[i-1] == b[j-1], dp[i][j] = dp[i-1][j-1]. Otherwise 1 + min(dp[i-1][j] (delete), dp[i][j-1] (insert), dp[i-1][j-1] (replace))."],
    starter=stubs("editDistance", "edit_distance", ["a", "b"]),
    solution={"python": r"""def edit_distance(a, b):
    prev = list(range(len(b) + 1))            # dp row for i = 0: insert j characters
    for i in range(1, len(a) + 1):
        cur = [i] + [0] * len(b)              # dp[i][0] = i deletions
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1]          # match: no cost
            else:
                cur[j] = 1 + min(prev[j],     # delete a[i-1]
                                 cur[j - 1],  # insert b[j-1]
                                 prev[j - 1]) # replace
        prev = cur
    return prev[len(b)]
""", "javascript": r"""function editDistance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j); // dp row for i = 0
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];                                            // dp[i][0] = i deletions
    for (let j = 1; j <= b.length; j++) {
      cur[j] = a[i - 1] === b[j - 1]
        ? prev[j - 1]                                           // match: no cost
        : 1 + Math.min(prev[j], cur[j - 1], prev[j - 1]);       // delete, insert, replace
    }
    prev = cur;
  }
  return prev[b.length];
}
"""},
    tests=[["horse", "ros"], ["intention", "execution"], ["", ""], ["", "abc"], ["abc", ""], ["same", "same"],
           ["kitten", "sitting"], ["a", "b"], ["abcdef", "azced"], ["sunday", "saturday"], ["aaaaaaaaaa", "a"]],
    brute=brute_edit, explain=["horse -> rorse (replace) -> rose (delete) -> ros (delete).", "Five edits, e.g. delete t, replace i with e, and so on."])

lesson(19, "Dynamic programming",
    "Dynamic programming solves problems whose answer is built from answers to overlapping subproblems with optimal substructure. Define the state (what dp[i] or dp[i][j] means), the transition (how it follows from smaller states), base cases and the evaluation order; then memoise top-down or fill a table bottom-up. Cost is (number of states) x (work per state), and you can often keep only the last row or two to cut space.",
    ["Start from a brute-force recursion; if the same arguments repeat, cache them. That is memoisation.",
     "Write the state in words first: 'dp[i][j] = edit distance between a[:i] and b[:j]'.",
     "Common families: 1D (climbing stairs, house robber), knapsack (take or skip), two strings (LCS, edit distance), intervals, grids.",
     "Bottom-up order must compute every dependency before it is read; rolling arrays keep only the rows you need.",
     "Greedy is a special case where one local choice is provably safe; DP tries every choice and keeps the best."],
    [("Which two properties make a problem a good fit for dynamic programming?",
      ["Sorted input and distinct values", "Overlapping subproblems and optimal substructure", "A greedy choice property and a heap", "Small input and recursion"], 1,
      "Overlapping subproblems means caching saves work; optimal substructure means the best answer is built from best sub-answers."),
     ("Edit distance between strings of length m and n uses an (m + 1) x (n + 1) table. What are its time and the best space?",
      ["O(mn) time, O(mn) space only", "O(mn) time, O(min(m, n)) space with two rolling rows", "O(m + n) time, O(1) space", "O(2^(m+n)) time"], 1,
      "Each cell depends only on the previous row and the current row, so two rows of the shorter string suffice."),
     ("Coin change (fewest coins to make an amount) with coins [1, 3, 4] and amount 6: greedy takes 4 + 1 + 1. What does DP find?",
      ["The same, 3 coins", "2 coins (3 + 3)", "1 coin", "6 coins"], 1,
      "Greedy is not optimal for arbitrary coin systems. dp[6] = 1 + min(dp[5], dp[3], dp[2]) = 1 + dp[3] = 2."),
     ("In 0/1 knapsack with a 1D array dp[w], why iterate w from capacity down to the item's weight?",
      ["It is faster", "Going downward ensures each item is used at most once, because dp[w - weight] still holds the previous item's row",
       "To handle negative weights", "Because the answer is at dp[0]"], 1,
      "Iterating upward would reuse the updated dp[w - weight] from the same item, which is the unbounded knapsack.")],
    assignment("From recursion to table",
        "You'll turn the longest common subsequence (LCS) from a recursion into a table: write the recurrence, spot a repeated call, fill the table and walk back through it to recover one answer. Write everything in the answer box below.",
        ["The state definition, the transition and the base cases, one sentence each",
         "The recursion tree for lcs(5, 4), two levels deep, with the repeated call named",
         "The filled 8 x 7 table",
         "The recovered LCS string and its length",
         "One or two sentences on keeping only two rows"],
        ["dp[i][j] is the LCS length of a[:i] and b[:j]; if a[i-1] == b[j-1] it is dp[i-1][j-1] + 1, otherwise max(dp[i-1][j], dp[i][j-1]); row 0 and column 0 are all zeros",
         "lcs(5, 4) calls lcs(4, 4) and lcs(5, 3), and both of those call lcs(4, 3): that is the repeat",
         "The table's last row is [0, 1, 2, 2, 3, 4, 4] and its bottom-right cell is 4",
         "The walk back gives BCBA, length 4",
         "Each row reads only the row above it, so two rows of length 7 are enough for the length; recovering the string needs the full table"],
        minutes=45,
        steps=[
            "Use `a = \"ABCBDAB\"` (7 letters) and `b = \"BDCABA\"` (6 letters). A subsequence keeps letters in order but may skip some. `lcs(i, j)` is the LCS length of the first `i` letters of `a` and the first `j` letters of `b`.",
            "**Write the recurrence.** One sentence each: what `dp[i][j]` means, the transition when `a[i-1] == b[j-1]` and when they differ, and the base cases.",
            "**Spot a repeat.** Draw the recursion tree of `lcs(5, 4)` (that is, \"ABCBD\" and \"BDCA\") two levels down, as an indented outline. Name the call that appears twice.",
            "**Fill the table.** Rows are `i` = 0 to 7 (the letters of `a`), columns are `j` = 0 to 6 (the letters of `b`). Fill row by row, left to right.",
            "**Walk back.** Start at `dp[7][6]`. If the two letters match, write that letter and move diagonally up-left. Otherwise move up if `dp[i-1][j] >= dp[i][j-1]`, else move left. Stop at row 0 or column 0, then reverse the letters you wrote.",
            "**Cut the space.** In one or two sentences, say why two rows are enough to get the length, and what you lose by keeping only two.",
        ],
        template="""dp[i][j] means:
Transition (match):
Transition (no match):
Base cases:

Recursion tree
lcs(5, 4)
  lcs(4, 4)
    ...
Repeated call:

Table (a down, b across)
      -  B  D  C  A  B  A
-     0  0  0  0  0  0  0
A     0
B     0
C     0
B     0
D     0
A     0
B     0

LCS:      length:

Two rows:
"""),
    p19)

# =================================================================================================================
# 20 Greedy
# =================================================================================================================
def brute_cookies(greed, sizes):
    # maximum bipartite matching by augmenting paths (cookie j fits child i if sizes[j] >= greed[i])
    match = {}

    def try_child(i, seen):
        for j in range(len(sizes)):
            if sizes[j] >= greed[i] and j not in seen:
                seen.add(j)
                if j not in match or try_child(match[j], seen):
                    match[j] = i
                    return True
        return False
    return sum(1 for i in range(len(greed)) if try_child(i, set()))


p20 = problem(20, "assign-cookies", "Assign cookies", "Easy", fn=("assignCookies", "assign_cookies"), params=["greed", "sizes"],
    statement="""
Each child `i` is content only with a cookie of size at least `greed[i]`. Each cookie `j` has size `sizes[j]`. Every child gets at most one cookie and every cookie goes to at most one child.

Return the maximum number of content children.

Greedy: sort both arrays and give each child, from the least greedy up, the smallest cookie that satisfies them. Think about why using a bigger cookie than necessary can never help.
""",
    constraints=["0 <= greed.length, sizes.length <= 3 * 10^4", "1 <= greed[i], sizes[j] <= 2^31 - 1"],
    hints=["Sort both. Walk the cookies from smallest to largest with a pointer on the least greedy unsatisfied child.",
           "If the current cookie satisfies the child, both advance; otherwise the cookie is too small for everyone left, so skip it."],
    starter=stubs("assignCookies", "assign_cookies", ["greed", "sizes"]),
    solution={"python": r"""def assign_cookies(greed, sizes):
    greed, sizes = sorted(greed), sorted(sizes)
    child = 0
    for cookie in sizes:
        if child < len(greed) and cookie >= greed[child]:
            child += 1                 # smallest cookie that works goes to the least greedy child
    return child
""", "javascript": r"""function assignCookies(greed, sizes) {
  const g = greed.slice().sort((a, b) => a - b);
  const s = sizes.slice().sort((a, b) => a - b); // numeric sort: the default sort compares strings
  let child = 0;
  for (const cookie of s) {
    if (child < g.length && cookie >= g[child]) child++; // smallest working cookie to least greedy child
  }
  return child;
}
"""},
    tests=[[[1, 2, 3], [1, 1]], [[1, 2], [1, 2, 3]], [[], [1, 2]], [[1, 2], []], [[10, 9, 8, 7], [5, 6, 7, 8]],
           [[2, 2, 2], [1, 1, 1]], [[1, 1, 1], [3]], [[7, 8, 9, 10], [5, 6, 7, 8]], [[3, 1, 2], [10, 9, 1]],
           [[2147483647, 1], [2147483647, 2147483646]], [[5, 10, 2, 9, 15, 9], [6, 1, 20, 3, 8]]],
    brute=brute_cookies, explain=["Two cookies of size 1 can only satisfy the child with greed 1.", "Both children can be satisfied."])

lesson(20, "Greedy",
    "A greedy algorithm makes the locally best choice at each step and never revisits it. It is correct only when you can prove the choice is safe, usually with an exchange argument: any optimal solution can be changed to include the greedy choice without getting worse. Classic wins are interval scheduling by earliest end, jump game, gas station and Huffman coding; costs are usually a sort, O(n log n), plus a linear pass.",
    ["Greedy must be proven: exchange argument (swap into the greedy choice) or 'stays ahead' (greedy is never behind).",
     "Interval scheduling: sort by END time and take every interval that starts after the last one taken.",
     "Counter-examples kill greedy fast: coin change with [1, 3, 4] for 6 breaks 'largest coin first'.",
     "Sorting is the usual first step; choose the sort key carefully (end time, ratio, deadline).",
     "If no safe local choice exists, fall back to dynamic programming."],
    [("To pick the maximum number of non-overlapping meetings, what should you sort by?",
      ["Start time", "Duration", "End time", "Number of conflicts"], 2,
      "Taking the meeting that ends first leaves the most room for the rest; an exchange argument proves it. Earliest start and shortest duration both have counter-examples."),
     ("What is an exchange argument?",
      ["Trying every exchange of two elements", "Showing any optimal solution can be transformed to include the greedy choice without becoming worse",
       "Comparing greedy with dynamic programming on random inputs", "Swapping the loop order"], 1,
      "If an optimal solution can always be rewritten to agree with the greedy choice, then the greedy choice is part of some optimal solution."),
     ("Why does the default JavaScript sort break the cookie solution on [10, 9, 1]?",
      ["It sorts descending", "Without a comparator it compares numbers as strings, giving [1, 10, 9]", "It is not stable", "It mutates the input"], 1,
      "Array.prototype.sort converts values to strings by default. Always pass (a, b) => a - b for numbers."),
     ("In the jump game (can you reach the last index?), what does the greedy track?",
      ["The number of jumps taken", "The farthest index reachable so far; fail if the current index exceeds it", "The smallest jump length", "A DP table of reachable indices"], 1,
      "Scan left to right keeping farthest = max(farthest, i + nums[i]). If you ever stand beyond farthest, you are stuck. O(n) time, O(1) space.")],
    assignment("Prove or break a greedy",
        "You'll test three greedy strategies: break each wrong one with a small counter-example and prove each right one with an exchange argument. Then you'll show why whole-item knapsack needs DP. Write everything in the answer box below.",
        ["A verdict (optimal or not) for each of the three strategies",
         "The interval counter-example: the greedy pick and the optimal pick",
         "The exchange argument for earliest end, in three to five sentences",
         "The fractional knapsack value, with the items and fractions taken",
         "The 0/1 knapsack: the ratio-greedy value, the optimal value and the items in each"],
        ["Earliest start: not optimal. Earliest end: optimal. Fractional knapsack by value per weight: optimal",
         "On [0, 10], [1, 3], [4, 6], earliest start takes only [0, 10] (1 meeting); earliest end takes [1, 3] and [4, 6] (2 meetings)",
         "The proof swaps the first meeting of any optimal schedule for the meeting that ends first; it ends no later, so nothing after it clashes and the count is unchanged",
         "Fractional: all of item 1 (60), all of item 2 (100) and 2/3 of item 3 (80): 240",
         "0/1: the ratio greedy takes items 1 and 2 for 160, but items 2 and 3 give 220, so a local rule is not safe and DP is needed"],
        minutes=40,
        steps=[
            "Three strategies to judge: (1) **meeting scheduling by earliest start**: sort meetings by start and take each one that does not overlap the ones taken; (2) the same **by earliest end**; (3) **fractional knapsack by value per weight**: take items in order of value / weight, and take part of the last item if it does not fit. Meetings `[s, e]` that only touch do not overlap.",
            "**Give a verdict** for each: optimal, or not.",
            "**Break earliest start.** Run strategies 1 and 2 on the meetings `[0, 10]`, `[1, 3]`, `[4, 6]`. Write which meetings each one takes and how many.",
            "**Prove earliest end** with an exchange argument in three to five sentences: take any optimal schedule, look at its first meeting, swap in the meeting that ends first, and explain why the result is still valid and just as large.",
            "**Run fractional knapsack** on items (value, weight): item 1 (60, 10), item 2 (100, 20), item 3 (120, 30), capacity 50. Write the value per weight of each, what you take of each, and the total.",
            "**Show why 0/1 knapsack needs DP.** Now items must be taken whole. Run the same value-per-weight rule, then find the best set by checking every combination that fits. Write both totals and the items in each, and say in one sentence what this tells you about greedy.",
        ],
        template="""Verdicts
1. Earliest start:
2. Earliest end:
3. Fractional knapsack by value per weight:

Meetings [0, 10], [1, 3], [4, 6]
Earliest start takes:          count:
Earliest end takes:            count:

Exchange argument for earliest end:

Fractional knapsack (capacity 50)
item | value | weight | value/weight | taken
1    | 60    | 10     | 6            |
2    | 100   | 20     |              |
3    | 120   | 30     |              |
Total:

0/1 knapsack
Ratio greedy takes:          total:
Best set:                    total:
What it shows:
"""),
    p20)


# ----------------------------------------------------------------------------------------------------------------
TITLES = ["Two pointers", "Sliding window", "Fast and slow pointers", "Prefix sums", "Hashing", "Binary search",
          "Merge intervals", "Cyclic sort", "Linked list reversal", "Monotonic stack", "Tree BFS", "Tree DFS",
          "Graph traversal", "Topological sort", "Union-Find", "Heap / top K", "K-way merge", "Backtracking",
          "Dynamic programming", "Greedy"]
assert [l["title"] for l in LESSONS] == TITLES
assert len(PROBLEMS) == 20
(ROOT / "content/lessons").mkdir(parents=True, exist_ok=True)
(ROOT / "content/problems").mkdir(parents=True, exist_ok=True)
(ROOT / "content/lessons/dsa.json").write_text(json.dumps(LESSONS, indent=2, ensure_ascii=False) + "\n")
(ROOT / "content/problems/dsa.json").write_text(json.dumps(PROBLEMS, indent=2, ensure_ascii=False) + "\n")
diff = {d: sum(p["difficulty"] == d for p in PROBLEMS) for d in ("Easy", "Medium", "Hard")}
print(f"wrote {len(LESSONS)} lessons and {len(PROBLEMS)} problems {diff}")
