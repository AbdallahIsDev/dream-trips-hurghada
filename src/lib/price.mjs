/**
 * parsePriceEUR(value) -> number | undefined
 *
 * Extracts a EUR price from a client price string ("€25", "110 € per
 * person", "1.200,50") or passes a finite positive number through.
 * Separators: when both '.' and ',' appear the last one is the decimal
 * separator. A lone ',' in exact thousands groups (1,200) is thousands,
 * otherwise decimal (25,50). A lone '.' with exactly 3 trailing digits
 * and a 1-3 digit integer part is EU thousands (1.200 = 1200); 1-2
 * trailing digits (or any other length) is decimal. Multiple dots are
 * thousands when every group after the first has 3 digits and the last
 * group has 3 digits, otherwise the last dot is decimal. Spaces
 * (incl. NBSP/thin) act as thousand separators inside the number.
 * Returns undefined for null/undefined/non-number strings, no digits,
 * or a result that is not finite and > 0.
 */
export function parsePriceEUR(value) {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? value : undefined;
  if (typeof value !== "string") return undefined;

  const s = value.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, " ");
  const m = s.match(/\d(?:[\d., ]*\d)?/);
  if (!m) return undefined;
  const token = m[0].replace(/ /g, "");
  if (!/\d/.test(token)) return undefined;

  const hasDot = token.includes(".");
  const hasComma = token.includes(",");
  let normalized;

  if (hasDot && hasComma) {
    const decIdx = Math.max(token.lastIndexOf("."), token.lastIndexOf(","));
    const intPart = token.slice(0, decIdx).replace(/[.,]/g, "");
    const decPart = token.slice(decIdx + 1).replace(/[.,]/g, "");
    normalized = decPart ? `${intPart}.${decPart}` : intPart;
  } else if (hasComma) {
    if (/^\d{1,3}(,\d{3})+$/.test(token)) {
      normalized = token.replace(/,/g, "");
    } else {
      const decIdx = token.lastIndexOf(",");
      const intPart = token.slice(0, decIdx).replace(/,/g, "");
      const decPart = token.slice(decIdx + 1);
      normalized = `${intPart}.${decPart}`;
    }
  } else if (hasDot) {
    if (token.indexOf(".") !== token.lastIndexOf(".")) {
      const groups = token.split(".");
      const last = groups[groups.length - 1];
      const restOk = groups.slice(1).every((g) => g.length === 3);
      if (last.length === 3 && restOk) {
        normalized = groups.join("");
      } else {
        normalized = groups.slice(0, -1).join("") + "." + last;
      }
    } else {
      const [intPart, decPart] = token.split(".");
      if (decPart.length === 3 && intPart.length >= 1 && intPart.length <= 3) {
        normalized = intPart + decPart;
      } else {
        normalized = token;
      }
    }
  } else {
    normalized = token;
  }

  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}
