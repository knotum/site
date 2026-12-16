import React from "react";

import type { Preview } from "@storybook/nextjs-vite";

import "./preview.css";

import { fontVariables } from "../src/shell/fonts";

/* The brand fonts: the same next/font module as the apps, so the workbench
   renders Bricolage Grotesque and Hanken Grotesk, not the system fallback. */
const preview: Preview = {
  parameters: {
    /* The admin's design widths (AD-19): the mockups' 1440 px, an iPad
       landscape and a narrow window that stacks the navigation. */
    viewport: {
      options: {
        admin1440: {
          name: "Admin 1440",
          styles: { width: "1440px", height: "900px" },
        },
        admin1180: {
          name: "Admin 1180",
          styles: { width: "1180px", height: "820px" },
        },
        admin800: {
          name: "Admin 800",
          styles: { width: "800px", height: "900px" },
        },
      },
    },
  },
  globalTypes: {
    theme: {
      description: "Colour scheme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: ["light", "dark"],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
  },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme === "dark" ? "dark" : "light";
      // A story whose own ThemeProvider sets `data-theme` (`ownsTheme`) keeps it.
      // Every other story also drops the inline `color-scheme` that provider
      // leaves on <html>, which would override the theme's own scheme.
      if (!context.parameters.ownsTheme) {
        document.documentElement.dataset.theme = theme;
        document.documentElement.style.removeProperty("color-scheme");
      }
      document.documentElement.classList.add(...fontVariables.split(" "));
      return <Story />;
    },
  ],
};

export default preview;
