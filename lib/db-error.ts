// Drizzle wraps driver errors in DrizzleQueryError, so the
// PostgreSQL error details are on `error.cause`.
export function isUniqueViolation(
  error: unknown,
  constraintName: string
) {
  if (!(error instanceof Error)) return false;

  const cause = error.cause as
    | { code?: string; constraint_name?: string }
    | undefined;

  return (
    cause?.code === "23505" &&
    cause.constraint_name === constraintName
  );
}
