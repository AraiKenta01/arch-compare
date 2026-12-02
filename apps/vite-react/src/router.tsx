import { createBrowserRouter, redirect } from 'react-router'
import { getToken } from './auth.ts'
import { Layout } from './components/Layout.tsx'
import { ArticlePage } from './pages/ArticlePage.tsx'
import { EditorPage } from './pages/EditorPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { NotFoundPage } from './pages/NotFoundPage.tsx'

function requireAuth() {
  if (!getToken()) throw redirect('/login')
}

export const router = createBrowserRouter([
  {
    Component: Layout,
    children: [
      { index: true, Component: HomePage },
      { path: 'article/:slug', Component: ArticlePage },
      { path: 'login', Component: LoginPage },
      {
        middleware: [requireAuth],
        children: [
          { path: 'editor', Component: EditorPage },
          { path: 'editor/:slug', Component: EditorPage },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
