import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@ui/components/ui/accordion";
import { cn } from "@ui/lib/utils";
import { useId } from "react";

export function ExpandableCard(props: {
  opened?: boolean | undefined;
  title: string;
  subtitle?: string | undefined;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  titleClassName?: string | undefined;
  contentClassName?: string | undefined;
  className?: string | undefined;
}) {
  const value = useId();

  return (
    <Accordion
      type="single"
      collapsible
      className={cn("mx-card px-3", props.className)}
      defaultValue={props.opened ? value : undefined}
    >
      <AccordionItem value={value} className="border-b-0">
        <AccordionTrigger
          className={cn(
            "text-foreground text-[13.5px] font-semibold w-full cursor-pointer py-2.5",
            props.titleClassName,
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {props.icon && <span className="mx-card-icon">{props.icon}</span>}
            <div className="flex min-w-0 flex-1 flex-col items-start">
              <span className="truncate leading-tight">{props.title}</span>
              {props.subtitle && (
                <span className="text-muted-foreground truncate text-[11.5px] font-normal leading-tight mt-0.5">
                  {props.subtitle}
                </span>
              )}
            </div>
            {props.badge && <div className="shrink-0 mr-1">{props.badge}</div>}
          </div>
        </AccordionTrigger>
        <AccordionContent className={cn("flex flex-col gap-2.5 pb-3 pt-1", props.contentClassName)}>
          <div className="h-px bg-border mb-1" />
          {props.children}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export default ExpandableCard;
