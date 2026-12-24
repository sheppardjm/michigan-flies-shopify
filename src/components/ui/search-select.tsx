"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { searchOptions } from "@/lib/option-search";
import { cn } from "@/lib/utils";

export interface SearchSelectOption {
  value: string;
  label: string;
  /** Heading the choice sits under while nothing is typed; keep a group's choices together. */
  group?: string;
}

/** On a touch screen a list this short opens without raising the keyboard over it. */
const SHORT = 8;

/**
 * A select you can type into: a button that opens a search box over the
 * choices. Typing on the closed button opens it with that letter. The arrow
 * keys move, Enter picks, Escape closes.
 */
export function SearchSelect({
  options,
  value,
  onValueChange,
  placeholder,
  searchLabel,
  emptyText = "Nothing by that name.",
  id,
  className,
  "aria-label": ariaLabel,
}: {
  options: SearchSelectOption[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  /** What the search box asks for ("Type a river"). */
  searchLabel: string;
  emptyText?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
}) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const found = useMemo(() => searchOptions(options, query), [options, query]);
  const searching = query.trim() !== "";
  const chosen = options.find((o) => o.value === value);
  const optionId = (i: number) => `${uid}-option-${i}`;

  const show = (typed = "") => {
    setQuery(typed);
    setActive(typed ? 0 : Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const pick = (option: SearchSelectOption | undefined) => {
    if (!option) return;
    setOpen(false);
    onValueChange(option.value);
  };

  // Keep the marked choice in sight as the arrow keys or the typing move it.
  useEffect(() => {
    if (open) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active, query]);

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (found.length) setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(found[active]);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={(next) => (next ? show() : setOpen(false))}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          aria-label={ariaLabel ? `${ariaLabel}: ${chosen?.label ?? placeholder}` : undefined}
          // Beside a visible label the button is named by it, so its choice is read out as the description.
          aria-describedby={ariaLabel ? undefined : `${uid}-value`}
          aria-haspopup="listbox"
          data-placeholder={chosen ? undefined : ""}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              show();
            } else if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
              e.preventDefault();
              show(e.key);
            }
          }}
          className={cn(
            "flex h-10 w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-left text-sm transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-placeholder:text-muted-foreground",
            className,
          )}
        >
          <span id={`${uid}-value`} className="min-w-0 truncate">{chosen?.label ?? placeholder}</span>
          <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-52 gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          const touch = window.matchMedia("(pointer: coarse)").matches;
          if (touch && options.length < SHORT) contentRef.current?.focus();
          else inputRef.current?.focus();
        }}
        onCloseAutoFocus={(e) => {
          // A choice may send focus on (the river map moves it to the river's card); only bring it back if nothing has.
          const now = document.activeElement;
          if (now && now !== document.body && !contentRef.current?.contains(now)) e.preventDefault();
        }}
      >
        <div className="flex items-center gap-2 border-b border-border px-2.5">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={searchLabel}
            aria-expanded="true"
            aria-controls={`${uid}-list`}
            aria-autocomplete="list"
            aria-activedescendant={found.length ? optionId(active) : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder={searchLabel}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            // 16px on phones: iOS zooms the page into anything smaller.
            className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
          />
        </div>
        <div
          ref={listRef}
          id={`${uid}-list`}
          role="listbox"
          aria-label={ariaLabel ?? searchLabel}
          className="max-h-[min(20rem,calc(var(--radix-popover-content-available-height)-3rem))] overflow-y-auto overscroll-contain p-1"
        >
          {found.map((o, i) => (
            <div key={o.value} role="presentation">
              {!searching && o.group && o.group !== found[i - 1]?.group ? (
                <div role="presentation" className="px-1.5 pt-2 pb-1 text-xs text-muted-foreground">
                  {o.group}
                </div>
              ) : null}
              <div
                id={optionId(i)}
                role="option"
                aria-selected={o.value === value}
                data-active={i === active}
                onPointerMove={(e) => {
                  if (e.pointerType === "mouse" && i !== active) setActive(i);
                }}
                onClick={() => pick(o)}
                className="flex cursor-default items-center justify-between gap-2 rounded-md px-1.5 py-1.5 text-sm select-none data-[active=true]:bg-accent data-[active=true]:text-accent-foreground pointer-coarse:py-2.5"
              >
                <span className="min-w-0">
                  {o.label}
                  {searching && o.group ? <span className="block text-xs text-muted-foreground">{o.group}</span> : null}
                </span>
                {o.value === value ? <CheckIcon className="size-4 shrink-0" aria-hidden="true" /> : null}
              </div>
            </div>
          ))}
        </div>
        <p role="status" className={found.length ? "sr-only" : "px-2.5 pb-3 text-sm text-muted-foreground"}>
          {found.length ? (searching ? `${found.length} found` : "") : emptyText}
        </p>
      </PopoverContent>
    </Popover>
  );
}
