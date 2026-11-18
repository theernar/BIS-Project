/** Full years between a YYYY-MM-DD birth date and `now`. */
export function ageFrom(birth: string, now = new Date()): number {
  const [y, m, d] = birth.split("-").map(Number);
  if (!y || !m || !d) return 0;
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return Math.max(0, age);
}
