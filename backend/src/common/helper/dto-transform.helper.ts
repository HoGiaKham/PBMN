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

export function parseOptionalStringArray(
  value: unknown,
): string[] | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const normalize = (input: unknown): string | undefined => {
    if (typeof input === "string") {
      const trimmed = input.trim();
      return trimmed === "" ? undefined : trimmed;
    }

    if (typeof input === "number" && Number.isFinite(input)) {
      return Math.trunc(input).toString();
    }

    if (typeof input === "bigint") {
      return input.toString();
    }

    return undefined;
  };

  let values: string[] = [];

  if (Array.isArray(value)) {
    values = value
      .map(normalize)
      .filter((item): item is string => item !== undefined);
  } else if (typeof value === "string") {
    values = value
      .split(",")
      .map((item) => normalize(item))
      .filter((item): item is string => item !== undefined);
  } else {
    const normalized = normalize(value);
    if (normalized) {
      values = [normalized];
    }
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
