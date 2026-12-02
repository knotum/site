import { AnimatedCheckMark } from "@knotum/ui/motion/animated-check-mark";
import { Reveal } from "@knotum/ui/motion/reveal";
import { Card } from "@knotum/ui/primitives/card";
import { IconBadge } from "@knotum/ui/primitives/icon-badge";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { CardGrid } from "@knotum/ui/layout/card-grid";
import type { Benefit } from "@/content/home";

export function BenefitGrid({ items }: { items: Benefit[] }) {
  return (
    <CardGrid columns="sm-2-lg-3">
      {items.map((benefit, index) => (
        <Reveal
          key={benefit.title}
          variant="rise-soft"
          index={index}
          as={Card}
          className="p-6"
        >
          <IconBadge size="9.5" className="mb-4">
            <AnimatedCheckMark index={index} />
          </IconBadge>
          <Heading
            as="h3"
            size="card-title-sm"
            wrap="normal"
            tone="default"
            className="mb-1.5"
          >
            {benefit.title}
          </Heading>
          <Text tone="muted" className="text-card-body">
            {benefit.text}
          </Text>
        </Reveal>
      ))}
    </CardGrid>
  );
}
