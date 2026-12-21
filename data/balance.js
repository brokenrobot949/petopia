// Every number that sets the pace of the game lives here. Change these after watching her play.
export const BAL = {
  wishCoins: 2,          // coins for giving a pet what it is wishing for
  extraCoins: 1,         // coins for caring for a pet when it wasn't wishing for that
  extraCooldown: 40,     // seconds before the same extra care pays again (it still makes the pet happy)
  wishFirst: 3,          // seconds before a new pet's first wish
  wishMin: 7,            // quickest next wish, in seconds
  wishMax: 13,           // slowest next wish, in seconds
  maxWishes: 2,          // most pets wishing at the same time
  friendWish: 2,         // friendship points for a granted wish
  friendExtra: 1,        // friendship points for extra care
  friendFavorite: 1,     // bonus friendship for a favorite food
  hearts: [5, 14, 28, 48, 75], // friendship points needed for hearts 1 to 5
  adoptPrices: [0, 30, 80, 130, 180], // price of the 1st to 5th pet
  treatSeconds: 30,      // length of the treat game
  treatBase: 4,          // coins for playing
  treatPer: 5,           // one more coin for every this many treats caught
  treatMax: 10,          // most coins from one round
  treatTired: 2,         // coins when the pets need looking after before another full game
  treatEnergy: 2,        // full-pay rounds stored up; each granted wish refills one
  smallGame: 5,          // coins for finding the ducklings or playing the mushroom song
  restMinutes: 30,       // how long pets stay asleep after a sleepy-time ending
  growSeconds: 40,       // seconds a plant grows after each watering
  pickCoins: 2,          // coins for picking a grown plant
  appleSeconds: 45,      // seconds before a picked apple grows back
  eggSeconds: 90,        // seconds before a hen lays again
  eggCoins: 1,           // coins for picking up an egg
  eggsPerChick: 4,       // every this many eggs, a chick hatches instead
  chickMax: 5,           // most chicks running around the farm
  trickTries: 3,         // tries before a pet has learned a trick
  showTricks: 3,         // different tricks in a row that make a show
  showSeconds: 25,       // longest gap between two tricks of the same show
  photoMax: 40,          // photos one album holds
  songNotes: [2, 3, 4],  // how many mushrooms light up in each round of a mushroom song
  magicSeconds: 75,      // how long a color from the rainbow pot lasts
};
