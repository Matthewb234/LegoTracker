export class RebrickableError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function rebrickable<T>(path: string): Promise<T> {
  const res = await fetch(`https://rebrickable.com/api/v3/lego/${path}`, {
    headers: {
      Authorization: `key ${Deno.env.get('REBRICKABLE_KEY')}`
    }
  });
  if (!res.ok) {
    throw new RebrickableError(res.status, res.statusText);
  }
  return await res.json();
}
