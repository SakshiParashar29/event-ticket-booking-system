
import { describe, it, expect } from "vitest";
import { isValidTicketCount } from "./booking-rules.js";

describe("isValidTicketCount", () => {

  it("should accept a positive integer", () => {
    expect(isValidTicketCount(1)).toBe(true);
    expect(isValidTicketCount(2)).toBe(true);
    expect(isValidTicketCount(100)).toBe(true);
  });

  it("should reject zero", () => {
    expect(isValidTicketCount(0)).toBe(false);
  });

  it("should reject negative numbers", () => {
    expect(isValidTicketCount(-1)).toBe(false);
  });

  it("should reject decimal numbers", () => {
    expect(isValidTicketCount(1.5)).toBe(false);
  });

  it("should reject non-number inputs", () => {
    expect(isValidTicketCount("2")).toBe(false);
    expect(isValidTicketCount(null)).toBe(false);
    expect(isValidTicketCount(undefined)).toBe(false);
  });

  it("should reject NaN and Infinity", () => {
    expect(isValidTicketCount(NaN)).toBe(false);
    expect(isValidTicketCount(Infinity)).toBe(false);
  });

});
