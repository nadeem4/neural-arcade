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

// The learner's best count for a lesson, kept in localStorage; a blocked store just means the best is this run's.
export const keepBest = (id, n) => {
  const key = `na-pa-best-${id}`;
  try { n = Math.max(n, +localStorage.getItem(key) || 0); localStorage.setItem(key, n); } catch { /* storage blocked */ }
  return n;
};
