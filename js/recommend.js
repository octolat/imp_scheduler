// Chooses which activities to suggest, and when they could happen.
//
// This stands in for the AI in the full product. It scores each activity by how many
// family members share its interests, and by how the family rated similar activities.
import { activities, describeOwnActivity } from "./activities.js";
import { findUpcomingSlots } from "./freeSlots.js";
import { addDays, roundUp, startOfWeek, toDateKey } from "./time.js";

const DAYS_AHEAD = 14;
const AI_PICKS = 2;

// This week and next week, starting from Sunday.
export function upcomingDates() {
  const firstSunday = startOfWeek(new Date());
  return Array.from({ length: DAYS_AHEAD }, (_, day) => addDays(firstSunday, day));
}

// Everything a member is interested in: what they picked, plus their connected apps.
function interestsOf(member) {
  return [...new Set([...(member.interests ?? []), ...(member.socialInterests ?? [])])];
}

// ---- When an activity could happen ----

// The earliest sensible time inside the slot, or null if it doesn't fit.
function fitInto(slot, activity) {
  const travel = activity.travel ?? 0;
  const start = roundUp(Math.max(slot.start + travel, (activity.from ?? 0) * 60), 15);
  const end = start + activity.minutes;
  return end + travel <= slot.end && end <= (activity.to ?? 24) * 60 ? { start, end } : null;
}

// Returns [{ date: "2026-12-29", slot, when }], one for each free slot it fits.
export function findTimes(activity, data) {
  return upcomingDates().flatMap((date) => (
    findUpcomingSlots(data, date)
      .map((slot) => ({ date: toDateKey(date), slot, when: fitInto(slot, activity) }))
      .filter(({ when }) => when)
  ));
}

// ---- What to suggest ----

// Above 0 if the family enjoyed activities like this, below 0 if they didn't.
function ratingScore(activity, ratings) {
  const scores = ratings
    .filter((rating) => rating.activityKey === activity.key
      || rating.interests.some((interest) => activity.interests.includes(interest)))
    .map((rating) => (rating.stars - 3) * (rating.activityKey === activity.key ? 2 : 1));
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;
}

// Best match first. Activities that fit a free slot come before those that need more time.
function rank(options, data) {
  return options
    .map((activity) => {
      const fans = data.members.filter((member) => interestsOf(member).some((i) => activity.interests.includes(i)));
      return {
        ...activity,
        fans,
        fits: findTimes(activity, data).length > 0,
        score: fans.length * 2 + ratingScore(activity, data.ratings) * 2,
      };
    })
    .sort((a, b) => b.fits - a.fits || b.score - a.score || a.title.localeCompare(b.title));
}

export function rankBucketList(data) {
  return rank(data.bucketList.map((item) => ({
    ...item, ...describeOwnActivity(item.title), key: `bucket:${item.id}`, travel: 0,
  })), data);
}

// One sustainable activity to feature (with a partner if possible), and a few other ideas.
export function suggestIdeas(data) {
  const planned = new Set(data.plans.filter((plan) => !plan.finished).map((plan) => plan.activityKey));
  const ranked = rank(activities.map((activity) => ({ ...activity, key: activity.id })), data)
    .filter((activity) => !planned.has(activity.key));
  const green = ranked.filter((activity) => activity.green);
  const highlight = green.find((activity) => activity.partner && activity.fits) ?? green[0] ?? null;
  return { highlight, picks: ranked.filter((activity) => activity !== highlight).slice(0, AI_PICKS) };
}
