// Body measurements in centimetres, supplied by the studio. A category without rows shows no size guide.
// Example: sweaters: { columns: ['Chest', 'Length', 'Sleeve'], rows: [['Small', 92, 58, 56]] }
const guides = {
  sweaters: { columns: ['Chest', 'Length', 'Sleeve'], rows: [] },
  hats: { columns: ['Head'], rows: [] },
};

export function sizeGuideFor(category) {
  const guide = guides[category];
  return guide?.rows.length ? guide : null;
}
