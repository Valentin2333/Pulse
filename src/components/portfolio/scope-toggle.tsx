import { SegmentedLinks } from "@/components/ui/segmented-links";
import type { Scope } from "./url";

/**
 * My book / All accounts as links (work before hydration, shareable). Hrefs are built on the
 * server so the URL stays the single source of truth.
 */
export function ScopeToggle({
  value,
  hrefs,
  counts,
  mineLabel = "My book",
  allLabel = "All accounts",
}: {
  value: Scope;
  hrefs: Record<Scope, string>;
  counts?: Partial<Record<Scope, number>>;
  mineLabel?: string;
  allLabel?: string;
}) {
  return (
    <SegmentedLinks<Scope>
      aria-label="Scope"
      value={value}
      options={[
        { value: "mine", label: mineLabel, count: counts?.mine, href: hrefs.mine },
        { value: "all", label: allLabel, count: counts?.all, href: hrefs.all },
      ]}
    />
  );
}
