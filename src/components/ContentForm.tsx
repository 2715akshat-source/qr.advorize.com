"use client";

import type { Field, QrType, Values } from "@/lib/qr/types";

/**
 * The "what does this code say" half of the studio.
 *
 * Every type describes its own fields, so this renders whatever it is given
 * rather than carrying a branch per type. Adding a QR type never touches this
 * file.
 */

function Label({ field }: { field: Field }) {
  return (
    <span className="mb-2 block text-[13px] text-muted">
      {field.label}
      {field.required && <span className="text-accent"> *</span>}
    </span>
  );
}

function Control({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: string | boolean | undefined;
  onChange: (v: string | boolean) => void;
}) {
  if (field.kind === "checkbox") {
    return (
      <label className="flex cursor-pointer items-center gap-3 py-1">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 accent-[var(--accent)]"
        />
        <span className="text-[15px]">{field.label}</span>
      </label>
    );
  }

  if (field.kind === "textarea") {
    return (
      <label className="block">
        <Label field={field} />
        <textarea
          className="field !rounded-2xl"
          rows={3}
          value={String(value ?? "")}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    );
  }

  if (field.kind === "select") {
    return (
      <label className="block">
        <Label field={field} />
        <select
          className="field"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        >
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <label className="block">
      <Label field={field} />
      <input
        className="field"
        type={field.kind}
        value={String(value ?? "")}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export default function ContentForm({
  type,
  values,
  onChange,
}: {
  type: QrType;
  values: Values;
  onChange: (key: string, value: string | boolean) => void;
}) {
  return (
    <div className="flex flex-wrap gap-4">
      {type.fields.map((field) => (
        <div
          key={field.key}
          /* Short fields pair up on desktop; anything else takes the row. */
          className={field.half ? "min-w-[180px] flex-1 basis-[45%]" : "w-full"}
        >
          <Control
            field={field}
            value={values[field.key]}
            onChange={(v) => onChange(field.key, v)}
          />
          {field.help && (
            <p className="mt-1.5 text-[12px] leading-snug text-muted">
              {field.help}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
