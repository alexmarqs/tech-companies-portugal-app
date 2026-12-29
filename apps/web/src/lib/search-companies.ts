import {
  type Company,
  getCategoryList,
  normalizeText,
} from "@tech-companies-portugal/core";

/** Lowercase, without accents or emoji: "Azeméis" and "azemeis" are equal. */
const fold = (text: string) =>
  normalizeText(text).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const isWordCharacter = (character: string | undefined) =>
  !!character && /[\p{L}\p{N}]/u.test(character);

/**
 * Whether a word of the text starts with the term: "loba" is in "Loba, Lda"
 * and not in "global". A term that opens with a symbol (".net") counts
 * wherever it appears.
 */
const hasWordStartingWith = (text: string, term: string) => {
  let index = text.indexOf(term);
  while (index !== -1) {
    if (!isWordCharacter(text[index - 1]) || !isWordCharacter(term[0])) {
      return true;
    }
    index = text.indexOf(term, index + 1);
  }
  return false;
};

/** "OutSystems" also reads as "Out Systems", so "systems" finds it. */
const splitCapitals = (name: string) =>
  name.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2");

/** Best first; the companies of one rank keep the order they came in. */
const RANK = { name: 0, nameStart: 1, nameWords: 2, otherText: 3 };

const rankCompany = (company: Company, query: string, terms: string[]) => {
  const name = fold(company.name);

  if (name === query) return RANK.name;
  if (name.startsWith(query)) return RANK.nameStart;

  const nameWords = `${name} ${fold(splitCapitals(company.name))}`;
  if (terms.every((term) => hasWordStartingWith(nameWords, term))) {
    return RANK.nameWords;
  }

  const allWords = [
    nameWords,
    company.description,
    ...getCategoryList(company.categories),
    ...company.locations,
  ];
  const text = fold(allWords.join(" "));

  return terms.every((term) => hasWordStartingWith(text, term))
    ? RANK.otherText
    : null;
};

/**
 * The companies that match every word of the query, in any order, best match
 * first. A word matches the start of a word in the name, description,
 * categories or cities, so "loba" does not find "Global". Only when that finds
 * nothing does any part of a name count ("pilot" finds epilot).
 */
export const searchCompanies = (
  companies: Company[],
  query: string,
): Company[] => {
  const foldedQuery = fold(query);
  // A lone "&" or "-" is not something to look for.
  const terms = foldedQuery
    .split(" ")
    .filter((term) => /[\p{L}\p{N}]/u.test(term));
  if (terms.length === 0) return companies;

  const matches = companies
    .flatMap((company) => {
      const rank = rankCompany(company, foldedQuery, terms);
      return rank === null ? [] : [{ company, rank }];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ company }) => company);
  if (matches.length > 0) return matches;

  return companies.filter((company) => {
    const name = fold(company.name);
    return terms.every((term) => name.includes(term));
  });
};
