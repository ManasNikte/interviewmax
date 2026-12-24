# Lesson video sql-15 · HAVING. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson fifteen. / Having.", "Lesson 15: HAVING.")
l(0, 'In this lesson: / filtering groups, / where with having, / which clause, / duplicates, / and whole groups.', 'In this lesson: filtering groups, WHERE with HAVING, which clause, duplicates, and whole-group conditions.', hold=0.5)

# beat 1: the film's scene 15, lines verbatim
l(1, "Having. / Filter the groups, after they're formed.", "HAVING. Filter the groups, after they're formed.")
l(1, "Group by department, / having average salary greater than seventy five.", "GROUP BY dept_id HAVING AVG(salary) > 75;")
l(1, "Ops averages seventy, / so that whole group drops out.", "Ops averages 70, so that whole group drops out.", hold=1.5)
l(1, "Where filters rows, before grouping. / Having filters groups, after.", "WHERE filters rows, before grouping. HAVING filters groups, after.")

l(2, "Where and having, together. / Which departments have at least two high earners?", "WHERE and HAVING together. Which departments have at least two high earners?")
l(2, "Say a high earner makes ninety or more. / That test is about one row, / so it goes in where.", "Say a high earner makes 90 or more. That test is about one row, so it goes in WHERE.", hold=1)
l(2, "Dee, Finn, and Gus are filtered out, / before any grouping.", "Dee, Finn and Gus are filtered out, before any grouping.", hold=1)
l(2, "The rest form groups: / Engineering has three, / Sales has one.", "The rest form groups: Eng has 3, Sales has 1.", hold=0.5)
l(2, "At least two is about a group, / so it goes in having. / Only Engineering stays.", "\"At least two\" is about a group, so HAVING COUNT(*) >= 2. Only Eng stays.", hold=1)

l(3, "Which clause gets which condition?", "Which clause gets which condition?")
l(3, "Where count star is greater than two / is an error. / Where looks at one row at a time, / before any group exists.", "WHERE COUNT(*) > 2 is an error: WHERE sees one row at a time, before any group exists.", hold=1)
l(3, "Having department I D equals two works, / but groups every department first, / then throws most away.", "HAVING dept_id = 2 works, but groups every department first, then throws most away.", hold=1)
l(3, "Where department I D equals two / drops those rows before the work starts. / Same answer, less work.", "WHERE dept_id = 2 drops those rows before the work starts. Same answer, less work.", hold=1)

l(4, "Finding duplicates.", "Finding duplicates.")
l(4, "A users table has five rows, / but some emails repeat.", "A users table has five rows, but some emails repeat.", hold=0.5)
l(4, "Group by email. / Each address becomes one group, / with its count.", "GROUP BY email: each address becomes one group, with its count.", hold=1.5)
l(4, "Having count star greater than one / keeps only the repeated addresses: / ann, and bo.", "HAVING COUNT(*) > 1 keeps only the repeated addresses: ann and bo.", hold=1)

l(5, "Conditions on a whole group.", "Conditions on a whole group.")
l(5, "Which departments hired everyone after twenty twenty? / Everyone means the earliest hire, / so test the minimum.", "Which departments hired everyone after 2020? \"Everyone\" means the earliest hire, so test MIN(hired_at).", hold=1)
l(5, "Engineering's first hire was in twenty nineteen, / and Sales in twenty twenty. / Only Ops, first hire twenty twenty two, passes.", "Eng's first hire was in 2019, Sales in 2020. Only Ops, first hire 2022, passes.", hold=1.5)
l(5, "And having with no group by / treats the whole table as one group: / one row, or none.", "HAVING with no GROUP BY treats the whole table as one group: one row, or none.", hold=1)

l(6, 'Recap. / Where filters rows, before grouping. / Having filters groups, after. / No aggregates in where.', 'Recap. WHERE filters rows before grouping; HAVING filters groups after. No aggregates in WHERE.')
l(6, 'Plain row tests go in where. / Having count above one finds duplicates, / and min or max test a whole group.', 'Plain row tests go in WHERE. HAVING COUNT(*) > 1 finds duplicates; MIN or MAX test a whole group.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
