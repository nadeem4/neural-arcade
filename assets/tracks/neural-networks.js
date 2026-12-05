// Track: Neural networks. Lessons live only here (names, order, status).
export default {
  id: 'neural-networks',
  title: 'Neural networks',
  blurb: 'How a network learns: from examples, and by selection.',
  game: null,
  parts: [
    {
      title: 'The basics',
      lessons: [
        { id: 'learning-from-examples', title: 'Learning from examples', game: 'teach', video: 'qfzRiq3DoJo', status: 'live',
          learn: "You'll learn how a network learns from examples: it measures how wrong it is, which is called the loss, and changes its weights a little to make the loss smaller.",
          takeaway: 'A network learns by making its loss smaller, one small change to its weights at a time.',
          says: 'Data, loss and gradient descent: a network learns by being shown examples.' },
        { id: 'learning-by-selection', title: 'Learning by selection', game: 'racer', video: 'tG00TxTB8ns', status: 'live',
          learn: "You'll learn how evolution trains a brain without any examples: keep the best brains, copy them with small changes, and repeat.",
          takeaway: 'Evolution needs only a score. Keep the best, copy them with small changes, and the brains get better each generation.',
          says: 'Evolution: keep the best brains, breed them and mutate.' },
      ],
    },
  ],
};
