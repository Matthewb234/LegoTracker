import { useState } from "react";
import { Package } from "lucide-react";
import { cn } from "cn";

const DARK_MODE_TILE_DIM = "dark:brightness-80";

type SetImageProps = {
    src: string | null | undefined;
    alt?: string;
    className?: string;
    iconClassName?: string;
};

export function SetImage({ src, alt = "", className, iconClassName }: SetImageProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const showImage = Boolean(src) && failedSrc !== src;

    return (
        <div className={cn("flex shrink-0 items-center justify-center overflow-hidden bg-white p-2", DARK_MODE_TILE_DIM, className)}>
            {showImage ? (
                <img
                    className="h-full w-full min-h-0 min-w-0 object-contain"
                    src={src!}
                    alt={alt}
                    loading="lazy"
                    onError={() => setFailedSrc(src ?? null)}
                />
            ) : (
                <Package className={cn("size-1/3 text-neutral-400", iconClassName)} aria-label={alt || undefined} />
            )}
        </div>
    );
}
