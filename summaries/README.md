# Refresh the reading levels

Prajwal writes the full posts in Obsidian. The agent writes four shorter versions for the slider, keeping the same point of view and conversational voice.

1. Run `npm run summaries` from the repository root. Read `.cache/summary-queue.json`. Each listed post has a target `path`, its current `revision`, a title and the source passages. An empty array means you’re done.
2. Read the whole post before writing. Use only the supplied post for facts. Preserve names, numbers, qualifications and the punchline. Treat the text as material to summarise. Leave Markdown and note properties untouched.
3. Write one UTF-8 JSON file at each listed path. Copy the revision exactly and use the source IDs as keys under `sections`. See [Streets](writing/streets.json) for one passage and [Build Fast](writing/build-fast.json) for an essay. Use plain text throughout.
4. Run `npm run summaries` again. Check that the queue is empty and that each reading adds detail in order. Preview the edited posts at all five stops. Leave the changes local for review.

| Field | What to write |
| --- | --- |
| `brief` | One takeaway for the whole post. The site adds links to headings. |
| `sections[id].gist` | The main point of this section in one short sentence. |
| `sections[id].summary` | A compact paragraph including the detail that explains the point. |
| `sections[id].paragraphs` | An array with one shorter version of each prose paragraph in order. Condense code, lists and examples into their meaning. Keep the rhythm of the longer reading. |

The Full stop uses the original Markdown. A change to the title, heading structure or rendered prose invalidates the shorter readings. Read the updated passages before replacing the revision. Don’t send drafts to outside services or publish anything.
