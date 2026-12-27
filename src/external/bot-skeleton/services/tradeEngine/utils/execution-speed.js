// Execution-speed switch shared between the Run panel's Fast/Normal toggle
// (src/stores/run-panel-store.ts) and the bot engine's sleep().
//
// Normal mode keeps the upstream pacing untouched. Fast mode (the default)
// removes the artificial waits so execution happens on EVERY tick:
//   sleep(1)  (idle poll)        -> 10ms
//   sleep(5)  (market-closed)    -> 250ms (kept gentle: no ticks exist to act
//                                          on, and polling faster would spam
//                                          the ticks API for nothing)
// The interpreter stepping loop itself has no pacing delay, and Bot async
// calls resume it immediately on resolution — so once Fast collapses the
// sleep() polls, tick analysis and purchase execution run back-to-back on
// each new tick with no added latency. Market data still arrives at its own
// pace (1s index ticks); Fast removes every wait the bot adds on top of it.
let executionFast = false;

export const setExecutionFast = value => {
    executionFast = !!value;
};

export const isExecutionFast = () => executionFast;

export const scaleSleepSeconds = seconds => {
    if (!executionFast) return seconds;
    return seconds >= 5 ? 0.25 : Math.max(0.005, seconds * 0.01);
};
