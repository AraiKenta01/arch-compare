const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "Asia/Tokyo" });

export function formatDate(date: Date): string {
  return dateFormat.format(date);
}
