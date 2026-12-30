import { createClient } from "@tech-companies-portugal/db/server";
import { emailService, render } from "@tech-companies-portugal/email";
import WelcomeEmail from "@tech-companies-portugal/email/templates/welcome";
import { waitUntil } from "@vercel/functions";
import { differenceInSeconds } from "date-fns";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Where to land after sign-in. Only a path on this site: `next` is pasted
  // after the origin, so "@evil.example" or "//evil.example" would send the
  // visitor to another site.
  const next = toSafeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error, data } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";

      // if the user was created in the last 15 seconds, send the welcome email
      if (
        data?.session?.user.created_at &&
        differenceInSeconds(
          new Date(),
          new Date(data.session.user.created_at),
        ) < 15 &&
        data?.session?.user.email
      ) {
        // this will be run in the background
        waitUntil(
          sendWelcomeEmail(
            data?.session?.user.email,
            data?.session?.user.user_metadata.full_name,
          ),
        );
      }

      if (isLocalEnv) {
        // we can be sure that there is no load balancer in between, so no need to watch for X-Forwarded-Host
        return NextResponse.redirect(`${origin}${next}`);
      }

      if (forwardedHost) {
        // in case we user load balancer or proxy, we need to redirect to the correct host
        return NextResponse.redirect(`https://${forwardedHost}${next}`);
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // if there is an error or no code, redirect to the auth code error page with possible instructions
  return NextResponse.redirect(`${origin}/auth/auth-code-error`);
}

const toSafeNextPath = (next: string | null) =>
  next && /^\/(?![/\\])/.test(next) ? next : "/";

const sendWelcomeEmail = async (email: string, name = "there") => {
  const emailHtml = await render(
    WelcomeEmail({
      userFirstname: name,
    }),
  );

  await emailService.sendEmail({
    to: email,
    subject: "Welcome to Tech Companies Portugal",
    body: emailHtml,
    subscribed: true, // to receive news and updates from Tech Companies Portugal by default
  });
};
