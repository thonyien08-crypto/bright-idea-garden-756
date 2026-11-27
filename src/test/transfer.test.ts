import { describe, it, expect } from "vitest";
import { quote } from "../lib/transfer";
describe("quote", () => {
  it("adds the KSh 50 fee to the amount sent", () => {
    expect(quote(5000, "SSP").total).toBe(5050);
  });
  it("charges nothing when no amount is entered", () => {
    expect(quote(0, "SSP").total).toBe(0);
  });
});
