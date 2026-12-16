import type { Metadata } from "next";

import { Container } from "@knotum/ui/layout/container";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { loginPage } from "@/content/login";
import { LoginForm } from "@/modules/auth";
import { loginAvailable } from "@/modules/auth/server";

export const metadata: Metadata = loginPage.metadata;

/** The login of the whole portal (AD-12); without the API's client secret it says the portal is not configured. */
export default function LoginPage() {
  return (
    <main id="main" className="flex-1">
      <Container size="faq" className="py-section">
        <div className="mx-auto flex max-w-measure-26 flex-col gap-8">
          <Heading as="h1" size="h2">
            {loginPage.title}
          </Heading>
          {loginAvailable() ? (
            <LoginForm />
          ) : (
            <Text tone="muted">{loginPage.messages.notConfigured}</Text>
          )}
        </div>
      </Container>
    </main>
  );
}
