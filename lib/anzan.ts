export function generateNumbers(count: number, digits: number, rng = Math.random): number[] {
  const min = digits === 1 ? 1 : 10 ** (digits - 1);
  const max = 10 ** digits - 1;
  return Array.from({ length: count }, () => Math.floor(rng() * (max - min + 1)) + min);
}
export const sum = (nums: number[]) => nums.reduce((a, b) => a + b, 0);
export const isCorrect = (nums: number[], answer: number) => sum(nums) === answer;
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));