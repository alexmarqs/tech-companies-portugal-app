import { locationPageDescription } from "@/lib/locations";
import { APP_URL } from "@/lib/metadata";
import { getParsedCompaniesData } from "@tech-companies-portugal/core/server";

export const dynamic = "force-static";
// by default now the GET routes are dynamic, but we can force them to be static
// then the fetch revalidate option will force the ISR

export async function GET() {
  const { companies, availableCategories, availableLocations } =
    await getParsedCompaniesData();

  const companiesData = companies.map((company) => {
    return {
      name: company.name,
      description: `${company.name} - explore company details, careers and social links.`,
      url: `${APP_URL}/company/${company.slug}`,
    };
  });

  const categoriesData = availableCategories.map((category) => {
    return {
      name: category,
      description: `Explore tech companies specialized in ${category}.`,
      url: `${APP_URL}/category/${category}`,
    };
  });

  const locationsData = availableLocations.map((location) => {
    return {
      name: location,
      description: locationPageDescription(location),
      url: `${APP_URL}/location/${location}`,
    };
  });

  const llmsTxt = `# TechCompaniesPortugal

> TechCompaniesPortugal is a comprehensive directory for technology companies based in Portugal.

## Key Features
- Discover tech companies in Portugal by name, description, location, or category.
- Sign up to get access to advanced features such as notifications and personalized settings.
- Feature your company at the top of the directory (${APP_URL}/get-featured).

## Main Pages
- [Home Page](${APP_URL}): Browse all companies and use search or filters to find specific profiles.
- [About Page](${APP_URL}/about): Learn more about the project and the author.
- [Integrations](${APP_URL}/integrations): Use the directory in your own app through the REST API. AI assistant integrations are coming soon.
- [Privacy Policy](${APP_URL}/policy): Privacy policy for TechCompaniesPortugal.
- [Terms of Service](${APP_URL}/terms): Terms of service for TechCompaniesPortugal.

## Company Profile Pages
${companiesData.map((url) => `- [${url.name}](${url.url}): ${url.description}`).join("\n")}

## Location Pages
${locationsData.map((url) => `- [${url.name}](${url.url}): ${url.description}`).join("\n")}

## Category Pages
${categoriesData.map((url) => `- [${url.name}](${url.url}): ${url.description}`).join("\n")}

## Resources
- [OpenAPI Specification](${APP_URL}/api/v1/openapi.json): Specification of the REST API, which requires an API key.
- [API Reference](${APP_URL}/api-reference): Interactive reference for the same API.
- [Web App GitHub Repository](https://github.com/alexmarqs/tech-companies-portugal-app): The github repository for the web app.
- [tech-companies-in-portugal](https://github.com/marmelo/tech-companies-in-portugal): The community list this directory grew from.

## About Author
- [Alexandre Marques](https://alexandremarques.io): Creator of TechCompaniesPortugal, a project dedicated to highlighting the Portuguese technology ecosystem.`;

  return new Response(llmsTxt, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
