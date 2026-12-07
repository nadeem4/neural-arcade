export const STOPS = ['The corridor', 'The chest room', 'The tiled chamber', 'The great hall', 'The hall without the rulebook', 'The cavern', 'The arrow chamber', 'The map room', 'The mosaic room', 'The stairs out'];

export const STOP_LESSONS = [[1, 2], [3, 4], [5, 8], [9, 12], [13, 17], [18, 19], [20, 22], [23, 24], [25, 25], [26, 26]];

export const stopOf = n => STOP_LESSONS.findIndex(([a, b]) => n >= a && n <= b);
