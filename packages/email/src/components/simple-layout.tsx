import {
  Body,
  Button,
  Container,
  Font,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";
import { Footer } from "./footer";
import { Logo } from "./logo";

type SimpleLayoutProps = {
  preview: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
  cta?: { label: string; href: string };
  footnote?: string;
};

/** One card with a heading, a short body and an optional button. */
export const SimpleLayout = ({
  preview,
  eyebrow,
  title,
  children,
  cta,
  footnote,
}: SimpleLayoutProps) => (
  <Html>
    <Head>
      <Font
        fontFamily="Geist"
        fallbackFontFamily="Helvetica"
        webFont={{
          url: "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap",
          format: "woff2",
        }}
        fontWeight={400}
        fontStyle="normal"
      />
    </Head>
    <Preview>{preview}</Preview>
    <Body
      style={{
        backgroundColor: "#f5f0e9",
        color: "#2d2825",
        fontFamily: "Geist, Helvetica, Arial, sans-serif",
        margin: 0,
        padding: "24px 12px",
      }}
    >
      <Container style={{ margin: "0 auto", maxWidth: "600px" }}>
        <Section
          style={{
            backgroundColor: "#fffdf9",
            border: "1px solid #e6dbd1",
            borderRadius: "22px",
            overflow: "hidden",
          }}
        >
          <Section style={{ backgroundColor: "#3f8051", height: "7px" }} />
          <Section style={{ padding: "30px 28px 30px", textAlign: "center" }}>
            <Logo />
            <Text
              style={{
                color: "#3f8051",
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "1.8px",
                margin: "28px 0 10px",
                textTransform: "uppercase",
              }}
            >
              {eyebrow}
            </Text>
            <Heading
              style={{
                color: "#2d2825",
                fontSize: "26px",
                fontWeight: 700,
                letterSpacing: "-0.8px",
                lineHeight: "32px",
                margin: "0 auto 12px",
                maxWidth: "460px",
              }}
            >
              {title}
            </Heading>
            <Text
              style={{
                color: "#766b64",
                fontSize: "15px",
                lineHeight: "23px",
                margin: "0 auto",
                maxWidth: "440px",
              }}
            >
              {children}
            </Text>
            {cta && (
              <Button
                href={cta.href}
                style={{
                  backgroundColor: "#d85f4a",
                  borderRadius: "10px",
                  color: "#ffffff",
                  display: "inline-block",
                  fontSize: "14px",
                  fontWeight: 700,
                  marginTop: "24px",
                  padding: "13px 24px",
                  textDecoration: "none",
                }}
              >
                {cta.label}
              </Button>
            )}
            {footnote && (
              <Text
                style={{
                  color: "#9a8e86",
                  fontSize: "11px",
                  lineHeight: "17px",
                  margin: "16px 0 0",
                }}
              >
                {footnote}
              </Text>
            )}
          </Section>
        </Section>
        <Footer />
      </Container>
    </Body>
  </Html>
);
