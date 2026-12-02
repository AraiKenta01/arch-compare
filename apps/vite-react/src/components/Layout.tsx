import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from 'react-router'
import { clearToken } from '../auth.ts'
import { useCurrentUser } from '../queries.ts'

export function Layout() {
  const user = useCurrentUser()
  const navigate = useNavigate()

  async function signOut() {
    // 先に移動して画面を確定させる。編集画面に居たままトークンを消すと /login へ飛ばされるため。
    // flushSync がないと、画面の切り替えより先にトークンの変更が描画される。
    await navigate('/', { flushSync: true })
    clearToken()
  }

  return (
    <>
      <nav className="navbar navbar-light">
        <div className="container">
          <Link className="navbar-brand" to="/">
            conduit
          </Link>
          <ul className="nav navbar-nav pull-xs-right">
            <li className="nav-item">
              <NavLink className="nav-link" to="/" end>
                Home
              </NavLink>
            </li>
            {user ? (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/editor" end>
                    New Article
                  </NavLink>
                </li>
                <li className="nav-item">
                  <Link
                    className="nav-link"
                    to="/"
                    onClick={(event) => {
                      event.preventDefault()
                      void signOut()
                    }}
                  >
                    Sign out ({user.username})
                  </Link>
                </li>
              </>
            ) : (
              <li className="nav-item">
                <NavLink className="nav-link" to="/login">
                  Sign in
                </NavLink>
              </li>
            )}
          </ul>
        </div>
      </nav>

      <Outlet />

      <footer>
        <div className="container">
          <Link to="/" className="logo-font">
            conduit
          </Link>
          <span className="attribution">
            An interactive learning project. Code &amp; design licensed under MIT.
          </span>
        </div>
      </footer>
      <ScrollRestoration />
    </>
  )
}
