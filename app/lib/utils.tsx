import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/**
 * Adds thousands separators to the integer part of a number.
 * Accepts numbers, numeric strings, and BigInts. Signs, decimals,
 * and scientific notation are preserved/expanded correctly.
 */
export function addCommas(value: unknown) {
    let s = String(value);

    // Normalize scientific notation so grouping is deterministic
    const exp = /^([+-]?)(\d*)(?:\.(\d+))?[eE]([+-]?\d+)$/.exec(s);
    if (exp) {
        const [, sign, intDigits = "0", fracDigits = "", expDigits] = exp;
        const e = Number(expDigits);
        if (Math.abs(e) > 1e5) return s; // guard against huge allocations
        const digits = (intDigits || "0") + fracDigits;
        const point = intDigits.length + e;
        s =
            sign +
            (point <= 0
                ? "0." + "0".repeat(-point) + digits
                : point >= digits.length
                  ? digits + "0".repeat(point - digits.length)
                  : digits.slice(0, point) + "." + digits.slice(point));
    }

    // Separate sign, integer part, and the rest (decimal point + fraction)
    const sign = s[0] === "-" || s[0] === "+" ? s[0] : "";
    const body = sign ? s.slice(1) : s;
    const dot = body.indexOf(".");
    const intPart = dot === -1 ? body : body.slice(0, dot);
    // everything after the dot (if present) stays the same
    const rest = dot === -1 ? "" : body.slice(dot);

    const len = intPart.length;
    if (len <= 3) return sign + intPart + rest;

    // Group from the right: first chunk absorbs len % 3 digits
    const chunks = [intPart.slice(0, len % 3 || 3)];
    for (let i = len % 3 || 3; i < len; i += 3) {
        chunks.push(intPart.slice(i, i + 3));
    }
    return sign + chunks.join(",") + rest;
}
