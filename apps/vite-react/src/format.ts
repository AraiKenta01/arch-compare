const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'Asia/Tokyo',
})

export const formatDate = (iso: string) => dateFormat.format(new Date(iso))
