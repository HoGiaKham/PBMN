export interface DefaultJob {
  trigger: "auto" | "manually";
  userId?: string;
}
