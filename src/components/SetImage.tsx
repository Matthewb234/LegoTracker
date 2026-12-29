import { useState } from "react";
import { cn } from "cn";
import MinifigPlaceholder from "../assets/minifig-placeholder.svg?react";
import SetPlaceholder from "../assets/set-placeholder.svg?react";

const DARK_MODE_TILE_DIM = "dark:brightness-80";

type SetImageProps = {
    src: string | null | undefined;
    alt?: string;
    className?: string;
    iconClassName?: string;
    isFigure?: boolean;
};

export function SetImage({ src, alt = "", className, iconClassName, isFigure = false }: SetImageProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const Placeholder = isFigure ? MinifigPlaceholder : SetPlaceholder;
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
                <Placeholder
                    className={cn("size-3/5 text-neutral-400", iconClassName)}
                    role={alt ? "img" : undefined}
                    aria-label={alt || undefined}
                    aria-hidden={alt ? undefined : true}
                />
            )}
        </div>
    );
}
