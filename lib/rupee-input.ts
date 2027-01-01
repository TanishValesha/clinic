/*
 * Amounts that are being typed are kept as plain text, such as "2500" or
 * "2500.", and shown with Indian commas.
 */

/** Keeps what belongs in an amount. Paise are only for dues that have them. */
export function cleanAmount(text: string, allowPaise: boolean) {
  const [whole, ...decimals] = text.replace(/[^\d.]/g, "").split(".");
  const rupees = whole.replace(/^0+(?=\d)/, "").slice(0, 8);

  // "2500.00" that is pasted is still 2500
  if (!allowPaise || decimals.length === 0) return rupees;
  return `${rupees || "0"}.${decimals.join("").slice(0, 2)}`;
}

/** "125180" becomes "1,25,180". */
export function withCommas(amount: string) {
  const [whole, decimals] = amount.split(".");
  const grouped = whole && Number(whole).toLocaleString("en-IN");

  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
}

/** An amount in rupees as text for a field, without commas. */
export const toAmount = (rupees: number) =>
  Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);

/** What is left of a total, exact to the paisa. */
export const subtract = (total: number, part: number) =>
  (Math.round(total * 100) - Math.round(part * 100)) / 100;

/** Where the cursor goes, so that the same characters stay behind it. */
export function cursorPosition(shown: string, behind: number) {
  let position = shown.length;

  for (let left = behind; position > 0 && left > 0; position--) {
    if (shown[position - 1] !== ",") left--;
  }

  // Before a comma, so that Backspace reaches the digit
  return shown[position - 1] === "," ? position - 1 : position;
}

/** The other part of a split payment, when one is typed. */
export function splitAmount(typed: string, total: number) {
  if (typed === "") return { typed: "", other: "" };

  const part = Math.min(Number(typed), total);
  return {
    typed: part < Number(typed) ? toAmount(part) : typed,
    other: toAmount(subtract(total, part)),
  };
}

/** The amounts on the quick buttons. */
export function quickAmounts(pending: number) {
  const half = Math.round(pending / 2);

  return [
    { name: "Full", amount: pending },
    { name: "Half", amount: half },
    { name: "₹500", amount: 500 },
    { name: "₹1,000", amount: 1000 },
    { name: "₹2,000", amount: 2000 },
  ].filter(
    ({ name, amount }) => name === "Full" || (amount > 0 && amount < pending)
  );
}
