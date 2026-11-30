// @vitest-environment node
import { describe, expect, test } from "vitest";
import { visitorKind } from "@/features/visits/kind";

describe("visitorKind", () => {
  test("maps ADMIN role to ADMIN", () => {
    expect(visitorKind("ADMIN")).toBe("ADMIN");
  });

  test("maps USER role to USER", () => {
    expect(visitorKind("USER")).toBe("USER");
  });

  test("maps null (guest) to GUEST", () => {
    expect(visitorKind(null)).toBe("GUEST");
  });
});
