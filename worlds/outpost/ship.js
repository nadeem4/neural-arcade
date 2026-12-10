const STAND = .03;

// Ship to the yard: stands the robot up on `sim`, starts the lesson's episode (`begin`), waits for it to end (`running`), and stands the robot up again.
export const ship = async (kit, view, sim, { begin, running }) => {
  kit.show(sim); kit.reset(sim, STAND);
  await view.wait(300);
  begin();
  while (running()) await view.wait(50);
  await view.wait(900);
  kit.reset(sim, STAND);
};

// The learner's best count for a lesson, kept in this browser only; storage that is blocked just means no best is kept.
export const keepBest = (id, n) => {
  const key = `na-pa-best-${id}`;
  try {
    const best = Math.max(n, +localStorage.getItem(key) || 0);
    localStorage.setItem(key, String(best));
    return best;
  } catch { return n; }
};
