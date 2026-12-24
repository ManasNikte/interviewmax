# Lesson video ai-11 · Tool use and function calling. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eleven. / Tool use and function calling.", "Lesson 11: Tool use and function calling.")
l(0, "In this lesson: / how a tool call works, / checking every call, / sending errors back, / and designing safe tools.",
  "In this lesson: how a tool call works, checking every call, sending errors back, and designing safe tools.", hold=1)

# beat 1 = the film's scene 11, lines copied verbatim
l(1, "Tool use, / or function calling. / You describe each tool: / a name, a description, and a Jason schema for its inputs.", "Tool use, or function calling. You describe each tool: a name, a description, and a JSON schema for its inputs.", hold=0.5)
l(1, "The model doesn't run anything. / It replies with a call: / get weather, city, Paris.", "The model doesn't run anything. It replies with a call: get_weather, city: Paris.", hold=1)
l(1, "Your code checks the arguments, / runs the function, / and sends back the result: / eighteen degrees.", "Your code checks the arguments, runs the function, and sends back the result: 18 °C.", hold=1)
l(1, "Then the model writes the final answer from it.", hold=1)

l(2, "Check every call before running it: / five checks, in order, / stopping at the first failure.",
  "Check every call before running it: five checks, in order, stopping at the first failure.", hold=0.5)
l(2, "One: does the tool exist? / Two: do the arguments parse into a Jason object, / not an array, or null? / Three: any argument the schema doesn't list?",
  "1: tool exists? 2: arguments parse to a JSON object, not an array or null? 3: an argument the schema doesn't list?", hold=0.5)
l(2, "Four: is a required argument missing? / Five: is every type right, / and every value in its allowed list?",
  "4: is a required argument missing? 5: is every type right, and every value in its allowed list (enum)?", hold=0.5)
l(2, "Here, limit arrives as the string, five, in quotes. / The schema says integer, / so check five fails.",
  "Here, limit arrives as the string \"5\". The schema says integer, so check 5 fails.", hold=0.7)
l(2, "Careful with types: / an integer has no fractional part, / and true is never a number.", hold=0.5)

l(3, "Errors go back to the model, / not into a crash.", "Errors go back to the model, not into a crash.")
l(3, "Send the error as the tool result: / invalid type for limit, expected integer.",
  "Send the error as the tool result: \"invalid type for limit: expected integer\".", hold=0.5)
l(3, "The model reads it, / and calls again, / with limit five, as a number.", "The model reads it, and calls again, with limit: 5, as a number.", hold=0.7)
l(3, "All five checks pass. / Only now, fill in defaults: / sort becomes relevance.",

  "All five checks pass. Only then, fill in defaults for absent arguments: sort becomes \"relevance\".", hold=0.7)
l(3, "A misspelled tool works the same way: / unknown tool, / and the model picks a real one.",
  "A misspelled tool works the same way: \"unknown tool: get_wether\", and the model picks a real one.", hold=0.7)

l(4, "Safe tool design. / The description is the model's only documentation.", hold=0.5)
l(4, "Picking the wrong one of two similar tools? / Fix the names and descriptions: / say when to use each, and when not to.",
  "Picking the wrong one of two similar tools? Fix the names and descriptions: say when to use each, and when not to.", hold=0.7)
l(4, "Keep tools narrow. / A shell tool that runs any command / is far too much power.", hold=0.5)
l(4, "Make them idempotent: / cancelling event forty two twice / does the same as once.",
  "Make them idempotent: cancelling event 42 twice does the same as once.", hold=0.7)
l(4, "And gate side effects: / draft email only drafts. / Sending is a separate step, / and the user confirms it.",
  "And gate side effects: draft_email only drafts. Sending is a separate step, and the user confirms it.", hold=0.7)

l(5, "Recap. / The model proposes a tool call. / Your code checks it, and runs it.", "Recap. The model proposes a tool call. Your code checks it, and runs it.")
l(5, "Five checks, in order. / Errors go back as results. / Defaults only after every check passes.",
  "Five checks, in order. Errors go back as results. Defaults only after every check passes.")

l(5, "Narrow tools, clear descriptions, and confirmed side effects. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Narrow tools, clear descriptions, confirmed side effects. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
