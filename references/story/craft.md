# Craft rules: voice, pacing, retention, curiosity, transitions, delivery

Two sources feed this file:
- **Corpus measurements** (measured mechanically on the whole set). The transcripts are auto-captions, so the sentence counts are approximate.
- **Analyst readings** of the same set.

## 1. Narrative style [O]
- **Point of view:** first person in 79% of scripts (creator-balanced), third person in 17%, second person in 4%. First person dominates every creator except the short creator E fables.
- **Narrator role:** most often the hero (65%). Other common narrators are an outside storyteller (17%) and a sibling who watches (13%). **[H]** A witness narrator works for an overpowered character: the narrator can be amazed while the hero stays cool.
- **House defaults:**
  - Rule stories are narrated in the third person about the hero.
  - Family sitcoms use a first-person kid narrator.
  - The hero's own voice comes only in short `[name]` lines.
- **Vocabulary:** "very simple" in 59% of scripts and "simple" in 39%. Big, plain words carry the scale: thousands, never, forever, the whole town.
- **Voice:** deadpan statements of absurd facts. The narrator never says something is funny or scary. The narrator states it flatly and lets the picture do the work.

## 2. Sentence rhythm [O]
- **Mean sentence length:** median 7 words (the middle half of scripts sit between 5.8 and 9.0). By creator:

  | Creator | Words per sentence |
  |---|---|
  | comedy channel | 6.0 |
  | creator B | 8.9 |
  | creator C | 8.4 |
  | creator D | 7.5 |

- **Short sentences:** in the median script, 54% of sentences are 6 words or fewer.
- **The pattern:** one setup sentence, then a short punch. Fragments are allowed as beats: "Nothing." / "Ten seconds." / "From the inside."
- **Lists of three** with the third one broken or bigger. Comedy uses this as rule-of-three-then-break (89 scripts tagged).
- **Repetition with a twist:** a refrain comes back two or three times and changes meaning the last time.

## 3. Pacing, length and event density [O]
- **Script length:** median 216 words (about 54 s at the house pace of about 4 words/s). The middle half runs 179–303 words.
  - Long emotional creators sit at 410–610 words: creator B, creator C, creator D.
  - Comedy sits at about 205 words.
- **Events by length** (analyst event counts, median):

  | Length | Events |
  |---|---|
  | under 45 s | 6 |
  | 45–90 s | 8 |
  | over 90 s | 10 |

  **Rule of thumb:** about one new event every 6–8 seconds. In the 3D kit each event is 3–6 shots.
- **Escalation steps:** median 4.
- **Rule examples:** median 3 (mean 2.6). More than 3 examples is the most common padding complaint in the analysts' weakness notes ("long for a short", "opening gags are long before the narrator appears").
- **Scaling the formula:**

  | Length | Words | What to include |
  |---|---|---|
  | 10 s | ~38 | rule, one stake, the action, the sting |
  | 30 s | ~115 | rule, 2 examples, hero, inciting event, 2 escalations, twist |
  | 60 s | ~230 | the full framework, 4 escalation steps, one planted payoff |
  | 90–150 s | 360–570 | add the want or wound, a dark moment, and a second quiet reveal after the climax |

## 4. Curiosity gaps [O]
- Analysts logged **1.3 open questions per script**. The median question opens at **30%** of the script and closes at **85%**.
- **[H]** Viewers keep watching to get an answer. So:
  - Open the main question by a third of the way in.
  - Don't close it before 80%.
  - **Open a second question before the first one closes** (the a reference script stepped reveal; the stacked mystery in a reference script).
- **Ways to open a gap that showed up often:**
  - **Dramatic irony:** the viewer knows more than the hero. 38% of scripts.
  - **A planted object or foreshadowing.** 36%.
  - **Withheld identity.** 27%.
  - **A wrong detail.** 22%.
  - **A countdown.** 19%.
  - **Clock times.** 12%.
- **Withholding lines:** "Nobody knew why." / "That was the first mistake." / "What he didn't know was…" (used mid-story, a reference script).

## 5. Retention techniques [O, with H for the reasons]
1. **The premise lands by second 3–4.** See `hooks.md`.
2. **The first example is the funniest or strangest.** It proves the premise pays off.
3. **Every 2 sentences, a new picture or a new fact.** There are no reflective sentences.
4. **Plant, then pay off.** In the creator-balanced data, 70% of twists are planted earlier. Unplanted twists score lower.
5. **Clock times as a spine:** "7 o'clock. 7:30. 8 o'clock." This compresses time and builds pressure. Use 2–4 timestamps.
6. **Numbers as props:** about one number per 100 words in the corpus. Numbers become signs, timers and counters in 3D.
7. **The escalation shifts onto the person** (stakes_shift_personal). This pattern has the highest mean score of any escalation pattern, 8.0. Plain "bigger each time" scores 7.5.
8. **A second, quiet reveal after the climax** adds an emotional echo.
9. **A short last line**, usually under 10 words.

## 6. Transitions [O]
- **"Then"** links beats in 43% of scripts. Other links, each found in roughly 5–17% of scripts (mechanical count): "You see" (the rule explanation), "That's when", "Suddenly", "That night", "The next day / morning", "Until one [time]…", "At first…".
- **Comedy** uses ordinal labels as transitions: "Day one", "Round two", "Client three".
- **Better than a transition word: a cause.** "So…" or "Which meant…" links events by consequence, not by time. **[H]** A cause keeps up momentum because each beat feels earned.
- Never use more than two "suddenly"s in a script.

## 7. Dialogue [O]
- **How much:** dialogue density is "low" in 55% of scripts and "none" in 12%. A typical line is about 6 words.
- **Who speaks:** the narrator voices it inside the narration ("Mom said, stop.").
- **In these scripts:** short quoted lines in the narration, or `[name]` lines for real character voices. Keep each one to 1–6 words. Give the line at the turn to the character with the most at stake.

## 8. Narrator delivery (writing for the ear and for TTS)
- **One idea per sentence.** Commas are breathing points for the voice. Put the punch word last.
- **Avoid tongue-twisters and runs of similar sounds.** Read the script aloud in your head at speed 1.18.
- **Write numbers as words when you want them spoken naturally** ("forty-one"). Use digits only when the voice reads them well (years, "3 AM"). For Arabic, always use words (see scripts.md §5).
- **Ellipses ("…")** create the only pauses the pipeline keeps (voice.py squeezes pauses to 0.18 s). Use at most 2 per 30 s, and only before a reveal.
- **Questions in narration go down at the end in TTS.** Prefer statements to rhetorical questions.
- **Every line must be filmable.** The 3D kit shows objects, faces, crowds, timers, signs and weather. Turn "she felt lonely" into "she ate lunch on the roof. Alone."

## 9. CTA (calls to action) [O]
- In the creator-balanced data, scripts **end with no CTA 75% of the time**. Comment questions are common only in the comedy channel (51% of its scripts).
- **Mean score when the ending is a comment question:** 7.3. Callback endings average 8.3.
- **Default: no CTA** unless the user asks.
  - A part 1 may end on a binary choice that the next part answers ("Who would you trust?"). That is already in the house style (*forbidden-power*).
