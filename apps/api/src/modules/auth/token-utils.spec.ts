import { createOpaqueToken, hashOpaqueToken, minutesFromNow } from "./token-utils";

describe("token-utils", () => {
  it("creates opaque tokens with deterministic hashes", () => {
    const token = createOpaqueToken();
    expect(token).toHaveLength(43);
    expect(hashOpaqueToken(token)).toBe(hashOpaqueToken(token));
    expect(hashOpaqueToken(token)).not.toBe(token);
  });

  it("creates future expiration dates", () => {
    expect(minutesFromNow(5).getTime()).toBeGreaterThan(Date.now());
  });
});
