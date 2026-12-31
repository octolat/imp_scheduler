# Planning

What we are building and what has been decided. The original idea is in [PRODUCT_NOTES.md](PRODUCT_NOTES.md), and every change is recorded in [CHANGES.md](CHANGES.md).

## Running the app

Run `python run.py` in this folder, then open http://localhost:8000. Press Ctrl+C to stop it.

## Build order

1. [x] Calendar layout with the sample family (second version, to be reviewed)
2. [x] Tabs, adding, editing and deleting events, "view as", saved data and demo tools (first version, to be reviewed)
3. [x] Free slots: rules that can be changed in settings
4. [x] Bucket list and suggestions
5. [x] Settings page, including the privacy toggle
6. [x] Part 2 features (first version)

Steps 3 to 6 are to be reviewed. The choices Claude made are marked in version 5 of [CHANGES.md](CHANGES.md).

## Part 1: Barebones prototype (build first)

The aim is to show the core concept: a family enters events, the app finds time they share, and it suggests something to do together.

### Tabs

1. **My calendar:** only the person being viewed as. This is where events are added and edited
2. **Our schedule:** everyone's events and the family's free slots, view only
3. **Activity ideas:** the family bucket list, interests and the social media example
4. **Plan an activity:** upcoming plans, then choose an activity, then a time

Settings open with the gear button at the top right.

### 1. Shared calendar with manual entry

- Shows two weeks at once, Sunday to Saturday (layout below)
- Event fields: title, date, start time, end time, repeat frequency
- Repeat options: never, daily, weekdays, weekly, monthly, with an optional end date
- The form is a pop-up beside the chosen day, like Google Calendar, with a live preview on the calendar
- People can only add, edit and delete their own events
- Editing, dragging or deleting a repeating event changes the whole series
- Events can be dragged to another time or day in My calendar, in 15-minute steps. Not on touch screens
- Dates, times and repeats use the app's own pickers. Times can also be typed
- Place and urgency are optional, under "More options". "Other" takes a typed travel time

### 2. Finding common free slots

- Finds times the family shares. Suggesting shifts is separate, in Part 2
- Rules can be changed on the settings page. Starting values:
  - Hours that count: the whole calendar day, 7am-11pm, every day (not a setting)
  - Shortest useful slot: 30 minutes
  - Who must be free: the whole family

### 3. Recommendations from a bucket list

- One shared list showing who added each item
- Each item has a title and a duration
- The family chooses an activity first, then one of the times it fits
- If no time suits, the app suggests moving events to make room
- Choosing a time adds it to everyone's calendar

### Supporting pieces

- **View as:** switch between family members, no logins. The current person always shows at the top right in their colour
- **Demo tools:** a panel to load the sample data or clear all events
- **Family:** members can be added and renamed; a sample family is included
- **Settings page:** free slot rules, privacy toggle, light/dark mode
- **Privacy toggle:** chooses whether parents see the details of a teen's events or only "busy". Controlled by the tester for now, to compare in user testing
- **Saved data:** kept in the browser after it is closed

### Calendar layout (from the drawing, then revised)

**Default view**

- Two rows of seven days, one row per week
- Each day is a small column with its date at the top
- Each day is split into one narrow column per family member, always in the same order
- Events are translucent blocks in the member's colour, placed and sized by time
- A timeline with the hours runs down the left
- Common free slots are solid purple blocks across the whole day, so they stand out from busy time
- A star marks each date that has a free slot, and a 🎉 marks each date with a plan
- A legend shows the member colours and explains the free slot and star

**Focused view (on mouse hover)**

- The hovered week grows taller to show more detail
- The other week shrinks to its date headers, which keep their stars
- Clicking a week keeps it expanded; clicking it again or anywhere outside the weeks returns to the default view
- Titles only show in the expanded week. Times are read from the timeline, not written on the blocks

**Other details**

- Each day covers 7am-11pm
- Shows this week and next week, with arrows that move two weeks at a time
- Today's date is highlighted; past days are greyed out
- In My calendar, events are added with an "Add event" button or by clicking an empty space on a day
- Clicking a free slot opens Plan an activity
- Sample family: Mom, Dad and two teens (Ethan in green, Chloe in orange)

### Look

- Dark mode by default, with a light/dark switch
- Pastel purple accent
- Pastel member colours; the drawing uses red for Mom, blue for Dad and green for Teen
- Rounded shapes, hover effects and short transitions
- Figtree for the app name and headings, Nunito for everything else. Both are free to use (Open Font License) and stored in `fonts/`
- App name is "Scheduler" for now, stored in one place so changing it updates it everywhere on screen

### Technical approach

- Plain HTML, CSS and JavaScript, run locally with Python; no backend for now
- Desktop first

## Part 2: Later features

All have a first version. What is real and what is only an example:

| Feature | In the prototype |
|---|---|
| Scanning of paper schedules | Example: the photo is not really read |
| Voice entry | Works in browsers with speech recognition; typing works everywhere |
| Google Calendar integration | Example: adds made-up events. The wording describes the full version, an ongoing connection that keeps itself up to date. Its events are view-only |
| Location tag and travelling time | Works, using set minutes from home instead of a map |
| Schedule shifts | Works |
| AI recommendations | Works using matching rules, not a real AI service |
| Rating activities | Works |
| Interests from social media | Example |
| Sustainable activities and pro tips | Works, from a built-in list |
| Activities with partners | Example: no real partnership or booking |
| Phone layout | Works |
| Choosing a colour | Works |

The original list:

### Calendar input

- Scanning of paper schedules
- Voice entry
- Google Calendar integration
- Location tag on events

### Free slots

- Suggest shifts in schedules when there are no common free slots, based on the urgency of the activities
- Take each person's location and travelling time into account

### Recommendations

- AI recommendations based on the family's interests and preferences
- Rating an activity afterwards to tune later recommendations
- Interests from social media data (illustrative only, does not need to work)

### Sustainability

- At least one activity with a sustainable twist
- Pro tips with activities, e.g. bring trash bags to a beach picnic
- Activities with sustainability partners, e.g. volunteering with Plastify

### Other

- Phone layout, including a replacement for hover
- Possible: members choose their own colour from a list

## Notes for the assignment

- Every feature described in the final idea should be visible in the prototype, at least as a mock-up (Feature Representation, 10 marks)
- Keep a copy of each version before a round of changes, for the iteration section
- Keep a record of AI use for the declaration
- AI must not be used for user testing or to create testing data, findings or insights
