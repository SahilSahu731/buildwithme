"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { PiCaretDown, PiCheckBold } from "react-icons/pi";

export type SelectOption = {
  value: string;
  label: ReactNode;
  /** Plain text for type-ahead when the label isn't a string. */
  text?: string;
  /** Optional leading icon or dot. */
  icon?: ReactNode;
  /** A quiet second line under the label in the list. */
  hint?: ReactNode;
};

const looks = {
  /** A form field: recessed, full width. */
  field:
    "min-h-11.5 w-full rounded-xl bg-surface-raised px-4 text-[15px] text-ink hover:bg-surface-hover",
  /** A compact control on a card or toolbar. */
  soft: "min-h-9.5 rounded-xl bg-surface px-3.5 text-[13.5px] text-text shadow-card hover:bg-surface-raised hover:text-ink",
  /** Text-like, for headers and inline filters. */
  quiet:
    "min-h-8 rounded-lg bg-transparent px-2.5 text-[13px] text-muted hover:bg-surface-hover hover:text-ink",
} as const;

const supportsPopover = () =>
  typeof HTMLElement !== "undefined" &&
  typeof HTMLElement.prototype.showPopover === "function";

/**
 * Our select: a button that opens a listbox in the top layer, so it sits
 * above dialogs and is never clipped. Keyboard: arrows, Home/End, type to
 * jump, Enter or Space to pick, Escape to close. With `name` it posts its
 * value in forms like a native select.
 */
export function Select({
  value: controlled,
  defaultValue,
  onChange,
  options,
  name,
  placeholder = "Choose…",
  look = "field",
  className = "",
  disabled,
  id,
  "aria-label": ariaLabel,
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  options: SelectOption[];
  name?: string;
  placeholder?: ReactNode;
  look?: keyof typeof looks;
  className?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
}) {
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value ?? "");
  const value = controlled ?? own;
  const selected = options.find((o) => o.value === value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState<CSSProperties>();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();

  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  }, []);

  function pick(option: SelectOption) {
    if (controlled === undefined) setOwn(option.value);
    if (option.value !== value) onChange?.(option.value);
    close();
  }

  function show() {
    if (disabled) return;
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    setOpen(true);
  }

  const measure = useCallback(() => {
    const box = trigger.current?.getBoundingClientRect();
    if (!box) return;
    const height = Math.min(320, options.length * 44 + 12);
    const below = window.innerHeight - box.bottom;
    const up = below < height + 16 && box.top > below;
    const width = Math.max(box.width, 200);
    // Small triggers on the right open leftwards, so the list stays on screen.
    const left =
      box.left + width > window.innerWidth - 8 ||
      (width > box.width && box.left > window.innerWidth / 2)
        ? Math.max(8, box.right - width)
        : box.left;
    setPlace({
      left,
      minWidth: width,
      ...(up
        ? { bottom: window.innerHeight - box.top + 6 }
        : { top: box.bottom + 6 }),
      transformOrigin: `${left < box.left ? "right" : "left"} ${up ? "bottom" : "top"}`,
    });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    measure();
    const el = list.current;
    if (el && supportsPopover()) el.showPopover();
    el?.focus({ preventScroll: true });
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      const target = event.target as Node;
      if (!list.current?.contains(target) && !trigger.current?.contains(target))
        close(false);
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, close, measure]);

  useEffect(() => {
    if (!open) return;
    list.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  function keys(event: React.KeyboardEvent) {
    const last = options.length - 1;
    const step: Record<string, () => number> = {
      ArrowDown: () => Math.min(last, active + 1),
      ArrowUp: () => Math.max(0, active - 1),
      Home: () => 0,
      End: () => last,
      PageDown: () => Math.min(last, active + 5),
      PageUp: () => Math.max(0, active - 5),
    };
    if (step[event.key]) {
      event.preventDefault();
      setActive(step[event.key]());
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (options[active]) pick(options[active]);
    } else if (event.key === "Escape") {
      // Keep a surrounding dialog open.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Tab") {
      close(false);
    } else if (event.key.length === 1) {
      const now = Date.now();
      const text =
        (now - typed.current.at < 700 ? typed.current.text : "") +
        event.key.toLowerCase();
      typed.current = { text, at: now };
      const match = options.findIndex((o) =>
        (o.text ?? String(o.label)).toLowerCase().startsWith(text),
      );
      if (match >= 0) setActive(match);
    }
  }

  return (
    <>
      <button
        ref={trigger}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={(event) => {
          if (["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            show();
          }
        }}
        className={`group/select inline-flex items-center gap-2.5 text-left transition-colors aria-expanded:bg-surface-hover aria-expanded:text-ink ${looks[look]} ${className}`}
      >
        {selected?.icon && (
          <span className="grid shrink-0 place-items-center">
            {selected.icon}
          </span>
        )}
        <span
          className={`min-w-0 flex-1 truncate ${selected ? "" : "text-faint"}`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <PiCaretDown
          size={look === "field" ? 15 : 13}
          className="shrink-0 text-muted transition-transform duration-300 ease-(--ease-out-expo) group-aria-expanded/select:rotate-180"
        />
      </button>
      {name && <input type="hidden" name={name} value={value} />}
      {open && (
        <div
          ref={list}
          id={listId}
          role="listbox"
          tabIndex={-1}
          popover={supportsPopover() ? "manual" : undefined}
          aria-label={ariaLabel}
          aria-activedescendant={`${listId}-${active}`}
          onKeyDown={keys}
          style={place}
          className="fixed z-[1000] m-0 max-h-80 overflow-y-auto overscroll-contain rounded-2xl border-0 bg-surface-raised p-1.5 text-ink shadow-float outline-none [inset:auto] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden animate-[select-in_0.22s_var(--ease-out-expo)_both] motion-reduce:animate-none"
        >
          {options.map((option, i) => {
            const isSelected = option.value === value;
            return (
              <div
                key={option.value}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onPointerMove={() => setActive(i)}
                onClick={() => pick(option)}
                className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] transition-colors ${i === active ? "bg-surface-hover text-ink" : "text-text"}`}
              >
                {option.icon && (
                  <span className="grid shrink-0 place-items-center">
                    {option.icon}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate ${isSelected ? "font-medium text-ink" : ""}`}
                  >
                    {option.label}
                  </span>
                  {option.hint && (
                    <span className="block truncate text-[12px] text-muted">
                      {option.hint}
                    </span>
                  )}
                </span>
                <PiCheckBold
                  size={13}
                  className={`shrink-0 text-brand-text transition-[opacity,scale] duration-300 ease-(--ease-out-expo) ${isSelected ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
                />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
