import { MessageSquareText } from "lucide-react";
import { useAssetUrl, useBrand } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  const { data: brand } = useBrand();
  const { data: logo } = useAssetUrl(brand?.logo);
  return (
    <span className={cn("inline-flex items-center gap-2 font-extrabold tracking-tight", className)}>
      {logo ? (
        <img src={logo} alt="" className="h-9 w-9 rounded-xl object-cover" />
      ) : (
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-primary-foreground shadow-glow">
          <MessageSquareText className="h-5 w-5" />
        </span>
      )}
      <span className="text-lg">{brand?.name ?? "SMSJA"}</span>
    </span>
  );
}

export function AssetImage({ src, alt, className, fallback }: { src: string | null | undefined; alt: string; className?: string; fallback: string }) {
  const { data: url } = useAssetUrl(src);
  if (url) return <img src={url} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
  return (
    <span aria-hidden className={cn("grid place-items-center bg-brand font-bold text-primary-foreground", className)}>
      {fallback.slice(0, 1).toUpperCase()}
    </span>
  );
}
