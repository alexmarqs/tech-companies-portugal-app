import { SettingsTab } from "@tech-companies-portugal/core";
import { parseAsFloat, parseAsString, parseAsStringEnum } from "nuqs/server";

export { SettingsTab };

const defaultSearchParams = {
  query: "",
  category: "",
  location: "",
  page: 1,
};

export const COMPANY_SORTS = ["default", "newest"] as const;
export type CompanySort = (typeof COMPANY_SORTS)[number];

export const LABELS_FILTER: Record<string, string> = {
  query: "Search",
  category: "Category",
  location: "Location",
};

const defaultSettings = {
  tab: SettingsTab.COMPANIES,
};

// can be used in the client as well
export const searchParamsQueryStateKeys = {
  query: parseAsString.withDefault(defaultSearchParams.query),
  category: parseAsString.withDefault(defaultSearchParams.category),
  location: parseAsString.withDefault(defaultSearchParams.location),
  page: parseAsFloat.withDefault(defaultSearchParams.page),
  sort: parseAsStringEnum([...COMPANY_SORTS]).withDefault("default"),
};

// query state keys for the settings page
export const settingsQueryStateKeys = {
  tab: parseAsStringEnum<SettingsTab>(Object.values(SettingsTab)).withDefault(
    defaultSettings.tab,
  ),
};

/** Tabs of one company's editor (`/settings/companies/[slug]?tab=`). */
export enum CompanyEditorTab {
  LISTING = "listing",
  TEAM = "team",
  FEATURED = "featured",
}

export const companyEditorQueryStateKeys = {
  tab: parseAsStringEnum<CompanyEditorTab>(
    Object.values(CompanyEditorTab),
  ).withDefault(CompanyEditorTab.LISTING),
};
