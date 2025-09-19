/**
 * Random một số nguyên trong khoảng [min, max]
 * @param min - giá trị nhỏ nhất
 * @param max - giá trị lớn nhất
 * @returns số nguyên random trong khoảng
 */
export function randomInt(min: number, max: number): number {
  if (min > max) {
    throw new Error("min phải nhỏ hơn hoặc bằng max");
  }
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Random một số trong khoảng [min, max] theo bước step
 * Ví dụ: min=400000, max=650000, step=10000
 * sẽ random các số 400000, 410000, 420000, ...
 */
export function randomStep(min: number, max: number, step: number): number {
  if (min > max) {
    throw new Error("min phải nhỏ hơn hoặc bằng max");
  }
  if (step <= 0) {
    throw new Error("step phải > 0");
  }

  const range = Math.floor((max - min) / step);
  const randomIndex = Math.floor(Math.random() * (range + 1));
  return min + randomIndex * step;
}
