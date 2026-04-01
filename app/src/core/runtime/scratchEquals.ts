/**
 * Scratch 风格相等：数字与数字字符串可匹配（如 回答 "123" 与 数字 123）。
 * 避免 `""` 与 `0` 被误判为相等（不采用裸 `==`）。
 */
export function scratchLikeEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  const sa = String(a);
  const sb = String(b);
  if (sa === sb) return true;
  const ta = sa.trim();
  const tb = sb.trim();
  if (ta === "" || tb === "") return false;
  const na = Number(a);
  const nb = Number(b);
  if (Number.isFinite(na) && Number.isFinite(nb)) {
    return na === nb;
  }
  return false;
}
