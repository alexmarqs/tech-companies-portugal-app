"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { normalizeText, toFilterSlug } from "@tech-companies-portugal/core";
import { Check, Search, X } from "lucide-react";
import { useId, useMemo, useState } from "react";

type ChipMultiSelectProps = {
  /** Labels the group; also the search input's accessible name. */
  label: string;
  /** Stored values (README names, emoji included). */
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  max: number;
  /** When set, lets submitters add a new value using the search box. */
  suggestionLabel?: string;
  invalid?: boolean;
  /** Id of the element describing the field (help text or error). */
  describedBy?: string;
  /** Id for the search input, so a `<label htmlFor>` can point at it. */
  id?: string;
};

const SEARCH_THRESHOLD = 12;

/**
 * Toggle chips with a filter box: every option is a button with
 * `aria-pressed`, so it works with keyboard and screen readers without a
 * popover. Shows names without emoji, but stores the original values.
 */
export const ChipMultiSelect = ({
  label,
  options,
  value,
  onChange,
  max,
  suggestionLabel,
  invalid,
  describedBy,
  id,
}: ChipMultiSelectProps) => {
  const generatedId = useId();
  const searchId = id ?? `${generatedId}-search`;
  const [query, setQuery] = useState("");

  const isFull = value.length >= max;
  const querySlug = toFilterSlug(query);
  const knownOption = querySlug
    ? options.find((option) => toFilterSlug(option) === querySlug)
    : undefined;
  const typedOption = query.trim().replace(/\s+/g, " ");
  const canAdd =
    !isFull &&
    querySlug &&
    typedOption.length <= 80 &&
    !value.some((option) => toFilterSlug(option) === querySlug);

  const addTypedOption = () => {
    if (!canAdd) return;
    onChange([...value, knownOption ?? typedOption]);
    setQuery("");
  };

  const visibleOptions = useMemo(() => {
    const term = normalizeText(query).toLowerCase();
    if (!term) return options;
    return options.filter((option) =>
      normalizeText(option).toLowerCase().includes(term),
    );
  }, [options, query]);

  const toggle = (option: string) => {
    if (value.includes(option)) {
      onChange(value.filter((selected) => selected !== option));
    } else if (!isFull) {
      onChange([...value, option]);
    }
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-md border bg-background p-3",
        invalid ? "border-destructive" : "border-input",
      )}
    >
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={`Selected ${label}`}>
          {value.map((selected) => (
            <li key={selected}>
              <button
                type="button"
                onClick={() => toggle(selected)}
                className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label={`Remove ${normalizeText(selected)}`}
              >
                {normalizeText(selected)}
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {(suggestionLabel || options.length > SEARCH_THRESHOLD) && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (
                suggestionLabel &&
                event.key === "Enter" &&
                !event.nativeEvent.isComposing &&
                typedOption
              ) {
                event.preventDefault();
                addTypedOption();
              }
            }}
            placeholder={
              suggestionLabel
                ? `Find or type a ${suggestionLabel}`
                : `Search ${label.toLowerCase()}`
            }
            aria-label={
              suggestionLabel
                ? `Find or type a ${suggestionLabel}`
                : `Search ${label.toLowerCase()}`
            }
            aria-describedby={describedBy}
            autoComplete="off"
            className="h-9 pl-8"
          />
        </div>
      )}

      {suggestionLabel && typedOption && !knownOption && (
        <button
          type="button"
          disabled={!canAdd}
          onClick={addTypedOption}
          className="self-start rounded-md border px-2.5 py-1.5 text-sm font-medium hover:bg-accent disabled:opacity-40"
        >
          Suggest “{typedOption}”
        </button>
      )}

      <fieldset
        aria-label={label}
        aria-describedby={describedBy}
        className="m-0 flex max-h-48 min-w-0 flex-wrap gap-1.5 overflow-y-auto border-0 p-0"
      >
        {visibleOptions.length === 0 ? (
          <p className="px-1 text-xs text-muted-foreground">No matches.</p>
        ) : (
          visibleOptions.map((option) => {
            const isSelected = value.includes(option);
            return (
              <button
                key={option}
                type="button"
                aria-pressed={isSelected}
                disabled={!isSelected && isFull}
                onClick={() => toggle(option)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40",
                  isSelected
                    ? "border-primary/40 bg-accent text-primary"
                    : "border-border/70 text-foreground/75 hover:border-primary/25 hover:bg-accent hover:text-primary",
                )}
              >
                {isSelected && <Check className="size-3" aria-hidden />}
                {normalizeText(option)}
              </button>
            );
          })
        )}
      </fieldset>

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {value.length}/{max} selected
        {isFull ? " · remove one to pick another" : ""}
      </p>
    </div>
  );
};
