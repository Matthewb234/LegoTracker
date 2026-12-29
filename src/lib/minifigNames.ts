const DESCRIPTOR_START = /, | with | \(/i;

function splitName(name: string) {
    const start = name.search(DESCRIPTOR_START);
    if (start <= 0) return { short: name, descriptor: null };
    return {
        short: name.slice(0, start),
        descriptor: name.slice(start).replace(/^[,\s]+/, ""),
    };
}

export function minifigLabels(names: string[]) {
    const labels = names.map(splitName);
    const counts = new Map<string, number>();
    for (const { short } of labels) counts.set(short, (counts.get(short) ?? 0) + 1);
    return labels.map(({ short, descriptor }) => ({
        short,
        descriptor: counts.get(short)! > 1 ? descriptor : null,
    }));
}
