Type: grilling
Status: open
Blocked by: 02

# What sections follow the map showcase, and what does each say?

## Question

After the maps, the page switches to normal sections. Decide the list and the message of each: for example how it works (join the Discord → sign the team up through the bot → play → results and leaderboard), the CompHub × The Last Safe partnership, FAQ, the final CTA, and the footer (with the Activision disclaimer). Where the chibi Operator appears. The hero word itself (the giant letter-reveal word).

Settled inputs, from the [partner ticket](02-partner-and-cta-destinations.md): no pricing, entry-fee or prize claims on the page. The CTA is a choice between two 3D buttons, Discord (join) and Twitch (watch live). Still to decide here: how those buttons look and behave, and where they appear (nav, hero, end of page).

User input (2026-11-19):
- **Positioning:** CompHub introduces itself as a tournament organizer for paid tournaments. To decide: the exact wording. The page makes no pricing claims, and Activision says Warzone tournaments must be free entry, so how loudly should "paid" or "wager" appear?
- **Future hub teaser:** CompHub will grow into a hub where esports players manage themselves, with their own data and statistics. On this page that's only a **hint** (a teaser line, a locked or "coming soon" element, a glimpse in the visor), not a roadmap and not a production feature. To decide: where the hint sits and how much it reveals.


## Decision (2026-11-20)

- **Positioning:** "Competitive Warzone tournaments". No "paid", wager, entry-fee or prize wording anywhere on the page (Activision free-entry rule).
- **Copy pass:** all copy goes through the `humanizer` skill (pinned in `skills-lock.json`), then every language in the i18n dictionaries is updated.
