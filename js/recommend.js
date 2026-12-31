// Chooses which activities to suggest for a free slot.
//
// This stands in for the AI in the full product. It scores each activity by how many
// family members share its interests, and by how the family rated similar activities.
import { activities, describeOwnActivity } from "./activities.js";
import { roundUp } from "./time.js";

const HOW_MANY = 3;

// Everything a member is interested in: what they picked, plus their connected apps.
export function interestsOf(member) {
  return [...new Set([...(member.interests ?? []), ...(member.socialInterests ?? [])])];
}

// When the activity would happen inside the slot, or null if it doesn't fit.
function fitInto(slot, activity) {
  const travel = activity.travel ?? 0;
  const start = roundUp(Math.max(slot.start + travel, (activity.from ?? 0) * 60), 15);
  const end = start + activity.minutes;
  return end + travel <= slot.end && end <= (activity.to ?? 24) * 60 ? { start, end } : null;
}

// Above 0 if the family enjoyed activities like this, below 0 if they didn't.
function ratingScore(activity, ratings) {
  const scores = ratings
    .filter((rating) => rating.activityKey === activity.key
      || rating.interests.some((interest) => activity.interests.includes(interest)))
    .map((rating) => (rating.stars - 3) * (rating.activityKey === activity.key ? 2 : 1));
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;
}

function rank(options, slot, data) {
  const planned = new Set(data.plans.filter((plan) => !plan.finished).map((plan) => plan.activityKey));
  return options
    .filter((activity) => !planned.has(activity.key))
    .map((activity) => {
      const fans = data.members.filter((member) => interestsOf(member).some((i) => activity.interests.includes(i)));
      const usesSlot = Math.min(1, activity.minutes / (slot.end - slot.start));
      const score = fans.length * 2 + ratingScore(activity, data.ratings) * 2 + usesSlot;
      return { ...activity, when: fitInto(slot, activity), fans, score };
    })
    .filter((activity) => activity.when)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}

export function suggestFromBucketList(slot, data) {
  const options = data.bucketList.map((item) => ({
    ...item, ...describeOwnActivity(item.title), key: `bucket:${item.id}`, travel: 0,
  }));
  return rank(options, slot, data).slice(0, HOW_MANY);
}

export function suggestIdeas(slot, data) {
  const ranked = rank(activities.map((activity) => ({ ...activity, key: activity.id })), slot, data);
  const picks = ranked.slice(0, HOW_MANY);
  // Always offer at least one sustainable activity when one fits.
  const green = ranked.find((activity) => activity.green);
  if (green && !picks.some((activity) => activity.green)) picks[picks.length - 1] = green;
  return picks;
}
