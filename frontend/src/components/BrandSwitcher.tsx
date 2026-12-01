import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBrandScope } from "@/hooks/useBrandScope";

const ALL = "all";

// Header control for agency users: work in one brand or all of them. Every
// page then shows that brand's posts, accounts, analytics, offers and media.
export default function BrandSwitcher() {
  const { t } = useTranslation();
  const { enabled, brands, currentBrandId, allLabelIsMine, selectBrand } = useBrandScope();

  if (!enabled) return null;

  const allLabel = allLabelIsMine ? t("agency.switcher.allMine", "All my brands") : t("agency.switcher.all", "All brands");

  return (
    <Select
      value={currentBrandId === null ? ALL : String(currentBrandId)}
      onValueChange={(v) => selectBrand(v === ALL ? null : Number(v))}
    >
      <SelectTrigger className="h-9 w-[180px]" aria-label={t("agency.switcher.label", "Brand")}>
        <SelectValue placeholder={allLabel} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {brands.map((b) => (
          <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
