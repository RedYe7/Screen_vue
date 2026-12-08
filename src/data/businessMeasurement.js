// Two synthetic input rows per medium, in the same column order as the preview.
const exampleBatches = [
  [[1, 2, 3, 4], [2, 1, 0, 1]],
  [[2, 1, 4, 3], [1, 0, 2, 1]],
  [[3, 4, 1, 2], [0, 2, 1, 1]],
  [[4, 3, 2, 1], [1, 1, 2, 0]]
];
export function businessQuantityPreview() {
  return exampleBatches.map(batches =>
    batches[0].map((_, column) => batches.reduce((sum, row) => sum + row[column], 0))
  );
}
