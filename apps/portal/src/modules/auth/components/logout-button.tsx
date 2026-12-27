import { Button } from "@knotum/ui/primitives/button";

import { logout } from "../server/actions";

/** A form with one button: works before hydration, like the login. */
export function LogoutButton({ label }: { label: string }) {
  return (
    <form action={logout}>
      <Button type="submit" variant="outline" size="lg">
        {label}
      </Button>
    </form>
  );
}
