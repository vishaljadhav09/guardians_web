/**
 * ============================================================================
 * Guardians of Gaia - Global Game Constants
 * ============================================================================
 * Centralized configuration for all stages and game mechanics
 * Update values here and they propagate across all stages
 * ============================================================================
 */

const GOGConstants = {
  // ========================================================================
  // GAME TIMING (in SECONDS - applies to all stages)
  // ========================================================================
  STANDARD_GAME_TIME: 60, // seconds - Standard duration for all game stages

  // Milliseconds version (for stages using ms-based timers)
  get STANDARD_GAME_TIME_MS() {
    return this.STANDARD_GAME_TIME * 1000;
  },

  // ========================================================================
  // TIMER UI THRESHOLDS
  // ========================================================================
  TIMER_URGENT_THRESHOLD: 10, // seconds - when timer shows red pulse (Stages 1-2)
  TIMER_DANGER_THRESHOLD: 15, // seconds - when timer shows danger state (Stage 3)

  // ========================================================================
  // STAGE-SPECIFIC CONSTANTS
  // ========================================================================

  // Stage 1: Splash & the Plastic Tide
  STAGE1: {
    name: "Splash & the Plastic Tide",
    gameTime: 60, // seconds
    get gameTimeMs() {
      return this.gameTime * 1000;
    },
    reef: {
      targetClearance: 100, // % of plastic to clear to win
    },
  },

  // Stage 2: Ravi & the Smog Cycle
  STAGE2: {
    name: "Ravi & the Smog Cycle",
    gameTime: 20, // TOTAL TIME FOR ENTIRE STAGE (all 3 waves)
    waves: 3,

    // Auto-calculated:
    get timePerWave() {
      return 20; // 60 / 3 = 20 seconds
    },

    get timePerWaveMs() {
      return this.timePerWave * 1000; // 20000 ms per wave
    },
  },

  // Stage 3: Buzz & the Last Blooms
  STAGE3: {
    name: "Buzz & the Last Blooms",
    gameTime: 60, // seconds
    get gameTimeMs() {
      return this.gameTime * 1000;
    },
    pollination: {
      targetScore: 100, // % flowers pollinated to win
    },
  },

  // Stage 4: Penny on Thin Ice
  STAGE4: {
    name: "Penny on Thin Ice",
    gameTime: 60, // seconds - if/when timer is implemented
    get gameTimeMs() {
      return this.gameTime * 1000;
    },
    chicks: 5, // total chicks to rescue
    chickReach: 44, // px - side of the square around a chick where Grab works (forgiving for young players)
    jumpBuffer: 0.14, // s - a Jump tap this long before landing still jumps on touchdown
    jumpCoyote: 0.12, // s - a Jump tap this long after walking off an edge still jumps
    jumpLeniencyCalm: 1.6, // x - calm mode stretches both windows (young / slower players)
    seaLevelRise: 0.15, // units per second when player stands still
  },

  // Stage 5: Breezy & the Two Skies
  STAGE5: {
    name: "Breezy & the Two Skies",
    gameTime: 60, // seconds - if/when timer is implemented
    get gameTimeMs() {
      return this.gameTime * 1000;
    },
    // Smog columns: the clean opening Breezy flies through, and how far apart
    // the columns are. Widened for the 4-6 end of the audience (was 100-140px
    // gaps, a new column every ~2.7-4s).
    smogGap: {
      min: 135, // px, vertical height of the clean opening
      max: 180,
      calmMul: 1.2, // calm mode widens the opening a further 20%
    },
    smogSpawnFrames: {
      min: 200, // frames (~60fps) between columns
      max: 270,
    },
  },

  STAGE6: {
    name: "Pip & the Broken Grove",
    grid: 7,
    rubble: 8,          // grey blockers on the board (the goal needs 5 of them healed)
    hardRubble: 4,      // of those, tough ones (darker) need two matches beside them
    moves: 16,
    assistMoves: 1,     // extra moves per assist notch (diff.bonusLives())
    goal: 5,            // species to restore
    bonusMoves: 1,      // Biodiversity Bonus: a habitat not restored yet
    stars3: 5,          // moves left for 3 stars
    stars2: 2,
    hintSec: 7,         // idle seconds before a valid move wiggles
    firstHintSec: 2.5,  // sooner for the very first move
    flightSec: 0.5,     // species arc to the gallery
    particleCap: 90,
    ambientLeaves: 8,
    ambientFlies: 8,
    winAnimals: 14,
  },

  STAGE7: {
    name: "Rio's Quiet Crossing",
    cols: 12,
    rows: 8,
    towerRadius: 3.1,       // cells: how far a ranger tower "sees" (shows fire/no-go timing)
    calmTimeScale: 0.6,     // calm mode slows every hazard
    bumpSec: 1.0,           // gentle bonk pause, then the path is still there
    starBumps: 3,           // <= this many bonks = 2 stars (0 = 3 stars)
    assistAfterBumps: 3,    // bonks in one run before the dynamic-difficulty notch kicks in
    hintSec: 6,             // idle seconds before the hand shows how to draw
    startGrade: 0.45,       // backdrop colour at the start (1 = fully vivid)
    particleCap: 60,
    ambientFlies: 6,
    winDelayMs: 1100,
  },

  STAGE8: {
    name: "Ollie's Big Choice",
    goalTrees: 10,          // right sorts needed to wake Ollie
    timeSec: 90,            // calm mode never runs out
    assistTimeBonus: 0.15,  // +15% time per assist notch
    baseSpeed: 110,         // belt px/s at an 800px-wide world (scaled to W)
    waveEvery: 6,           // items per wave
    waveSpeedStep: 0.2,     // +20% belt speed per wave
    spawnStartSec: 2.2,
    spawnStepSec: 0.2,
    spawnMinSec: 1.0,
    safeChance: 0.22,       // an apple / bag / jar (no palm oil at all)
    maxSameRun: 2,          // never more than this many same-kind products in a row (so one button can never keep being right)
    maxSameTaps: 3,         // the same button this many times in a row counts as a wrong sort (button-mashing)
    certChance: 0.5,        // of the packaged products, how many carry the leaf label
    calmSpeedScale: 0.6,
    assistAfterWrongs: 3,   // wrong sorts in one run before the dynamic-difficulty notch kicks in
    starWrongs: 3,          // <= this many wrong sorts = 2 stars (0 = 3 stars)
    winDelayMs: 1400,
  },

  STAGE10: {
    name: "Sol & the Heart of Gaia",
    targetSec: 120,          // balanced seconds needed to fully charge the Tree (combo makes it a bit faster)
    startLevel: 80,         // every meter starts here (0-100)
    balancedAt: 30,         // all four meters at/above this = balanced = Sol charges (calm: x0.8)
    greatAt: 60,            // all meters at/above this = x1.1 charge
    fallSec: 2.5,           // seconds an item takes to fall to its button (surge: x0.88, calm: x1.25)
    perfectSec: 0.18,       // tap within this of the landing = PERFECT (calm x1.4)
    goodSec: 0.45,           // ...or within this = GOOD (calm x1.4)
    perfectGain: 28,        // meter gain for a PERFECT catch
    goodGain: 20,           // meter gain for a GOOD catch
    itemGapStart: 3.6,      // seconds between good items per lane, shrinking to itemGapEnd over the run
    itemGapEnd: 2.0,
    laneSpacingSec: 1.0,    // never two items in one lane closer than this
    decayStart: 1.4,        // meter leak per second at the start...
    decayEnd: 3.2,          // ...rising to this by targetSec
    firstSmogSec: 16,        // first grey Smog puff
    smogGapStart: 11,        // seconds between Smog puffs, shrinking
    smogGapEnd: 4.5,
    smogHit: 16,            // meter drop if a puff lands un-zapped
    surgeSec: 8,            // "Smog Surge" length (at 1/3 and 2/3 of the run: one puff per lane)
    roarGain: 30,           // Sol's ROAR: every meter +this
    roarCharge: 2,          // ...and the Tree charge +this
    rampStartSec: 30,       // the gentle opening lasts this long, then difficulty climbs...
    rampSec: 60,            // ...over this many seconds (items fall up to fallSpeedUp faster)
    fallSpeedUp: 0.3,       // at full ramp an item falls 30% faster (calm / assist soften it)
    laneUnlock: [0, 0, 14, 28], // seconds when each lane (Ocean, Forest, Sky, Water) starts: learn two lanes first
    floorLift: 8,           // a meter never sits below this for long (refills, no hard fail)
    floorLiftRate: 12,
    starDipsFor3: 4,        // times a meter dipped under the balanced line
    starDipsFor2: 10,
    assistAfterDips: 12,    // report a struggle (nudges the assist notch) after this many dips
    winDelayMs: 3200,
  },

  STAGE9: {
    name: "Zara & the Drying River",
    spotsNeeded: 4,         // thirsty spots (3 fields + the waterhole) that must get water
    evapSec: 3.2,           // the "Call the Sun" evaporation beat before the win
    starMovesFor3: 26,      // tile turns for 3 stars
    starMovesFor2: 48,      // tile turns for 2 stars
    hintIdleSec: 14,        // idle seconds before a ring shows the next tile to turn (calm: half)
    hintAfterTaps: 30,      // or this many turns without finishing (assist notch shortens both)
    drinkSec: 1.9,          // Zara drinks before she jumps for joy
    winDelayMs: 3000,
  },

  // ========================================================================
  // UI/DISPLAY CONFIGURATION
  // ========================================================================
  UI: {
    timerFormat: "{time}s", // Format string for timer display
    showTimerUrgent: true, // Show urgent animation when time is low
    showTimerChip: true, // Show timer in HUD
  },

  // ========================================================================
  // DIFFICULTY PRESETS
  // ========================================================================
  DIFFICULTY: {
    EASY: {
      timeMultiplier: 1.5, // 50% more time
      enemySpeedMultiplier: 0.8, // Slower enemies
    },
    NORMAL: {
      timeMultiplier: 1.0, // Standard time
      enemySpeedMultiplier: 1.0,
    },
    HARD: {
      timeMultiplier: 0.8, // 20% less time
      enemySpeedMultiplier: 1.2, // Faster enemies
    },
  },

  // ========================================================================
  // HELPER METHODS
  // ========================================================================

  /**
   * Get game time for a specific stage
   * @param {number} stageNum - Stage number (1-5)
   * @param {string} format - 'seconds' or 'milliseconds'
   * @returns {number}
   */
  getStageTime(stageNum, format = "seconds") {
    const stage = this[`STAGE${stageNum}`];
    if (!stage) {
      console.error(`Stage ${stageNum} not found in constants`);
      return this.STANDARD_GAME_TIME;
    }
    return format === "milliseconds" ? stage.gameTimeMs : stage.gameTime;
  },

  /**
   * Apply difficulty multiplier to game time
   * @param {string} difficulty - 'EASY', 'NORMAL', or 'HARD'
   * @param {string} format - 'seconds' or 'milliseconds'
   * @returns {number}
   */
  getAdjustedGameTime(difficulty = "NORMAL", format = "seconds") {
    const multiplier = this.DIFFICULTY[difficulty]?.timeMultiplier || 1.0;
    const baseTime = this.STANDARD_GAME_TIME;
    const adjustedTime = baseTime * multiplier;
    return format === "milliseconds" ? adjustedTime * 1000 : adjustedTime;
  },

  /**
   * Get timer display text
   * @param {number} secondsRemaining
   * @returns {string}
   */
  formatTimerDisplay(secondsRemaining) {
    return Math.max(0, Math.ceil(secondsRemaining)) + "s";
  },

  /**
   * Check if timer should show urgent state
   * @param {number} secondsRemaining
   * @param {number} threshold
   * @returns {boolean}
   */
  isTimerUrgent(secondsRemaining, threshold = this.TIMER_URGENT_THRESHOLD) {
    return secondsRemaining <= threshold && secondsRemaining > 0;
  },

  /**
   * Check if timer should show danger state (for Stage 3)
   * @param {number} secondsRemaining
   * @param {number} threshold
   * @returns {boolean}
   */
  isTimerDanger(secondsRemaining, threshold = this.TIMER_DANGER_THRESHOLD) {
    return secondsRemaining <= threshold && secondsRemaining > 0;
  },
};

// Make available globally
if (typeof window !== "undefined") {
  window.GOGConstants = GOGConstants;
}

// Export for module systems if needed
if (typeof module !== "undefined" && module.exports) {
  module.exports = GOGConstants;
}
