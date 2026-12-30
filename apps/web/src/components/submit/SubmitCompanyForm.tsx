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
import { useSubmitCompany } from "@/hooks/submissions";
import { ApiError, isLimitReached } from "@/lib/api/internal-client";
import type { SubmitCompanyBody } from "@/lib/api/submissions";
import {
  DESCRIPTION_MAX_LENGTH,
  EMPTY_SUBMIT_COMPANY_FORM,
  type FieldErrors,
  MAX_CATEGORIES,
  MAX_LOCATIONS,
  type SubmitCompanyFormValues,
  toFieldErrors,
  toSubmitCompanyBody,
  validateSubmission,
} from "@/lib/company-submissions";
import { useSession } from "@/lib/contexts/SessionContext";
import { SettingsTab } from "@/lib/search-params";
import { PUBLIC_CONTACT_EMAIL } from "@/lib/utils";
import { ArrowRight, CircleCheck, Loader2 } from "lucide-react";
import Link from "next/link";
import {
  type ReactNode,
  type SubmitEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

type SubmitCompanyFormProps = {
  categories: string[];
  locations: string[];
};

const FIELD_ORDER: (keyof SubmitCompanyFormValues)[] = [
  "name",
  "websiteUrl",
  "description",
  "categories",
  "locations",
  "careersUrl",
  "githubUrl",
  "submitterEmail",
];

const inputId = (field: keyof SubmitCompanyFormValues) => `submit-${field}`;
const errorId = (field: keyof SubmitCompanyFormValues) =>
  `submit-${field}-error`;

/** Moves focus to the first field with an error, in form order. */
const focusFirstError = (errors: FieldErrors) => {
  const field = FIELD_ORDER.find((name) => errors[name]);
  if (!field) return;

  requestAnimationFrame(() => {
    const container = document.querySelector<HTMLElement>(
      `[data-field="${field}"]`,
    );
    container?.scrollIntoView({ behavior: "smooth", block: "center" });
    container
      ?.querySelector<HTMLElement>("input, textarea, button:not(:disabled)")
      ?.focus({ preventScroll: true });
  });
};

export const SubmitCompanyForm = ({
  categories,
  locations,
}: SubmitCompanyFormProps) => {
  const [values, setValues] = useState(EMPTY_SUBMIT_COMPANY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [listedHref, setListedHref] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [submitted, setSubmitted] = useState<SubmitCompanyBody | null>(null);

  const { mutate: submitCompany, isPending } = useSubmitCompany({
    onSuccess: (_submission, body) => {
      setSubmitted(body);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        setErrors({ form: "Something went wrong. Please try again." });
        return;
      }

      if (isLimitReached(error)) {
        setErrors({ form: error.message });
        setLimitReached(true);
        return;
      }

      const [detail] = error.details;

      if (error.code === "conflict" && detail) {
        // Already listed (link to it) or already waiting for review.
        setListedHref(
          detail.code === "already_listed" && detail.message.startsWith("/")
            ? detail.message
            : null,
        );
        const next = { websiteUrl: error.message };
        setErrors(next);
        focusFirstError(next);
        return;
      }

      const fieldErrors = toFieldErrors(error.details);
      const hasFieldErrors = FIELD_ORDER.some((field) => fieldErrors[field]);

      if (hasFieldErrors) {
        setErrors(fieldErrors);
        focusFirstError(fieldErrors);
        return;
      }

      setErrors({ form: error.message });
      toast.error(error.message);
    },
  });

  const update = <K extends keyof SubmitCompanyFormValues>(
    field: K,
    value: SubmitCompanyFormValues[K],
  ) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    const cleared = [field, "form"];
    setErrors((previous) => {
      if (!cleared.some((key) => previous[key])) return previous;
      const next = { ...previous };
      for (const key of cleared) delete next[key];
      return next;
    });
    if (field === "websiteUrl") setListedHref(null);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const clientErrors = validateSubmission(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      focusFirstError(clientErrors);
      return;
    }

    setErrors({});
    setLimitReached(false);
    submitCompany(toSubmitCompanyBody(values, { categories, locations }));
  };

  const reset = () => {
    setValues(EMPTY_SUBMIT_COMPANY_FORM);
    setErrors({});
    setListedHref(null);
    setSubmitted(null);
  };

  if (submitted) {
    return (
      <SubmissionReceived submission={submitted} onSubmitAnother={reset} />
    );
  }

  const fieldProps = (field: keyof SubmitCompanyFormValues) => ({
    id: inputId(field),
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? errorId(field) : undefined,
  });

  const errorFor = (field: keyof SubmitCompanyFormValues, extra?: ReactNode) =>
    errors[field] ? (
      <FieldError id={errorId(field)}>
        {errors[field]}
        {extra}
      </FieldError>
    ) : null;

  return (
    <Container variant="static" className="relative p-6 sm:p-8">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
        <FieldGroup>
          <Field data-field="name" data-invalid={!!errors.name}>
            <FieldLabel htmlFor={inputId("name")}>Company name</FieldLabel>
            <Input
              {...fieldProps("name")}
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="Acme"
              autoComplete="organization"
              maxLength={100}
              required
            />
            {errorFor("name")}
          </Field>

          <Field data-field="websiteUrl" data-invalid={!!errors.websiteUrl}>
            <FieldLabel htmlFor={inputId("websiteUrl")}>Website</FieldLabel>
            <Input
              {...fieldProps("websiteUrl")}
              value={values.websiteUrl}
              onChange={(event) => update("websiteUrl", event.target.value)}
              placeholder="acme.pt"
              inputMode="url"
              autoComplete="url"
              maxLength={300}
              required
            />
            {errorFor(
              "websiteUrl",
              listedHref ? (
                <>
                  {" "}
                  <Link
                    href={listedHref}
                    className="font-medium underline underline-offset-4"
                  >
                    See its page
                  </Link>
                </>
              ) : null,
            )}
          </Field>

          <Field data-field="description" data-invalid={!!errors.description}>
            <div className="flex items-baseline justify-between gap-2">
              <FieldLabel htmlFor={inputId("description")}>
                Description
              </FieldLabel>
              <span
                className="text-xs tabular-nums text-muted-foreground"
                aria-live="polite"
              >
                {values.description.length}/{DESCRIPTION_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              {...fieldProps("description")}
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              placeholder="What the company builds, in a sentence or two."
              maxLength={DESCRIPTION_MAX_LENGTH}
              rows={4}
              required
            />
            {errorFor("description")}
          </Field>

          <Field data-field="categories" data-invalid={!!errors.categories}>
            <FieldLabel htmlFor={inputId("categories")}>Categories</FieldLabel>
            <FieldDescription id="submit-categories-help">
              Select or suggest up to {MAX_CATEGORIES} categories.
            </FieldDescription>
            <ChipMultiSelect
              id={inputId("categories")}
              label="Categories"
              suggestionLabel="category"
              options={categories}
              value={values.categories}
              onChange={(next) => update("categories", next)}
              max={MAX_CATEGORIES}
              invalid={!!errors.categories}
              describedBy={
                errors.categories
                  ? errorId("categories")
                  : "submit-categories-help"
              }
            />
            {errorFor("categories")}
          </Field>

          <Field data-field="locations" data-invalid={!!errors.locations}>
            <FieldLabel htmlFor={inputId("locations")}>
              Offices in Portugal
            </FieldLabel>
            <FieldDescription id="submit-locations-help">
              Select or suggest up to {MAX_LOCATIONS} cities.
            </FieldDescription>
            <ChipMultiSelect
              id={inputId("locations")}
              label="Cities"
              suggestionLabel="city"
              options={locations}
              value={values.locations}
              onChange={(next) => update("locations", next)}
              max={MAX_LOCATIONS}
              invalid={!!errors.locations}
              describedBy={
                errors.locations
                  ? errorId("locations")
                  : "submit-locations-help"
              }
            />
            {errorFor("locations")}
          </Field>

          <Field data-field="careersUrl" data-invalid={!!errors.careersUrl}>
            <FieldLabel htmlFor={inputId("careersUrl")}>
              Careers page{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              {...fieldProps("careersUrl")}
              value={values.careersUrl}
              onChange={(event) => update("careersUrl", event.target.value)}
              placeholder="acme.pt/careers"
              inputMode="url"
              maxLength={300}
            />
            {errorFor("careersUrl")}
          </Field>

          <Field data-field="githubUrl" data-invalid={!!errors.githubUrl}>
            <FieldLabel htmlFor={inputId("githubUrl")}>
              GitHub{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              {...fieldProps("githubUrl")}
              value={values.githubUrl}
              onChange={(event) => update("githubUrl", event.target.value)}
              placeholder="github.com/acme"
              inputMode="url"
              maxLength={300}
            />
            {errorFor("githubUrl")}
          </Field>

          <Field
            data-field="submitterEmail"
            data-invalid={!!errors.submitterEmail}
          >
            <FieldLabel htmlFor={inputId("submitterEmail")}>
              Email me when it&apos;s reviewed{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              {...fieldProps("submitterEmail")}
              type="email"
              value={values.submitterEmail}
              onChange={(event) => update("submitterEmail", event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={254}
            />
            <FieldDescription>
              Only used to send you one email with the outcome.
            </FieldDescription>
            {errorFor("submitterEmail")}
          </Field>
        </FieldGroup>

        {/* Honeypot: off-screen and out of the tab order, so only bots fill it. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0"
        >
          <label htmlFor={inputId("homepage")}>Homepage</label>
          <input
            id={inputId("homepage")}
            name="homepage"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.homepage}
            onChange={(event) => update("homepage", event.target.value)}
          />
        </div>

        <div className="flex flex-col border-t border-border/60 pt-6 sm:flex-row sm:justify-end">
          <Button type="submit" disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : null}
            Submit company
          </Button>
        </div>
        {errors.form && (
          <FieldError>
            {errors.form}
            {limitReached && PUBLIC_CONTACT_EMAIL && (
              <>
                {" "}
                <a
                  href={`mailto:${PUBLIC_CONTACT_EMAIL}`}
                  className="font-medium underline underline-offset-4"
                >
                  {PUBLIC_CONTACT_EMAIL}
                </a>
              </>
            )}
          </FieldError>
        )}
      </form>
    </Container>
  );
};

const SubmissionReceived = ({
  submission,
  onSubmitAnother,
}: {
  submission: SubmitCompanyBody;
  onSubmitAnother: () => void;
}) => {
  const { isAuthenticated } = useSession();
  const email = submission.submitterEmail;
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The form is replaced: move focus to the confirmation so it is announced.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <Container
      variant="static"
      className="flex flex-col items-center gap-5 p-8 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
        <CircleCheck className="size-6" aria-hidden />
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-bold tracking-tight outline-none"
        >
          Thanks! {submission.name} is in the queue.
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          If approved, it will appear in the directory.
          {email ? ` We'll email ${email} when it's reviewed.` : ""}
        </p>
        {isAuthenticated ? (
          <p className="text-sm text-muted-foreground">
            Follow it in{" "}
            <Link
              href={`/settings?tab=${SettingsTab.COMPANIES}`}
              className="font-medium text-primary underline underline-offset-4 hover:opacity-70"
            >
              Settings › Companies
            </Link>
            .
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tip:{" "}
            <Link
              href="/login?next=/submit"
              className="font-medium text-primary underline underline-offset-4 hover:opacity-70"
            >
              sign in
            </Link>{" "}
            before your next submission to track it from your settings.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="outline" onClick={onSubmitAnother}>
          Submit another company
        </Button>
        <Button variant="ghost" asChild>
          <Link href="/">
            Back to the directory
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </Container>
  );
};
