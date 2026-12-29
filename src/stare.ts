// Metody, których nie mają przeglądarki w telewizorach sprzed 2023. Vite przerabia składnię, ale nie dopisuje metod.
if (!Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren = function (...e) { this.textContent = ""; this.append(...e); };
}
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, "at", { configurable: true, writable: true, value(this: unknown[], i: number) { return this[i < 0 ? this.length + i : i]; } });
}
export {};
