// Present narrow tables as labelled fields while keeping the original cells and controls.
const observers = new WeakMap();

function labelCells(table) {
  const headings = Array.from(table.tHead?.rows[0]?.cells || [], cell => cell.textContent.trim());
  for (const body of table.tBodies) {
    for (const row of body.rows) {
      let column = 0;
      for (const cell of row.cells) {
        if (cell.colSpan === 1) cell.dataset.field = headings[column] || "";
        column += cell.colSpan;
      }
    }
  }
}

export const tableLayout = {
  mounted(table) {
    const columns = table.tHead?.rows[0]?.cells.length || 1;
    const resize = new ResizeObserver(([entry]) => {
      table.classList.toggle("stacked-table", columns > 12 || entry.contentRect.width < columns * 94);
    });
    const rows = new MutationObserver(() => labelCells(table));
    rows.observe(table, { childList: true, subtree: true, characterData: true });
    labelCells(table);
    resize.observe(table);
    observers.set(table, { resize, rows });
  },
  unmounted(table) {
    const observersForTable = observers.get(table);
    observersForTable?.resize.disconnect();
    observersForTable?.rows.disconnect();
    observers.delete(table);
  }
};
