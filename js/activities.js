// Activity ideas, and the sustainability tips that go with them.
//
// minutes: how long it takes    travel: minutes each way (0 = at home or nearby)
// from/to: the hours it makes sense (24-hour clock)
// green: has a sustainable twist    partner: an example partner organisation

export const activities = [
  { id: "beach-cleanup", title: "Beach clean-up with Plastify", minutes: 120, travel: 40, from: 8, to: 18, interests: ["Nature", "Helping others"], green: true, partner: "Plastify", tip: "Bring reusable gloves and refillable bottles so the clean-up makes no new waste." },
  { id: "upcycling", title: "Plastic upcycling workshop with Plastify", minutes: 90, travel: 30, from: 10, to: 20, interests: ["Art", "Helping others", "Science"], green: true, partner: "Plastify", tip: "Save clean bottles and caps during the week to use as materials." },
  { id: "beach-picnic", title: "Beach picnic", minutes: 150, travel: 40, from: 9, to: 19, interests: ["Nature", "Food"], tip: "Bring trash bags and leave the beach cleaner than you found it." },
  { id: "park-walk", title: "Evening walk in the park", minutes: 45, travel: 0, from: 7, to: 22, interests: ["Nature"], tip: "Walk there instead of driving." },
  { id: "bike-ride", title: "Family bike ride", minutes: 90, travel: 0, from: 7, to: 20, interests: ["Sports", "Nature"], tip: "Swap one short car trip for a bike ride next week." },
  { id: "badminton", title: "Badminton doubles, parents vs teens", minutes: 60, travel: 15, from: 8, to: 22, interests: ["Sports", "Games"], tip: "Share a big bottle of water instead of buying small ones." },
  { id: "leftovers", title: "Leftovers cook-off", minutes: 60, travel: 0, from: 10, to: 21, interests: ["Food", "Games"], green: true, tip: "Use up what's in the fridge before buying anything new." },
  { id: "dumplings", title: "Make dumplings together", minutes: 90, travel: 0, from: 10, to: 21, interests: ["Food"], tip: "Freeze the extras so nothing goes to waste." },
  { id: "dessert", title: "Dessert run", minutes: 30, travel: 10, from: 12, to: 22, interests: ["Food"], tip: "Bring your own containers and spoons." },
  { id: "board-games", title: "Board game night", minutes: 60, travel: 0, from: 9, to: 23, interests: ["Games"], tip: "Swap games with neighbours instead of buying new ones." },
  { id: "card-game", title: "One quick card game", minutes: 30, travel: 0, from: 7, to: 23, interests: ["Games"], tip: "Loser turns off the lights and fans around the home." },
  { id: "teach-me", title: "Teens teach parents their favourite game", minutes: 45, travel: 0, from: 9, to: 23, interests: ["Games", "Science"], tip: "Switch devices off at the plug when you finish." },
  { id: "film-night", title: "Film night, teens choose", minutes: 120, travel: 0, from: 12, to: 23, interests: ["Movies"], tip: "Make popcorn in a pot to avoid microwave packets." },
  { id: "playlist", title: "Swap playlists and share why", minutes: 30, travel: 0, from: 7, to: 23, interests: ["Music"], tip: "Listen on one speaker together instead of four devices." },
  { id: "karaoke", title: "Living room karaoke", minutes: 60, travel: 0, from: 10, to: 22, interests: ["Music", "Games"], tip: "Dress up from the wardrobe instead of buying props." },
  { id: "herb-garden", title: "Plant a windowsill herb garden", minutes: 45, travel: 0, from: 8, to: 21, interests: ["Nature", "Food", "Science"], green: true, tip: "Use old jars and cans as pots." },
  { id: "photo-walk", title: "Neighbourhood photo walk", minutes: 60, travel: 0, from: 7, to: 21, interests: ["Art", "Nature"], tip: "Pick up any litter you spot along the way." },
  { id: "repair", title: "Repair something instead of replacing it", minutes: 30, travel: 0, from: 8, to: 23, interests: ["Science", "Art"], green: true, tip: "Keep a small box of spare buttons, screws and glue." },
  { id: "library", title: "Library trip, pick a book for each other", minutes: 60, travel: 15, from: 10, to: 20, interests: ["Reading"], green: true, tip: "Borrowing instead of buying saves paper and money." },
  { id: "donate", title: "Sort clothes to donate", minutes: 45, travel: 0, from: 8, to: 22, interests: ["Helping others"], green: true, tip: "Repair what you can before giving it away." },
];

// Tips and interests for things people write themselves, matched by words in the title.
const matches = [
  { words: /beach|picnic|park|hike|hiking|camp|garden|walk|star/i, interests: ["Nature"], tip: "Bring trash bags for a quick clean-up before you leave." },
  { words: /bake|baking|cook|dinner|lunch|breakfast|bread|cake|ice cream|eat|food|bbq/i, interests: ["Food"], tip: "Plan portions first and save the leftovers." },
  { words: /cycl|bike|basketball|badminton|football|swim|run|sport|gym/i, interests: ["Sports"], tip: "Bring refillable bottles, and walk or cycle there if you can." },
  { words: /movie|film|show|cinema/i, interests: ["Movies"], tip: "Bring your own cups and snacks in reusable boxes." },
  { words: /game|puzzle|chess|lego/i, interests: ["Games"], tip: "Borrow or swap games instead of buying new ones." },
  { words: /music|karaoke|sing|concert|guitar|dance/i, interests: ["Music"], tip: "Take public transport if you're heading out." },
  { words: /paint|draw|art|craft|museum|photo/i, interests: ["Art"], tip: "Use scrap paper and recycled materials." },
  { words: /read|book|library/i, interests: ["Reading"], tip: "Borrow books or swap them with friends." },
  { words: /volunteer|donate|charity|clean/i, interests: ["Helping others"], tip: "Bring reusable gloves and bottles." },
];
const GENERAL_TIP = "Take public transport or walk, and bring your own bottles and bags.";

export function describeOwnActivity(title) {
  const found = matches.filter((match) => match.words.test(title));
  return {
    interests: [...new Set(found.flatMap((match) => match.interests))],
    tip: found[0]?.tip ?? GENERAL_TIP,
  };
}
