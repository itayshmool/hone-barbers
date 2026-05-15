import { useState } from "react";
import { submissions } from "@wix/forms";

interface FormField {
  label: string;
  target: string;
  required: boolean;
  componentType: string;
  identifier?: string;
  options?: { value: string; label: string }[];
}

interface ContactFormProps {
  formId: string;
  fields: FormField[];
}

export default function ContactForm({ formId, fields }: ContactFormProps) {
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (target: string, value: string) => {
    setFormData((prev) => ({ ...prev, [target]: value }));
    if (fieldErrors[target]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[target];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setFieldErrors({});

    try {
      const result = await submissions.createSubmission({
        formId,
        submissions: formData,
      });

      if (result.status === "PENDING" || result.status === "CONFIRMED") {
        setStatus("success");
        setFormData({});
      } else {
        setStatus("error");
      }
    } catch (err: unknown) {
      const violations =
        (err as { details?: { validationError?: { fieldViolations?: unknown[] } } })
          ?.details?.validationError?.fieldViolations ?? [];
      const errorMap: Record<string, string> = {};

      for (const v of violations) {
        const fieldErrs: { errorPath?: string; errorMessage?: string }[] =
          (v as { data?: { errors?: unknown[] } })?.data?.errors as
            | { errorPath?: string; errorMessage?: string }[]
            | undefined ?? [];
        for (const fe of fieldErrs) {
          if (fe.errorPath && !errorMap[fe.errorPath]) {
            errorMap[fe.errorPath] = fe.errorMessage ?? "Invalid value";
          }
        }
      }

      if (Object.keys(errorMap).length > 0) {
        setFieldErrors(errorMap);
        setStatus("idle");
      } else {
        setStatus("error");
      }
    }
  };

  if (status === "success") {
    return (
      <div className="contact-form__success">
        <h3>Message received.</h3>
        <p>
          Thanks for reaching out — we'll get back to you within one working day.
          For something urgent, give us a ring on 020 7403 0078.
        </p>
      </div>
    );
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      {fields.map((field) => {
        const value = formData[field.target] ?? "";
        const error = fieldErrors[field.target];
        const inputId = `field-${field.target}`;
        return (
          <div className="contact-form__field" key={field.target}>
            <label htmlFor={inputId} className="contact-form__label">
              {field.label}
              {field.required && <span className="contact-form__req">*</span>}
            </label>

            {field.componentType === "DROPDOWN" && field.options ? (
              <select
                id={inputId}
                value={value}
                onChange={(e) => handleChange(field.target, e.target.value)}
                required={field.required}
                className={`contact-form__input ${error ? "contact-form__input--error" : ""}`}
              >
                <option value="">Select…</option>
                {field.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : field.componentType === "TEXTAREA" ? (
              <textarea
                id={inputId}
                value={value}
                onChange={(e) => handleChange(field.target, e.target.value)}
                required={field.required}
                rows={4}
                className={`contact-form__input contact-form__textarea ${error ? "contact-form__input--error" : ""}`}
              />
            ) : (
              <input
                id={inputId}
                type={
                  field.componentType === "PHONE_INPUT"
                    ? "tel"
                    : field.identifier === "CONTACTS_EMAIL"
                      ? "email"
                      : "text"
                }
                value={value}
                onChange={(e) => handleChange(field.target, e.target.value)}
                required={field.required}
                className={`contact-form__input ${error ? "contact-form__input--error" : ""}`}
              />
            )}

            {error && <p className="contact-form__error">{error}</p>}
          </div>
        );
      })}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="contact-form__submit btn btn-primary"
      >
        {status === "submitting" ? "Sending…" : "Send Message"}
      </button>

      {status === "error" && (
        <p className="contact-form__error contact-form__error--global">
          Something went wrong. Please try again or email us directly.
        </p>
      )}
    </form>
  );
}
