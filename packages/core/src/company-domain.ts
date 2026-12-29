/**
 * The domain rule shared by submissions (duplicate checks), claims (email
 * auto-approval) and listing edits (the website stays on its domain).
 * Pure: no I/O.
 */

/**
 * The host of a company's website, lowercased, without a leading `www.`.
 * Null when the value is not an http(s) URL. No public-suffix handling:
 * `acme.pt` and `pt.acme.com` are different domains.
 */
export const toCompanyDomain = (url: string): string | null => {
  try {
    const { protocol, hostname } = new URL(url.trim());
    if (protocol !== "http:" && protocol !== "https:") return null;
    const host = hostname
      .toLowerCase()
      .replace(/^www\./, "")
      .replace(/\.$/, "");
    return host.includes(".") ? host : null;
  } catch {
    return null;
  }
};

/** The part after `@`, lowercased; null for something that is not an email. */
export const toEmailDomain = (email: string): string | null => {
  const at = email.trim().lastIndexOf("@");
  if (at < 1) return null;
  const domain = email
    .trim()
    .slice(at + 1)
    .toLowerCase();
  return domain.includes(".") ? domain : null;
};

/** Webmail providers: an address there never proves you work somewhere. */
const FREE_EMAIL_DOMAINS = new Set([
  "aol.com",
  "gmail.com",
  "googlemail.com",
  "gmx.com",
  "gmx.net",
  "hey.com",
  "hotmail.com",
  "hotmail.pt",
  "icloud.com",
  "live.com",
  "live.com.pt",
  "mac.com",
  "me.com",
  "msn.com",
  "outlook.com",
  "outlook.pt",
  "pm.me",
  "proton.me",
  "protonmail.com",
  "sapo.pt",
  "tutanota.com",
  "users.noreply.github.com",
  "yahoo.com",
  "yahoo.com.br",
  "yandex.com",
  "zoho.com",
]);

export const isFreeEmailDomain = (domain: string) =>
  FREE_EMAIL_DOMAINS.has(domain.toLowerCase());

/**
 * True when `email` is a work address at the company's website domain, or a
 * subdomain of it (`ana@pt.acme.com` for `acme.com`). Webmail never matches,
 * even for a company whose website is `gmail.com`.
 */
export const isEmailAtCompanyDomain = (
  email: string,
  websiteUrl: string,
): boolean => {
  const emailDomain = toEmailDomain(email);
  const companyDomain = toCompanyDomain(websiteUrl);

  if (!emailDomain || !companyDomain || isFreeEmailDomain(emailDomain)) {
    return false;
  }

  return (
    emailDomain === companyDomain || emailDomain.endsWith(`.${companyDomain}`)
  );
};
