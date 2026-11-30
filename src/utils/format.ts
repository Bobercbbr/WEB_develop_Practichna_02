const uahFormatter = new Intl.NumberFormat('uk-UA', {
  maximumFractionDigits: 2,
});

/** Форматує суму у гривнях із пробілом як розділювачем тисяч. */
export function formatUah(amount: number): string {
  const formatted = uahFormatter.format(amount).replace(/\u00A0/g, ' ');
  return `${formatted} грн`;
}
