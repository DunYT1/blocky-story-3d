# Story engine: the automatic writing workflow

Run this for **every new story or script request** before anything is voiced or rendered. Everything it needs is in `references/story/`:
- `frameworks.md`: which shape the story takes.
- `hooks.md`: the opening, and how characters are introduced.
- `craft.md`: voice, pacing, curiosity, delivery.
- `genres.md`: comedy, horror, twists, endings, escalation.
- `evaluation.md`: the scorecard, revision moves, and the originality gate.

Read `frameworks.md` and `story-engine.md` every time. Read the others when the step that uses them comes up.

## Step 0 · Brief (do this silently; ask only about what truly blocks you)
Extract the premise (if any), the genre, the characters (is it a series part?), the length (default 30 s if unsaid), the language, the audience (default: all ages, kids and teens), and the story type (from the SKILL.md table). Defaults fill the gaps.
- **Cast:** use the user's own recurring hero if they have one; otherwise any preset or world-cast character fits. The story-type and format questions in SKILL.md still apply.

## Step 1 · Read the rotation log
Read the last 5 lines of `story_log.jsonl` in the projects folder (skip this step if it does not exist yet). Note the recent frameworks, hook patterns, twist types, ending types and premises.

**Variety rule** (unless the user asked for a specific choice):
- (a) The **ending type** always differs from the previous story's.
- (b) The **framework or the twist type** differs from the previous story's; ideally both.
- (c) The **hook pattern** differs from the last 2 stories'.
- (d) A **twist type** appears at most 2 times in the last 5 stories, including this one.

## Step 2 · Premise lab (only if the user gave no premise, or a thin one)
A premise is **thin** when it names only a genre or a topic ("a heartwarming story about a kid and their grandmother") with no mechanism, rule or situation. If it already has a mechanism ("everyone's shadow leaves one night a year"), skip the lab and develop that premise.
Generate **5 candidate premises, each by a different method:**
1. **Literalise** an idiom, a feeling or a tech term (H1).
2. **A childhood complaint becomes physics:** chores, bedtime, being grounded, waiting.
3. **Invert a trope:** the monster protects, the strict adult is secretly kind, the curse is a gift.
4. **The hated-thing point of view** (F7): something in the hero's town narrates.
5. **The cost of a wish:** a rule that gives, and the price lands on someone loved.

For each candidate, ask:
- **Can it be filmed with the kits?** Town, horror kit, cast and props: see `kits.md`.
- **What is the one picture?** The first shot.
- **Who can be lost?**

Pick the best one. Then run a quick originality pre-check: if it reminds you of a reference you know (a story's premise, or one of the hook examples in this folder's files), change its mechanism or its cost. Show the user the chosen premise in one line, plus one alternative.

## Step 3 · Pick the framework, the hook and the twist (write these down as `#` notes)
- **Framework:** use the table in `frameworks.md`. You may mix two (for example, F11's dread with F1's loophole resolution).
- **Hook pattern H1–H10:** from `hooks.md`, obeying the rotation rule.
- **Twist type and ending type:** from `genres.md`. Prefer the higher-scoring, less-used types (kindness, complicity, identity) when they fit.
- **The plant:** name the exact detail that sets up the twist, and the beat where it will appear.

## Step 4 · Beat sheet
Lay out the framework's beats using the positions in `frameworks.md`. Then fit them to the word budget:

| Length | English words | Arabic words |
|---|---|---|
| 10 s | 38 | 23 |
| 30 s | 115 | 70 |
| 45 s | 172 | 105 |
| 60 s | 230 | 140 |
| 90 s | 345 | 215 |
| 2:30 | 570 | 350 |

For each beat write its job, the image the 3D kit will show, and whether it plants or pays off.
- **Curiosity:** the main question opens by 30% and closes after 80%. A second question opens before the first one closes.
- **Escalation:** 3 or 4 steps, ending on the personal one.

## Step 5 · Draft
Follow the rules in `craft.md`:
- The premise is clear within 15 words. Mostly 4–9-word sentences, each long one followed by a short one.
- One picture per sentence. A cause beats a "then".
- At most 3 rule examples, and one of them plants something.
- Dialogue is 1–6 words, given to the character with the most at stake. `[name]` lines are rare and understated.
- The last line is under 10 words.
- Recurring characters keep their traits from earlier parts. The narrator states the absurd flatly.

## Step 6 · Self-evaluation
**Count the words first.** The draft must be within ±10% of the budget in step 4. In validation, 3 of 8 scripts ran over; trim them before scoring.
Then score the draft with `evaluation.md` §1. Note the weakest two criteria.

## Step 7 · Improvement cycle
Apply the revision moves in `evaluation.md` §3, rewriting only the weak beats, and score again. At most 3 rounds. Don't sand the strangeness out of a good idea to gain points.

## Step 8 · Originality gate
Do the originality check in `evaluation.md` §4. If the premise, its mechanism or the twist retells a story you know, change the mechanism or the cost and check again.

## Step 9 · Show and log
- Show the user the script with the one-line score summary (`evaluation.md` §5).
- Put the framework, hook, twist and ending as `#` note lines at the top of `script.txt`. The pipeline ignores `#` lines.
- After the user approves, append one line to `story_log.jsonl` in the projects folder:
```json
{"date":"YYYY-MM-DD","slug":"<project slug>","title":"...","lang":"en","seconds":30,"genre":"comedy","framework":"F4","hook":"H1","twist":"rule_backfires","ending":"button_joke","premise":"<=20 words","score":84,"originality":"pass","series":null}
```
This log feeds the rotation rule.

## Step 10 · Hand off to production
Continue at SKILL.md step 2 (`new.py`, then `voice.py`, and so on). The production pipeline is unchanged.

## Script hygiene (it keeps the pipeline working)
- `script.txt`: one sentence or beat per line. `#` lines are notes. `[name]` prefixes mark spoken lines.
- Arabic: numbers as words, and short verb-first sentences (see scripts.md §5).
- Avoid symbols the TTS reads badly (%, &, /). Write them as words.

## When the user pastes a finished script
Don't rewrite it unasked. Run steps 6 and 8 only, report the score line plus any originality issues, offer specific fixes, and continue to production when the user says so.
