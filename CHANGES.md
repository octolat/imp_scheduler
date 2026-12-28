# Changes

A record of every feature and edit, oldest version first. Useful for the iteration section and the AI declaration.

**How to read it**

- **Decided by:** "Team" means the team asked for it or chose it. "Team (Claude's suggestion)" means Claude suggested it and the team accepted. "Claude" means Claude chose it while building and told the team, who can still change it.
- **Reason:** only reasons the team has actually given are written down. *To add* marks a reason for the team to fill in.
- Nothing here is a user testing finding. Those should come from real testers and be added by the team.
- Screenshots are in the `screenshots` folder and show the made-up sample family.

## Summary

| Version | Date | What it was about |
|---|---|---|
| 1 | 29 Dec 2026 | First calendar layout, from the team's drawing |
| 2 | 29 Dec 2026 | One column per person, whole-family free slots, timeline |
| 3 | 29 Dec 2026 | Tabs, "viewing as", adding events, demo tools |
| 4 | 29 Dec 2026 | New fonts |

---

## Version 1: First calendar layout

Built from the team's hand-drawn layout, using a sample family.

| Default view | Expanded week |
|---|---|
| ![Version 1 default view](screenshots/v1-default-view.jpg) | ![Version 1 with a week expanded](screenshots/v1-expanded-week.jpg) |

Version 1 was not screenshotted at the time. These were taken later on the same day by running its original code again.

| Feature | Details | Decided by |
|---|---|---|
| Two-week calendar | Two rows of seven days, Sunday to Saturday, starting from the current week | Team |
| Default view | Each day is a small column with coloured blocks placed and sized by time | Team |
| Focused view | Hovering a week makes it taller; the other week shrinks to its dates | Team |
| Click to keep open | Clicking a week keeps it expanded until it is clicked again | Team (Claude's suggestion) |
| Overlapping events | Shared the width of the day, narrowing only while they overlapped | Team (from the drawing) |
| Free slots | Hatched blocks, with a star on each date that has one | Team |
| Free slot rule | At least one parent and one teen free, for 30 minutes or more, 5pm-10pm on weekdays and 9am-10pm on weekends | Team (Claude's suggestion) |
| Hours shown | 7am-11pm | Team (Claude's suggestion) |
| Look | Dark mode, pastel purple accent, pastel member colours, rounded shapes, hover effects | Team |
| Sample family | Mom, Dad and two teens, with a busy made-up schedule | Team (Claude's suggestion) |
| App name | "Scheduler" for now, changeable in one place | Team |

---

## Version 2: Clearer calendar

| Default view | Expanded week |
|---|---|
| ![Version 2 default view](screenshots/v2-default-view.jpg) | ![Version 2 with a week expanded](screenshots/v2-expanded-week.jpg) |

| Before | After | Reason | Decided by |
|---|---|---|---|
| Overlapping events shared the width of the day | Each family member has their own column, always in the same order | *To add* | Team |
| A slot was free when one parent and one teen were free | A slot is free only when the whole family is free | *To add* | Team |
| Busy blocks solid, free slots hatched | Busy blocks translucent, free slots solid purple across the whole day | Free slots should get more attention than busy time | Team |
| Times written on each block | Only the title on each block; hours run down the left | *To add* | Team |
| No hour lines | Faint hour lines in the expanded week | Makes times readable without labels on the blocks | Claude |
| Titles written across the block | Titles run down the block when the column is narrow | The new columns are too narrow for normal text | Claude |
| Arrows moved one week | Arrows move two weeks | *To add* | Team |
| An open week closed only when clicked again | Clicking anywhere outside the weeks also closes it | *To add* | Team |
| Past days looked like any other day | Past days are greyed out, including stars and free slots | *To add* | Team |
| Today was not marked | Today's date is highlighted | *To add* | Team (Claude's suggestion) |

---

## Version 3: Tabs and adding events

| My calendar | Adding an event | Free slots tab and demo tools |
|---|---|---|
| ![Version 3 My calendar](screenshots/v3-my-calendar.jpg) | ![Version 3 event pop-up](screenshots/v3-adding-an-event.jpg) | ![Version 3 Free slots tab with the demo tools open](screenshots/v3-free-slots-tab-and-demo-tools.jpg) |

### Changed

| Before | After | Reason | Decided by |
|---|---|---|---|
| One calendar for everything | Three tabs: My calendar, Our schedule and Free slots | People can add to their own schedule without other members' schedules in the way | Team |
| No sign of who was using the app | "Viewing as" at the top right, with the person's name, initial and colour | It should be clear which user is logged in | Team |
| Sample data only, rebuilt on every refresh | Events are saved in the browser and survive a refresh | *To add* | Team |

### Added

| Feature | Details | Decided by |
|---|---|---|
| My calendar | Shows only the current person's events, in the same two-week layout | Team |
| Our schedule | The version 2 family calendar, now view only | Team |
| Free slots tab | Placeholder for choosing activities later | Team |
| Adding events | Click an empty space on a day, or use "+ Add event" | Team (Claude's suggestion) |
| Event pop-up | Opens beside the chosen day, modelled on Google Calendar but with only the title, date, times and repeat | Team |
| Repeating events | Never, daily, weekdays, weekly or monthly, with an optional end date | Team (Claude's suggestion) |
| Editing and deleting | Click an event to change or delete it. For a repeating event, this affects every repeat | Team |
| Own events only | People can only add, edit or delete their own events | Team |
| Demo tools | A panel to load the sample data or clear all events, for demonstrations and testing | Team |
| Live preview | A dashed block shows the event on the calendar while the form is filled in | Claude |
| No free slots in My calendar | Free slots depend on the whole family, so they only show in Our schedule | Claude |
| Form checks | Asks for a title, an end time after the start time, and a time within the hours shown | Claude |
| Room for a location | Saved events have an unused location field, ready for a location tag | Team |

---

## Version 4: Fonts

| Before | After | Reason | Decided by |
|---|---|---|---|
| App name and headings in Segoe UI, the standard Windows font | Figtree | Team wanted nicer fonts | Team |
| All other text in Segoe UI | Nunito | Team wanted nicer fonts; its rounded letters suit the app's rounded shapes | Team |
| Relied on a font installed on the laptop | Font files are stored in the project | Looks the same on any laptop, even without internet | Claude |
