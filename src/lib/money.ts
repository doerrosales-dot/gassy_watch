/** Philippine peso formatting for workshop amounts. */
export function formatPeso(amount: number) {
  const value = Number.isFinite(amount) ? amount : 0;
  return `₱${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
