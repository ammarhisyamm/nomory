import {
  useId,
  useState,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { CalendarDays, Clock, Eye, EyeOff, X } from "lucide-react";
import { SuccessSeal } from "@/components/success-seal";
import { formatDateLabel, formatTimeLabel, toDateKey } from "@/lib/meals";
import { cn } from "@/lib/utils";

/**
 * Every text input in the app. The label sits inside the box, above the value,
 * so what a field is for stays visible while typing. Put related fields in a
 * `FieldGroup` to join them into one card.
 */

type BoxProps = {
  label: string;
  icon?: ReactNode;
  /** Shown before the value, such as a currency. */
  prefix?: string | undefined;
  /** Buttons or status at the end of the box. */
  end?: ReactNode;
  /** One line under the box. An error replaces it. */
  hint?: ReactNode;
  error?: string | null | undefined;
  className?: string | undefined;
};

/** Clicking anywhere in the box focuses its input. */
function focusInput(event: MouseEvent<HTMLElement>) {
  if ((event.target as Element).closest("button, input, textarea")) return;
  event.currentTarget.querySelector<HTMLElement>("input, textarea")?.focus();
}

function FieldBox({
  id,
  label,
  icon,
  prefix,
  end,
  hint,
  error,
  className,
  children,
}: BoxProps & { id: string; children: ReactNode }) {
  return (
    <div className="field-wrap">
      <div className={cn("field", className)} data-error={Boolean(error)} onClick={focusInput}>
        {icon ? <span className="field-icon">{icon}</span> : null}
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="field-label">
            {label}
          </label>
          <div className="field-value">
            {prefix ? <span className="field-prefix">{prefix}</span> : null}
            {children}
          </div>
        </div>
        {end}
      </div>
      {error || hint ? (
        <p id={`${id}-hint`} className="field-hint" role={error ? "alert" : undefined}>
          {error ?? hint}
        </p>
      ) : null}
    </div>
  );
}

const box = ({ label, icon, prefix, end, hint, error, className }: BoxProps) => ({
  label,
  icon,
  prefix,
  end,
  hint,
  error,
  className,
});

type InputProps = Omit<ComponentProps<"input">, "prefix" | "className" | "value" | "onChange">;

export type TextFieldProps = BoxProps &
  InputProps & {
    value: string;
    onValueChange: (value: string) => void;
    /** Adds a button that empties the field. */
    clearable?: boolean;
  };

export function TextField(props: TextFieldProps) {
  const {
    label: _label,
    icon: _icon,
    prefix: _prefix,
    end,
    hint,
    error,
    className: _className,
    clearable,
    value,
    onValueChange,
    id: givenId,
    ref,
    ...input
  } = props;
  const autoId = useId();
  const id = givenId ?? autoId;
  return (
    <FieldBox
      {...box(props)}
      id={id}
      end={
        clearable && value ? (
          <button
            type="button"
            aria-label="Clear"
            onClick={(event) => {
              onValueChange("");
              event.currentTarget.closest(".field")?.querySelector<HTMLElement>("input")?.focus();
            }}
            className="field-button pop-in"
          >
            <X className="size-[17px]" strokeWidth={1.9} />
          </button>
        ) : (
          end
        )
      }
    >
      <input
        {...input}
        ref={ref}
        id={id}
        data-bare
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-hint` : undefined}
        onChange={(event) => onValueChange(event.target.value)}
      />
    </FieldBox>
  );
}

/** Whole rupiah, grouped as you type. The value holds digits only. */
export function PriceField({
  onValueChange,
  value,
  maxDigits = 11,
  ...props
}: Omit<TextFieldProps, "prefix" | "inputMode"> & { maxDigits?: number }) {
  return (
    <TextField
      {...props}
      prefix="Rp"
      inputMode="numeric"
      autoComplete="off"
      value={formatDigits(value)}
      onValueChange={(next) => onValueChange(next.replace(/\D/g, "").slice(0, maxDigits))}
    />
  );
}

export function formatDigits(value: string) {
  return value ? new Intl.NumberFormat("id-ID").format(Number(value)) : "";
}

/** Password with a show button and, for new ones, a check once it is long enough. */
export function PasswordField({
  minLength,
  showLabel = "Show password",
  hideLabel = "Hide password",
  lengthHint = "At least {n} characters",
  hint,
  ...props
}: Omit<TextFieldProps, "type" | "end" | "clearable"> & {
  minLength?: number;
  showLabel?: string;
  hideLabel?: string;
  lengthHint?: string;
}) {
  const [shown, setShown] = useState(false);
  const longEnough = minLength !== undefined && props.value.length >= minLength;
  const Icon = shown ? EyeOff : Eye;
  return (
    <TextField
      placeholder="••••••••"
      {...props}
      type={shown ? "text" : "password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      hint={
        minLength === undefined ? (
          hint
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <span className="grid size-4 place-items-center" aria-hidden>
              {longEnough ? (
                <SuccessSeal animated className="size-4" />
              ) : (
                <span className="size-1.5 rounded-full bg-subtle" />
              )}
            </span>
            {lengthHint.replace("{n}", String(minLength))}
          </span>
        )
      }
      end={
        <button
          type="button"
          aria-label={shown ? hideLabel : showLabel}
          onClick={() => setShown(!shown)}
          className="field-button"
        >
          <Icon className="size-[19px]" strokeWidth={1.7} />
        </button>
      }
    />
  );
}

type PickerProps = BoxProps & {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  min?: string | undefined;
  max?: string | undefined;
};

/** Reads like a sentence ("Today") and opens the device's own date picker. */
export function DateField(props: PickerProps) {
  const today = toDateKey(new Date());
  const yesterday = toDateKey(new Date(Date.now() - 86_400_000));
  const text = !props.value
    ? ""
    : props.value === today
      ? "Today"
      : props.value === yesterday
        ? "Yesterday"
        : formatDateLabel(props.value, {
            weekday: "short",
            day: "numeric",
            month: "short",
            ...(props.value.slice(0, 4) === today.slice(0, 4) ? {} : { year: "2-digit" }),
          });
  return (
    <PickerField
      {...props}
      type="date"
      text={text}
      icon={<CalendarDays className="size-[19px]" strokeWidth={1.7} />}
    />
  );
}

export function TimeField(props: PickerProps) {
  return (
    <PickerField
      {...props}
      type="time"
      text={props.value ? formatTimeLabel(props.value) : ""}
      icon={<Clock className="size-[19px]" strokeWidth={1.7} />}
    />
  );
}

function PickerField({
  type,
  text,
  value,
  onValueChange,
  placeholder,
  min,
  max,
  ...props
}: PickerProps & { type: "date" | "time"; text: string }) {
  const id = useId();
  return (
    <FieldBox {...box(props)} id={id}>
      <span aria-hidden key={text} className={cn("truncate", text ? "swap-in" : "text-subtle")}>
        {text || placeholder}
      </span>
      {/* The native control covers the box, unseen, so phones open their own picker. */}
      <input
        id={id}
        type={type}
        value={value}
        min={min}
        max={max}
        className="field-picker"
        onChange={(event) => onValueChange(event.target.value)}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker();
          } catch {
            // Older browsers open it by themselves, or accept typing.
          }
        }}
      />
    </FieldBox>
  );
}

/** Multi-line text that grows with what is written. */
export function NoteField({
  value,
  onValueChange,
  placeholder,
  maxLength,
  ...props
}: BoxProps & {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  const id = useId();
  return (
    <FieldBox {...box(props)} id={id}>
      <textarea
        id={id}
        data-bare
        rows={2}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => onValueChange(event.target.value)}
      />
    </FieldBox>
  );
}

/** Joins fields into one card with hairlines between them. */
export function FieldGroup({
  children,
  columns,
  ref,
}: {
  children: ReactNode;
  /** Side by side instead of stacked. */
  columns?: boolean;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} className="field-group" data-columns={columns}>
      {children}
    </div>
  );
}

/** A titled block for controls that are not text fields. */
export function FormSection({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={title} className="min-w-0">
      <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
        <p className="text-[14px] font-semibold">{title}</p>
        {aside ? <p className="text-[13px] text-muted-foreground">{aside}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** A thick, easy to grab slider. */
export function RangeSlider({
  value,
  min,
  max,
  step,
  label,
  onValueChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  onValueChange: (value: number) => void;
}) {
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      className="range-slider"
      style={{ "--fill": (value - min) / (max - min) } as CSSProperties}
      onChange={(event) => onValueChange(Number(event.target.value))}
    />
  );
}
