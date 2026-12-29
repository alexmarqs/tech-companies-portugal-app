import { describe, expect, it } from "vitest";
import {
  isEmailAtCompanyDomain,
  isFreeEmailDomain,
  toCompanyDomain,
  toEmailDomain,
} from "./company-domain";

describe("toCompanyDomain", () => {
  it("lowercases and drops www", () => {
    expect(toCompanyDomain("https://WWW.Acme.pt/careers?x=1")).toBe("acme.pt");
    expect(toCompanyDomain(" http://acme.pt ")).toBe("acme.pt");
  });

  it("keeps other subdomains", () => {
    expect(toCompanyDomain("https://pt.acme.com")).toBe("pt.acme.com");
  });

  it("rejects non-http URLs and bare words", () => {
    expect(toCompanyDomain("ftp://acme.pt")).toBeNull();
    expect(toCompanyDomain("acme.pt")).toBeNull();
    expect(toCompanyDomain("https://localhost")).toBeNull();
    expect(toCompanyDomain("")).toBeNull();
  });
});

describe("toEmailDomain", () => {
  it("returns the lowercased domain", () => {
    expect(toEmailDomain("Ana@Acme.PT")).toBe("acme.pt");
  });

  it("rejects malformed addresses", () => {
    expect(toEmailDomain("@acme.pt")).toBeNull();
    expect(toEmailDomain("ana")).toBeNull();
    expect(toEmailDomain("ana@localhost")).toBeNull();
  });
});

describe("isFreeEmailDomain", () => {
  it("knows webmail providers", () => {
    expect(isFreeEmailDomain("gmail.com")).toBe(true);
    expect(isFreeEmailDomain("SAPO.pt")).toBe(true);
    expect(isFreeEmailDomain("acme.pt")).toBe(false);
  });
});

describe("isEmailAtCompanyDomain", () => {
  it("matches the website domain and its subdomains", () => {
    expect(isEmailAtCompanyDomain("ana@acme.pt", "https://www.acme.pt")).toBe(
      true,
    );
    expect(isEmailAtCompanyDomain("ana@pt.acme.com", "https://acme.com")).toBe(
      true,
    );
  });

  it("does not match another domain or a lookalike", () => {
    expect(isEmailAtCompanyDomain("ana@acme.com", "https://acme.pt")).toBe(
      false,
    );
    expect(isEmailAtCompanyDomain("ana@notacme.pt", "https://acme.pt")).toBe(
      false,
    );
  });

  it("never matches webmail", () => {
    expect(isEmailAtCompanyDomain("ana@gmail.com", "https://gmail.com")).toBe(
      false,
    );
  });
});
