import { Button } from "@knotum/ui/primitives/button";

import { logout } from "../server/actions";

type LogoutButtonProps = Pick<
  React.ComponentProps<typeof Button>,
  "variant" | "size"
> & { label: string };

/** A form with one button: works before hydration, like the login. */
export function LogoutButton({
  label,
  variant = "outline",
  size = "lg",
}: LogoutButtonProps) {
  return (
    <form action={logout}>
      <Button type="submit" variant={variant} size={size}>
        {label}
      </Button>
    </form>
  );
}
