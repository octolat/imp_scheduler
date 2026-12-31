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
| 5 | 29 Dec 2026 | The rest of the plan: activities, settings, schedule shifts, travel, scanning, voice, light mode and phone layout |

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

![Version 4 family schedule](screenshots/v4-default-view.jpg)

| Before | After | Reason | Decided by |
|---|---|---|---|
| App name and headings in Segoe UI, the standard Windows font | Figtree | Team wanted nicer fonts | Team |
| All other text in Segoe UI | Nunito | Team wanted nicer fonts; its rounded letters suit the app's rounded shapes | Team |
| Relied on a font installed on the laptop | Font files are stored in the project | Looks the same on any laptop, even without internet | Claude |

---

## Version 5: The rest of the plan

Everything left in Part 1 and Part 2 of [PLANNING.md](PLANNING.md). The team asked for all of it to be built in one go and to review Claude's choices afterwards. **Every row marked "Claude" is waiting for that review.**

| Family schedule with a planned activity | Suggestions for a free slot | Free slots tab |
|---|---|---|
| ![Version 5 family schedule](screenshots/v5-our-schedule.jpg) | ![Version 5 suggestions beside the calendar](screenshots/v5-activity-suggestions.jpg) | ![Version 5 Free slots tab](screenshots/v5-free-slots-tab.jpg) |

| Settings | Scanning a schedule | More options for an event |
|---|---|---|
| ![Version 5 settings page](screenshots/v5-settings.jpg) | ![Version 5 scan pop-up](screenshots/v5-scan.jpg) | ![Version 5 event pop-up](screenshots/v5-more-options.jpg) |

| Light mode | Phone |
|---|---|
| ![Version 5 in light mode](screenshots/v5-light-mode.jpg) | ![Version 5 on a phone](screenshots/v5-phone.jpg) |

### Changed

| Before | After | Reason | Decided by |
|---|---|---|---|
| Free slots tab was a placeholder | Shows shared times, suggestions, planned activities and the bucket list | It was the next step in the plan | Team |
| Clicking a free slot did nothing | Opens suggestions in a panel beside the calendar | *To add* | Team |
| Free slot rules were fixed | Hours and shortest slot can be changed in settings | *To add* | Team |
| Free slots ignored travel | Travelling time counts as busy, so some slots are shorter | *To add* | Team |
| "Clear all events" | "Clear all events and lists": also clears the bucket list, plans, ratings and requests | A clear button should leave nothing behind | Claude |
| Sample family had events only | Events now have places, types and urgency, with a sample bucket list and one past activity to rate | The new features need something to show | Claude |
| Chloe's Science tuition ended later on Wednesday | It ends at 9pm | Leaves a shared slot once travel is counted | Claude |

### Added: activities

| Feature | Details | Decided by |
|---|---|---|
| Bucket list | One shared list with a title, a length and who added each item | Team |
| Removing bucket list items | People can only remove their own | Claude |
| Bucket list suggestions | Up to three that fit the slot | Team |
| "AI picks" | Up to three more ideas based on interests and ratings | Team |
| How "AI picks" work | Matching rules and a built-in list of activities. No real AI service is used | Claude |
| Picking an activity | Adds it to everyone's calendar | Team |
| Start time | An activity starts at the earliest sensible time in the slot | Claude |
| Cancelling | Anyone can cancel a planned activity, for everyone | Claude |
| Ratings | Up to five stars after an activity, which changes later ideas | Team |
| "Finish planned activities" | A demo tool that lets testers rate without waiting | Claude |
| Sustainability | Every suggestion has a pro tip, and at least one idea has a sustainable twist when one fits | Team |
| Plastify activities | A beach clean-up and an upcycling workshop, as examples. There is no real partnership or booking | Team |

### Added: schedules

| Feature | Details | Decided by |
|---|---|---|
| Schedule shifts | Suggests moving events to create shared time, based on their type and urgency | Team |
| When shifts are suggested | For each day with no shared time, aiming for one hour | Claude |
| Limits on shifts | At most two events, same day only. Work, school and high urgency events never move | Claude |
| Agreeing to a shift | Everyone whose event would move must agree. Only that one date changes, not the whole series | Claude |
| Place, type and urgency | Set for each event under "More options" | Team (location, nature and urgency); Claude (where they are) |
| Travelling time | Each place has a number of minutes from home, added before and after an event | Claude |
| Travel stripes | Striped marks around events, only in an expanded week so the overview stays simple | Claude |

### Added: other ways to enter events

| Feature | Details | Decided by |
|---|---|---|
| Scan a paper schedule | Takes a photo and shows a list to check. The results are examples; the photo is not really read | Team (feature); Claude (example only) |
| Voice entry | Say or type a sentence, such as "Basketball every Friday from 4 to 6pm", to fill in the pop-up | Team (feature); Claude (typing) |
| Google Calendar | Adds example events. No real account is opened | Team (feature); Claude (example only) |

### Added: settings and look

| Feature | Details | Decided by |
|---|---|---|
| Settings page | Opened with a gear button at the top right | Team (page); Claude (button) |
| Privacy toggle | Hides the titles and places of teens' events from parents. Details are visible to start with | Team (toggle); Claude (starting value) |
| Family | Members can be added, renamed and given a colour | Team |
| Removing members | Needs a second click, because it also deletes their events. Up to eight members, one for each colour | Claude |
| Interests | Each person picks from ten interests | Team (feature); Claude (list) |
| Social media | An example with made-up app names. Nothing is connected | Team |
| Light mode | A light version of the same colours | Team |
| Phone layout | Shows the two weeks as dates, with the tapped day below. Tapping replaces hovering | Team (feature); Claude (layout) |

### Problems found and fixed while testing

| Problem | Fix |
|---|---|
| Settings would not open with data saved by an older version | Missing details are filled in when the data is loaded |
| Opening one pop-up straight after closing another showed an empty box | The old pop-up no longer clears the new one |
| "More options" pushed the event pop-up off the screen | The pop-up moves up to fit |
| Columns were cut off at the side in smaller windows | Columns now fit the window |

These were found by Claude checking the app, not by user testing.
