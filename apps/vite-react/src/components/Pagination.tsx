import { Link } from 'react-router'

export function Pagination({
  page,
  pageCount,
  tag,
}: {
  page: number
  pageCount: number
  tag: string | null
}) {
  if (pageCount <= 1) return null

  return (
    <ul className="pagination">
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => {
        const query = new URLSearchParams(tag ? { tag } : {})
        query.set('page', String(number))
        return (
          <li key={number} className={number === page ? 'page-item active' : 'page-item'}>
            <Link className="page-link" to={{ pathname: '/', search: `?${query}` }}>
              {number}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
