import { describe, expect, test } from "bun:test";
import { extractCurrencyPrices, getPriceSignal } from "./watch-rules.ts";

describe("background watch price signals", () => {
  test("reads grouped prices in the selected currency", () => {
    expect(extractCurrencyPrices("Now only $1,299.99", "USD")).toEqual([1299.99]);
    expect(extractCurrencyPrices("₹ 45,000 today", "INR")).toEqual([45000]);
  });

  test("does not mistake another currency for the selected one", () => {
    expect(extractCurrencyPrices("€49.99", "USD")).toEqual([]);
  });

  test("signals only when an observed amount reaches the target", () => {
    expect(getPriceSignal(["Current price $89.00"], "USD", 90).state).toBe("below");
    expect(getPriceSignal(["Current price $99.00"], "USD", 90).state).toBe("above");
    expect(getPriceSignal(["Price not listed"], "USD", 90).state).toBe("unknown");
  });
});