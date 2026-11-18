import * as React from "react";
import { format, isValid, parseISO } from "date-fns";
import { kk, ru, enUS } from "date-fns/locale";
import { t, useLanguage } from "@/lib/i18n";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Props = {
  /** Date as "yyyy-MM-dd", or empty string when unset. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
};

/** Shared date picker: rounded trigger matching the app's inputs, Kazakh calendar in a popover. */
export function DatePicker({ value, onChange, placeholder = "Күнді таңдаңыз", className, ...rest }: Props) {
  const language = useLanguage();
  const locale = language === "ru" ? ru : language === "en" ? enUS : kk;
  const [open, setOpen] = React.useState(false);
  const date = value ? parseISO(value) : undefined;
  const valid = date && isValid(date);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={rest["aria-label"] ?? t(placeholder)}
          className={cn(
            "h-10 w-full justify-start rounded-full border-input bg-card px-4 text-left text-sm font-normal shadow-sm transition-colors hover:border-foreground/30",
            !valid && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-60" />
          {valid ? format(date, "d MMMM yyyy", { locale }) : <span>{t(placeholder)}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto rounded-2xl p-0 shadow-soft" align="start">
        <Calendar
          mode="single"
          locale={locale}
          selected={valid ? date : undefined}
          onSelect={(d) => {
            onChange(d ? format(d, "yyyy-MM-dd") : "");
            setOpen(false);
          }}
          initialFocus
          className={cn("p-3 pointer-events-auto")}
        />
      </PopoverContent>
    </Popover>
  );
}
