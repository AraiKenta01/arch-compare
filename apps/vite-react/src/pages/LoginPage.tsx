import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, api } from '../api.ts'
import { setToken } from '../auth.ts'
import { ErrorMessages } from '../components/ErrorMessages.tsx'
import { toMessages } from '../errorMessages.ts'
import { userQuery } from '../queries.ts'

export function LoginPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const login = useMutation({
    mutationFn: () => api.login(email, password),
    // 失敗したらメールは残し、パスワードだけ空にする。
    onError: () => setPassword(''),
    onSuccess: async (data) => {
      // ログインの応答をそのまま現在のユーザーにして、GET /api/user を省く。
      queryClient.setQueryData(userQuery(data.user.token).queryKey, data)
      setToken(data.user.token)
      await navigate('/')
    },
  })

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    login.mutate()
  }

  const messages =
    login.error instanceof ApiError && login.error.status === 401
      ? ['email or password is invalid']
      : toMessages(login.error)

  return (
    <div className="auth-page">
      <div className="container page">
        <div className="row">
          <div className="col-md-6 offset-md-3 col-xs-12">
            <h1 className="text-xs-center">Sign in</h1>

            <ErrorMessages messages={messages} />

            <form onSubmit={submit}>
              <fieldset className="form-group">
                <input
                  className="form-control form-control-lg"
                  type="text"
                  placeholder="Email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </fieldset>
              <fieldset className="form-group">
                <input
                  className="form-control form-control-lg"
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </fieldset>
              <button className="btn btn-lg btn-primary pull-xs-right" disabled={login.isPending}>
                Sign in
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
