/** Klucz do limitu zakładania pokoi. Jedno łącze IPv6 ma całe /64 adresów, więc liczy się prefiks, a nie pojedynczy adres. */
export function kluczLimitu(ip: string | null): string {
  if (!ip) return "nieznany";
  if (!ip.includes(":") || ip.includes(".")) return ip; // IPv4, także zapisane jako ::ffff:1.2.3.4
  const [lewa, prawa] = ip.toLowerCase().split("::");
  const l = lewa ? lewa.split(":") : [];
  const p = prawa ? prawa.split(":") : [];
  const pelny = prawa === undefined ? l : [...l, ...Array<string>(Math.max(0, 8 - l.length - p.length)).fill("0"), ...p];
  return pelny.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
