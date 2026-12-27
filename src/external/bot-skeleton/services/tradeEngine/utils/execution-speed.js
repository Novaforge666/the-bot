// Execution-speed switch shared between the Run panel's Fast/Normal toggle
// (src/stores/run-panel-store.ts) and the bot engine's sleep().
//
// Normal mode keeps the upstream pacing untouched. Fast mode shrinks every
// engine sleep so the generated run loop reacts on its next pass instead of
// waiting out the full 1s idle poll / 5s market-closed poll:
//   sleep(1) -> 50ms, sleep(5) -> 250ms.
// Market data itself still arrives at its own pace (1s index ticks), so Fast
// removes artificial waiting without inventing ticks that do not exist.
let executionFast = false;

export const setExecutionFast = value => {
    executionFast = !!value;
};

export const isExecutionFast = () => executionFast;

export const scaleSleepSeconds = seconds =>
    executionFast ? Math.max(0.02, Math.min(seconds * 0.05, 0.25)) : seconds;
