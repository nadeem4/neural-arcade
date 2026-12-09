let loading;

export const loadMujoco = () => loading ??= import('../../assets/vendor/mujoco/mujoco.js').then(m => m.default());
