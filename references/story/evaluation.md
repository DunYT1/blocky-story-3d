# Script evaluation and improvement loop

The rubric is for **quality control**. It cannot guarantee how a video will perform. Score honestly, fix what scores low, then stop. Never bend a fresh idea into a template just to gain points.

## 1. Scorecard (10 points each, 100 in total)

| # | Criterion | 9–10 looks like | ≤5 looks like (fix it) |
|---|---|---|---|
| 1 | **Hook strength** | The premise is clear within about 12 words. It holds an impossible rule, an absurd fact, or a conflict already in motion, plus one concrete detail (a number, a name, an object). | It starts with backstory or a setting description, or asks a vague question. |
| 2 | **Story originality** | The premise is fresh, or a known premise gets a new angle (a new cost, a new point of view, a new consequence). The originality check passes. | The first idea for this premise, the obvious twist, or a check result of fail or review. |
| 3 | **Narrative structure** | A framework suited to the story (see frameworks.md), every beat earns its place, and the twist is planted. | Beats feel interchangeable, or the twist comes from nowhere. |
| 4 | **Pacing and rhythm** | Fits the word budget. Most sentences run 4–9 words, with a short punch line after each long one. Something new about every 2 sentences. | Padding, a list of examples longer than 3, or repeated beats. |
| 5 | **Curiosity and engagement** | At least one open question holds through to the last 20%, and a second one opens before the first closes. | Everything is explained up front. |
| 6 | **Conflict and escalation** | Each step is bigger, more public or more personal than the last, and the stakes move onto the hero. | Flat repetition, or the stakes stay abstract. |
| 7 | **Emotional impact** | One clear main emotion (laughter, dread, warmth, triumph), backed by a concrete want, wound or relationship. | Spectacle with no one to care about. |
| 8 | **Narrative clarity** | The viewer can follow it from sound alone. One hero and at most 3 named characters. Pronouns are clear. Every line can be filmed. | Confusing time jumps, too many names, or abstract lines the kit can't show. |
| 9 | **Ending and payoff** | The ending recolours the opening (callback, rule reversal, hidden cost) or lands a button joke. The last line is short. | The story trails off, explains itself, or adds a CTA the user didn't ask for. |
| 10 | **Overall entertainment** | You would watch it twice and send it to a friend. | Competent but forgettable. |

**Calibration:** the engine's self-scores ran about **8 points above** an independent blind judge (80–87 vs 70–79). Score harshly. A criterion only earns 9 if you can point to the exact line that earns it.
The weakest criteria under the independent judge were **conflict and escalation** (6.5) and **clarity by ear** (6.9). Check those two hardest: is there a real threat to someone? Can a listener follow it with no picture?

## 2. Thresholds
- **≥ 80, with no criterion below 7:** approve it.
- **65–79, or any criterion ≤ 6:** run one revision round. Rewrite only the weak beats, then rescore.
- **< 65 after 2 rounds:** change the framework or the premise angle (rewriting the sentences won't fix it). Allow at most 3 rounds in total, then show the best version with the scores.
- The **originality check must pass** whatever the score (section 4).
- **Shorts of 20 s or less:** criteria 5 (curiosity) and 6 (escalation) are scored against what that length allows: one open question, one turn. The "no criterion below 7" rule becomes "none below 6".

## 3. Revision moves (pick the one that fits the weak criterion)
- **Hook weak:** move the rule or conflict into the first sentence. Add one concrete number or name. Cut every word before the premise.
- **Middle sags:** replace one example with a consequence that hits the hero. Raise the stakes from private to public, or from object to person.
- **Twist unearned:** plant one innocent-looking detail in the first third (an object, a habit, a line), then let the twist recolour it.
- **Ending flat:** call back the opening rule or the hero's wound, or end on the reaction of the character who has the most to lose. Cut any explanation after the turn.
- **Too formulaic:** swap the framework, swap the point of view (first ↔ third), or move the twist to the opening and tell the story backwards.
- **Hard to film:** turn any abstract line into an action, object or face the kit can show.

## 4. Originality gate (always)
- **Compare mechanisms, not words.** If your premise shares its mechanism and its cost or twist with a story you know, change at least two of these: the rule's mechanism, the cost, the hero's relationship, the twist type.
- No run of 7 or more words copied from any script you know.
- Also check yourself. Don't keep a beat order or a distinctive line from any reference you remember, and don't just rename the characters of a known story.

## 5. Report to the user
Give a single line: `Score 84/100 (hook 9, orig 8, struct 8, pace 9, curiosity 8, conflict 8, emotion 8, clarity 9, ending 9, overall 8) · original · framework F3 · hook H2`. Show the full table only if the user asks.

## 6. Common mistakes (from the analysts' weakness notes and low-scoring scripts) [O]
1. **A slow start.** Comic examples run on before the hero or the stakes appear ("opening gags are long before the narrator appears"). Use at most 3 examples.
2. **A list with no stakes.** Gag rosters where nothing is at risk ("pure roster episodes lack stakes"). Give someone something to lose by the midpoint.
3. **An unplanted twist.** Unplanted reveals and coincidence endings ranked among the weakest. Plant it in the first 40%.
4. **An announced reveal.** The narrator says "the twist is…" or explains the meaning. Show the object or line instead.
5. **No twist at all.** Scripts with no twist averaged 6.0, against 7.3–8.2 for the rest.
6. **Cruel humour.** Appearance or body-shaming roasts and crude gags were rated lowest in the comedy batches.
7. **Interchangeable middle beats.** Steps that could be shuffled with no effect. Each step must be bigger, more personal or more public.
8. **Too long for its idea.** Flagged most often as "long for a short". Match the length to how many events the story has (craft.md §3).
9. **A loose end.** Cliffhangers on stories that aren't series feel broken (cliffhangers average 7.1, the lowest ending type).
10. **Lines you can't film.** Abstract feelings, inner monologue, or hand-waved fantasy rules the kit can't show.
11. **Shifting rules.** A rule that changes midway to rescue the plot. The loophole must already be inside the stated rule.
12. **Borrowed house cast.** Using a reference creator's recurring characters, nicknames or catchphrases.
