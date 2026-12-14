import { generateNumbers, sum, isCorrect, clamp } from "@/lib/anzan";

test("generates the requested count", () => {
  expect(generateNumbers(5, 1)).toHaveLength(5);
});

test("2-digit numbers stay in 10-99", () => {
  generateNumbers(50, 2).forEach((n) => {
    expect(n).toBeGreaterThanOrEqual(10);
    expect(n).toBeLessThanOrEqual(99);
  });
});

test("sum adds numbers", () => {
  expect(sum([3, 4, 5])).toBe(12);
});

test("isCorrect judges answers", () => {
  expect(isCorrect([1, 2], 3)).toBe(true);
  expect(isCorrect([1, 2], 4)).toBe(false);
});

test("clamp limits values", () => {
  expect(clamp(99, 2, 15)).toBe(15);
  expect(clamp(-5, 2, 15)).toBe(2);
});