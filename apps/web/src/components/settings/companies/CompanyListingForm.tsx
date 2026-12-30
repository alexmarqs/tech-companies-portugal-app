"use client";

import { ChipMultiSelect } from "@/components/companies/ChipMultiSelect";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateCompany } from "@/hooks/company-members";
import type { CompanyForEditing, EditableCompany } from "@/lib/api/companies";
import { ApiError } from "@/lib/api/internal-client";
import {
  type ListingFormValues,
  getListingChanges,
  getWebsiteError,
  toListingFormValues,
} from "@/lib/company-members";
import {
  DESCRIPTION_MAX_LENGTH,
  type FieldErrors,
  MAX_CATEGORIES,
  MAX_LOCATIONS,
  toFieldErrors,
} from "@/lib/company-submissions";
import { PUBLIC_CONTACT_EMAIL } from "@/lib/utils";
import { toCompanyDomain } from "@tech-companies-portugal/core";
import { Loader2, Lock } from "lucide-react";
import { type SubmitEvent, useState } from "react";
import { toast } from "sonner";

type UrlField = "careersUrl" | "githubUrl" | "instagramUrl" | "facebookUrl";

const URL_FIELDS: { field: UrlField; label: string; placeholder: string }[] = [
  {
    field: "careersUrl",
    label: "Careers page",
    placeholder: "acme.pt/careers",
  },
  { field: "githubUrl", label: "GitHub", placeholder: "github.com/acme" },
  {
    field: "instagramUrl",
    label: "Instagram",
    placeholder: "instagram.com/acme",
  },
  { field: "facebookUrl", label: "Facebook", placeholder: "facebook.com/acme" },
];

const inputId = (field: keyof ListingFormValues) => `listing-${field}`;
const errorId = (field: keyof ListingFormValues) => `listing-${field}-error`;

export const CompanyListingForm = ({
  company,
  options,
}: {
  company: EditableCompany;
  options: CompanyForEditing["options"];
}) => {
  const [values, setValues] = useState(() => toListingFormValues(company));
  // What the form was filled from. Not `company`: a logo or cover save brings
  // in teammates' edits, and untouched fields would then count as changed.
  const [initial, setInitial] = useState(values);
  const [errors, setErrors] = useState<FieldErrors>({});

  const changes = getListingChanges(initial, values);
  const hasChanges = Object.keys(changes).length > 0;

  const fillFrom = (source: EditableCompany) => {
    const next = toListingFormValues(source);
    setInitial(next);
    setValues(next);
  };

  const { mutate: updateCompany, isPending } = useUpdateCompany({
    onSuccess: (updated) => {
      // Show what was stored (e.g. https:// added to typed URLs).
      fillFrom(updated);
      toast.success("Saved — live on the site now");
    },
    onError: (error) => {
      const fieldErrors =
        error instanceof ApiError ? toFieldErrors(error.details) : {};
      const { form, ...rest } = fieldErrors;

      if (Object.keys(rest).length > 0) {
        setErrors(rest);
        return;
      }

      toast.error(form ?? error.message);
    },
  });

  const update = <K extends keyof ListingFormValues>(
    field: K,
    value: ListingFormValues[K],
  ) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const clientErrors: FieldErrors = {};
    const websiteError = getWebsiteError(company.websiteUrl, values.websiteUrl);
    if (websiteError) clientErrors.websiteUrl = websiteError;
    if (!values.description.trim()) {
      clientErrors.description = "Add a short description.";
    }
    if (values.categories.length === 0) {
      clientErrors.categories = "Pick at least one category.";
    }
    if (values.locations.length === 0) {
      clientErrors.locations = "Pick at least one city.";
    }
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    if (!hasChanges) return;
    updateCompany({ slug: company.slug, data: changes });
  };

  const fieldProps = (field: keyof ListingFormValues) => ({
    id: inputId(field),
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? errorId(field) : undefined,
  });

  const errorFor = (field: keyof ListingFormValues) =>
    errors[field] ? (
      <FieldError id={errorId(field)}>{errors[field]}</FieldError>
    ) : null;

  const contactHref = PUBLIC_CONTACT_EMAIL
    ? `mailto:${PUBLIC_CONTACT_EMAIL}?subject=${encodeURIComponent(
        `Change name or domain: ${company.name}`,
      )}`
    : null;

  return (
    <Container variant="static" className="space-y-6 p-6">
      <div className="space-y-1">
        <h2 className="text-md">Listing</h2>
        <p className="text-xs text-muted-foreground">
          Changes go live on the site as soon as you save.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md border border-dashed bg-muted/40 px-4 py-3">
        <ReadOnlyValue label="Name" value={company.name} />
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3" aria-hidden />
          The name is locked.{" "}
          {contactHref ? (
            <a
              href={contactHref}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Contact us
            </a>
          ) : (
            "Contact us"
          )}{" "}
          to change it.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
        <FieldGroup>
          <Field data-invalid={!!errors.description}>
            <div className="flex items-baseline justify-between gap-2">
              <FieldLabel htmlFor={inputId("description")}>
                Description
              </FieldLabel>
              <span className="text-xs tabular-nums text-muted-foreground">
                {values.description.length}/{DESCRIPTION_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              {...fieldProps("description")}
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              maxLength={DESCRIPTION_MAX_LENGTH}
              rows={4}
              required
            />
            {errorFor("description")}
          </Field>

          <Field data-invalid={!!errors.websiteUrl}>
            <FieldLabel htmlFor={inputId("websiteUrl")}>Website</FieldLabel>
            <Input
              {...fieldProps("websiteUrl")}
              value={values.websiteUrl}
              onChange={(event) => update("websiteUrl", event.target.value)}
              inputMode="url"
              maxLength={300}
              required
            />
            {errors.websiteUrl ? (
              errorFor("websiteUrl")
            ) : (
              <FieldDescription>
                Any page on{" "}
                {toCompanyDomain(company.websiteUrl) ?? "the same domain"}.
                Moving to another domain? Contact us.
              </FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.categories}>
            <FieldLabel htmlFor={inputId("categories")}>Categories</FieldLabel>
            <ChipMultiSelect
              id={inputId("categories")}
              label="Categories"
              options={options.categories}
              value={values.categories}
              onChange={(next) => update("categories", next)}
              max={MAX_CATEGORIES}
              invalid={!!errors.categories}
              describedBy={
                errors.categories ? errorId("categories") : undefined
              }
            />
            {errorFor("categories")}
          </Field>

          <Field data-invalid={!!errors.locations}>
            <FieldLabel htmlFor={inputId("locations")}>
              Offices in Portugal
            </FieldLabel>
            <ChipMultiSelect
              id={inputId("locations")}
              label="Cities"
              options={options.locations}
              value={values.locations}
              onChange={(next) => update("locations", next)}
              max={MAX_LOCATIONS}
              invalid={!!errors.locations}
              describedBy={errors.locations ? errorId("locations") : undefined}
            />
            <FieldDescription>
              City missing? Contact us and we&apos;ll add it.
            </FieldDescription>
            {errorFor("locations")}
          </Field>

          {URL_FIELDS.map(({ field, label, placeholder }) => (
            <Field key={field} data-invalid={!!errors[field]}>
              <FieldLabel htmlFor={inputId(field)}>
                {label}{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FieldLabel>
              <Input
                {...fieldProps(field)}
                value={values[field]}
                onChange={(event) => update(field, event.target.value)}
                placeholder={placeholder}
                inputMode="url"
                maxLength={300}
              />
              {errorFor(field)}
            </Field>
          ))}
        </FieldGroup>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/60 pt-6">
          <Button
            type="button"
            variant="ghost"
            disabled={!hasChanges || isPending}
            onClick={() => {
              fillFrom(company);
              setErrors({});
            }}
          >
            Discard
          </Button>
          <Button type="submit" disabled={!hasChanges || isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : null}
            Save changes
          </Button>
        </div>
      </form>
    </Container>
  );
};

const ReadOnlyValue = ({ label, value }: { label: string; value: string }) => (
  <div className="flex min-w-0 flex-col gap-1">
    <span className="text-xs font-medium text-muted-foreground">{label}</span>
    <span className="truncate text-sm">{value}</span>
  </div>
);
