import { counter } from '../../assets/stage/loader.js';

export const loadedAfter = files => paint => {
  const tick = counter(files.length, paint);
  for (const f of files) f.then(tick, () => {});
  return Promise.all(files);
};
