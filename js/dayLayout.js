// Decides where one person's blocks go if their own events overlap.
//
// The day is cut wherever something starts or ends. In each piece, everything
// happening shares the width equally, so a block narrows only while others overlap it.
//
// items: [{ start, end }]
export function layoutDay(items) {
  const cuts = [...new Set(items.flatMap((item) => [item.start, item.end]))].sort((a, b) => a - b);
  const pieces = [];

  for (let i = 0; i < cuts.length - 1; i++) {
    const start = cuts[i];
    const end = cuts[i + 1];
    const active = items
      .filter((item) => item.start <= start && item.end >= end)
      .sort((a, b) => a.start - b.start);

    active.forEach((item, position) => {
      pieces.push({
        item,
        start,
        end,
        left: position / active.length,
        width: 1 / active.length,
        isFirst: start === item.start,
        isLast: end === item.end,
        hasLabel: false,
      });
    });
  }

  // Put each block's text in its roomiest piece.
  for (const item of items) {
    const own = pieces.filter((piece) => piece.item === item);
    const area = (piece) => (piece.end - piece.start) * piece.width;
    const roomiest = own.reduce((best, piece) => (area(piece) > area(best) ? piece : best), own[0]);
    if (roomiest) roomiest.hasLabel = true;
  }
  return pieces;
}
