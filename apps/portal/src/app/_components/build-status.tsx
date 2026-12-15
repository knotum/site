"use client";

import { useId, useState } from "react";

import { Dialog } from "@knotum/ui/overlays/dialog";
import { Button } from "@knotum/ui/primitives/button";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { homePage } from "@/content/home";

/** The placeholder's one action: a dialog with the build status (S2b; S6 replaces the page). */
export function BuildStatus() {
  const [open, setOpen] = useState(false);
  const id = useId();
  const { actions, statusDialog } = homePage;
  return (
    <>
      <Button
        variant="primary"
        size="lg"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(true)}
      >
        {actions.status}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        id={id}
        labelledBy={`${id}-title`}
        describedBy={`${id}-description`}
      >
        <Heading as="h2" size="h4" id={`${id}-title`}>
          {statusDialog.title}
        </Heading>
        <Text id={`${id}-description`} tone="muted" className="mt-3">
          {statusDialog.body}
        </Text>
        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={() => setOpen(false)}>
            {statusDialog.close}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
