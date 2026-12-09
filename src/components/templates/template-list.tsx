import Link from "next/link";
import { route } from "@/components/shell/nav-config";
import { cn } from "@/components/ui/cn";
import type { EmailTemplate, EmailTemplateKey } from "@/lib/domain/types";
import { CATEGORY_ORDER, categoryIcon, categoryLabel } from "./categories";

/** Library grouped by category. Each item is a link (selection lives in the URL). */
export function TemplateList({
  templates,
  selected,
  hrefFor,
  suggestedCounts,
}: {
  templates: EmailTemplate[];
  selected: EmailTemplateKey;
  hrefFor: (key: EmailTemplateKey) => string;
  /** How many of the user's accounts each template is currently suggested for. */
  suggestedCounts: Partial<Record<EmailTemplateKey, number>>;
}) {
  return (
    <nav aria-label="Email templates" className="flex flex-col gap-4">
      {CATEGORY_ORDER.map((category) => {
        const items = templates.filter((t) => t.category === category);
        if (items.length === 0) return null;
        const Icon = categoryIcon[category];
        return (
          <section key={category} aria-labelledby={`cat-${category}`}>
            <h2 id={`cat-${category}`} className="eyebrow mb-1.5 flex items-center gap-1.5 px-2.5">
              <Icon className="size-3.5" aria-hidden="true" />
              {categoryLabel[category]}
            </h2>
            <ul className="flex flex-col gap-0.5">
              {items.map((t) => {
                const active = t.key === selected;
                const count = suggestedCounts[t.key] ?? 0;
                return (
                  <li key={t.key}>
                    <Link
                      href={route(hrefFor(t.key))}
                      scroll={false}
                      replace
                      aria-current={active ? "page" : undefined}
                      data-testid="template-item"
                      className={cn(
                        "focus-ring group relative flex flex-col gap-0.5 rounded-lg border px-2.5 py-2 transition-colors duration-150",
                        active
                          ? "border-line bg-surface shadow-xs"
                          : "border-transparent hover:bg-hover",
                      )}
                    >
                      {active ? (
                        <span
                          className="absolute top-2.5 bottom-2.5 -left-px w-0.5 rounded-full bg-accent"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "truncate font-medium text-small",
                            active ? "text-fg" : "text-fg-muted group-hover:text-fg",
                          )}
                        >
                          {t.name}
                        </span>
                        {count > 0 ? (
                          <span
                            className="tabular shrink-0 rounded-full bg-accent-soft px-1.5 font-semibold text-accent-fg text-micro leading-4.5"
                            title={`Suggested for ${count} of your accounts`}
                          >
                            {count}
                            <span className="sr-only"> of your accounts suggested</span>
                          </span>
                        ) : null}
                      </span>
                      <span className="line-clamp-2 text-caption text-fg-subtle">
                        {t.description}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}
