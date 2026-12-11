import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@blankparticle/ui/primitives/accordion.tsx";

import { PixelArrow } from "#/components/pixel-arrow.tsx";
import type { workHistory } from "#/lib/data.ts";

/** Each role expands to show the work and company link. */
export function WorkHistory({ items }: { items: typeof workHistory }) {
  return (
    <Accordion className="timeline">
      {items.map((work) => (
        <AccordionItem key={work.company} value={work.company} className="role">
          <AccordionTrigger
            icon={<span aria-hidden="true" className="role-toggle" />}
            className="cursor-pointer items-center gap-3 py-5 font-sans hover:no-underline sm:gap-5"
          >
            <img
              src={work.logo}
              alt=""
              width={40}
              height={40}
              loading="lazy"
              className="ring-foreground/10 size-11 shrink-0 rounded-xl bg-white object-cover ring-1"
            />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                {/* a link can't live inside the trigger button, so the company's site is linked from the panel */}
                <span className="text-foreground group-hover/accordion-trigger:text-primary text-xl font-bold transition-colors">
                  {work.company}
                </span>
                {work.companySubtext && <span className="text-muted-foreground text-xs">{work.companySubtext}</span>}
              </span>
              <span className="text-muted-foreground text-sm font-normal">
                {work.role} <span className="hidden sm:inline">· {work.tags.join(" · ")}</span>
              </span>
              <span className="role-date sm:hidden">{work.date}</span>
            </span>
            <span className="role-date hidden shrink-0 sm:inline">{work.date}</span>
          </AccordionTrigger>
          <AccordionContent className="pb-5 pl-14 sm:pl-15">
            <ul className="flex flex-col gap-2">
              {work.points.map((point) => (
                <li key={point} className="text-muted-foreground flex gap-2.5 text-sm leading-relaxed">
                  <span aria-hidden="true" className="text-primary">
                    —
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <a
              href={work.url}
              className="link-dots text-violet-deep mt-3 inline-flex items-center gap-1 text-sm font-semibold no-underline!"
              target="_blank"
              rel="noopener noreferrer"
            >
              {work.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              <PixelArrow external />
            </a>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
