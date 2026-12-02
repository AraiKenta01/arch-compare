const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'Asia/Tokyo' });

export const formatDate = (date: Date) => dateFormat.format(date);

export const articlePath = (slug: string) => `/article/${encodeURIComponent(slug)}`;

export const editorPath = (slug: string) => `/editor/${encodeURIComponent(slug)}`;
