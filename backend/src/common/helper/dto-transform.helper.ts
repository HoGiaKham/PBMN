export function parseOptionalNumberArray(value: unknown): number[] | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const parse = (input: unknown): number | undefined => {
    if (typeof input === "number" && Number.isFinite(input)) {
      return Math.trunc(input);
    }

    if (typeof input === "string" && input.trim() !== "") {
      const parsed = Number(input.trim());
      if (Number.isFinite(parsed)) {
        return Math.trunc(parsed);
      }
    }

    return undefined;
  };

  let values: number[] = [];

  if (Array.isArray(value)) {
    values = value
      .map(parse)
      .filter((item): item is number => item !== undefined);
  } else if (typeof value === "string") {
    values = value
      .split(",")
      .map((item) => parse(item))
      .filter((item): item is number => item !== undefined);
  }

  if (values.length === 0) {
    return [];
  }

  return Array.from(new Set(values));
}

export function parseOptionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") {
      return true;
    }
    if (normalized === "false") {
      return false;
    }
  }

  return undefined;
}

