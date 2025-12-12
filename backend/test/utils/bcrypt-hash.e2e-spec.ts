import * as bcrypt from "bcryptjs";

describe("Bcrypt Hash Test", () => {
  const testPassword = "testPassword123";
  const saltRounds = 10;

  it("should hash a password successfully", async () => {
    const password = "123qwe";
    const hashedPassword = await bcrypt.hash(password, saltRounds); 

    console.log("Password:", password);
    console.log("Hashed Password:", hashedPassword);

    expect(hashedPassword).toBeDefined();
    expect(typeof hashedPassword).toBe("string");
    expect(hashedPassword.length).toBeGreaterThan(0);
    expect(hashedPassword).not.toBe(password);
    expect(hashedPassword.startsWith("$2")).toBe(true); // bcrypt hash starts with $2
  });

  it("should produce different hashes for the same password", async () => {
    const hash1 = await bcrypt.hash(testPassword, saltRounds);
    const hash2 = await bcrypt.hash(testPassword, saltRounds);

    expect(hash1).not.toBe(hash2); // Different salts should produce different hashes
  });

  it("should verify password against hash correctly", async () => {
    const hashedPassword = await bcrypt.hash(testPassword, saltRounds);
    const isValid = await bcrypt.compare(testPassword, hashedPassword);

    expect(isValid).toBe(true);
  });

  it("should reject incorrect password", async () => {
    const hashedPassword = await bcrypt.hash(testPassword, saltRounds);
    const wrongPassword = "wrongPassword123";
    const isValid = await bcrypt.compare(wrongPassword, hashedPassword);

    expect(isValid).toBe(false);
  });

  it("should hash password with salt rounds 10", async () => {
    const hashedPassword = await bcrypt.hash(testPassword, 10);

    expect(hashedPassword).toBeDefined();
    // Verify it's a valid bcrypt hash
    const isValid = await bcrypt.compare(testPassword, hashedPassword);
    expect(isValid).toBe(true);
  });

  it("should handle empty password", async () => {
    const emptyPassword = "";
    const hashedPassword = await bcrypt.hash(emptyPassword, saltRounds);

    expect(hashedPassword).toBeDefined();
    const isValid = await bcrypt.compare(emptyPassword, hashedPassword);
    expect(isValid).toBe(true);
  });

  it("should handle special characters in password", async () => {
    const specialPassword = "P@ssw0rd!#$%^&*()";
    const hashedPassword = await bcrypt.hash(specialPassword, saltRounds);

    expect(hashedPassword).toBeDefined();
    const isValid = await bcrypt.compare(specialPassword, hashedPassword);
    expect(isValid).toBe(true);
  });
});

