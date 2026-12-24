# Lesson video prod-06 · State management on the front end. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson six. / State management on the front end.", "Lesson 6: State management on the front end.")
l(0, "In this lesson: / one source of truth, / a pure reducer, / derived, not stored, / and where state lives.", hold=1)

# beat 1 = the film's scene 6, lines verbatim
l(1, "Front end state. / The classic bug: / the same data in two places, disagreeing.", "Front-end state. The classic bug: the same data in two places, disagreeing.")
l(1, "Keep one source of truth. / Derive the rest: / a cart total is computed, not stored.", hold=0.5)
l(1, "Keep cached server data / apart from U I state, like which tab is open.", "Keep cached server data apart from UI state, like which tab is open.")
l(1, "Data flows one way: / an action updates the store, / and the view re renders.", "Data flows one way: an action updates the store, and the view re-renders.", hold=1)

l(2, "A pure reducer. / It takes the state and an action, / and returns the next state.", hold=0.5)
l(2, "Start empty. / Add write tests, then ship: / ids one and two.", "Start empty. add \"write tests\", then \"ship\": ids 1 and 2.", hold=0.5)
l(2, "Toggle one: it's done. / Set the filter to active, / and visible is just two.", "toggle 1: it's done. setFilter \"active\", and visible = [2].", hold=1)
l(2, "Trim the text. / Ignore an empty add, / a bad filter, or an unknown action.", "Trim the text. Ignore an empty add, an unknown filter value, or an unknown action type.", hold=0.5)
l(2, "And return a new object. / Mutate the old one, and its reference doesn't change, / so the view misses the update, and undo breaks.", "Return a new object. Mutate the old one and its reference doesn't change: the view misses the update, undo breaks.", hold=1)

l(3, "Derived, not stored. / A cart keeps its items, / and a total, updated by hand in three places.", hold=0.5)
l(3, "Miss one place, / and the total says thirty five dollars, / while the items add up to forty seven.", "Miss one place, and the total says $35, while the items add up to $47.", hold=1)
l(3, "Store only the items. / Compute the total when you render, / and memoize it if it's expensive.", hold=1)
l(3, "Same with props. / Copy a prop into state, / and one fact now has two owners.", hold=0.5)

l(4, "Where state lives. / Server data, like your list of projects, / belongs in a query cache, like TanStack Query, or S W R.", "Where state lives. Server data, like your list of projects, belongs in a query cache: TanStack Query or SWR.")
l(4, "It handles staleness, refetching, duplicate requests, / and invalidation after you save.", hold=0.5)
l(4, "U I state, like an open modal, stays local, / lifted only to the nearest parent that needs it.", "UI state, like an open modal, stays local, lifted only to the nearest parent that needs it.", hold=0.5)
l(4, "Shareable state, like filters or the page, / goes in the U R L, / so reload, back, and links all work.", "Shareable state, like filters or the page, goes in the URL, so reload, back and links all work.", hold=1)

l(5, "Recap. / One owner per fact. / Derive the rest.")
l(5, "Actions go through a pure reducer / that returns new objects.")
l(5, "Server data in a query cache, / U I state local, / shareable state in the U R L.", "Server data in a query cache, UI state local, shareable state in the URL.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
