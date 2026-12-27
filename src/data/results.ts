/**
 * LSTM confusion matrices from tweet-sentiment-lstm/results/*.json.
 * Both were scored on the same 4,122 full tweets.
 * Rows are the true label, columns the prediction: negative, neutral, positive.
 */
export type Matrix = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
];

export const trainedOnPhrases: Matrix = [
  [381, 772, 14],
  [118, 1469, 81],
  [21, 762, 504],
];

export const trainedOnTweets: Matrix = [
  [726, 373, 68],
  [238, 1158, 272],
  [41, 311, 935],
];

export const total = (m: Matrix) => m.flat().reduce((a, b) => a + b, 0);
export const accuracy = (m: Matrix) => (m[0][0] + m[1][1] + m[2][2]) / total(m);
export const predicted = (m: Matrix, lane: 0 | 1 | 2) => m[0][lane] + m[1][lane] + m[2][lane];
export const percent = (x: number) => `${(x * 100).toFixed(1)}%`;
