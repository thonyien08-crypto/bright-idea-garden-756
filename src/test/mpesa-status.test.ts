import { describe, expect, it } from "vitest";
import { isProcessingQuery } from "../lib/mpesa.server";

describe("M-PESA query status", () => {
  it("keeps result code 4999 pending", () => {
    expect(isProcessingQuery({ code: 4999, desc: "The transaction is still under processing." })).toBe(true);
  });

  it("recognises Safaricom's processing message even with another code", () => {
    expect(isProcessingQuery({ code: 1037, desc: "The transaction is still under processing" })).toBe(true);
  });

  it("does not treat a cancelled payment as pending", () => {
    expect(isProcessingQuery({ code: 1032, desc: "Request cancelled by user" })).toBe(false);
  });
});
