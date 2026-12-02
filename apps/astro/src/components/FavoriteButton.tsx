import { useStore } from '@nanostores/react';
import { actions } from 'astro:actions';
import { map } from 'nanostores';
import { useTransition } from 'react';

interface Favorite {
  favorited: boolean;
  count: number;
}

// 島どうしで状態を共有する(記事詳細にはボタンが2つある)。
// 書き込むのはブラウザでの操作後だけで、サーバー側では空のまま。
const $favorites = map<Record<string, Favorite>>({});

interface Props {
  slug: string;
  favorited: boolean;
  count: number;
  /** 一覧は数だけ、詳細は "Favorite Post (n)" のような文言付き */
  label?: 'Post' | 'Article';
}

export default function FavoriteButton({ slug, favorited, count, label }: Props) {
  const current = useStore($favorites)[slug] ?? { favorited, count };
  const [isPending, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      const { data, error } = await actions.setFavorite({ slug, favorited: !current.favorited });
      if (error?.code === 'UNAUTHORIZED') {
        window.location.assign('/login');
        return;
      }
      if (error) throw error;
      $favorites.setKey(slug, data);
    });

  const className = [
    'btn btn-sm',
    current.favorited ? 'btn-primary' : 'btn-outline-primary',
    label ? '' : 'pull-xs-right',
  ]
    .join(' ')
    .trim();

  return (
    <button type="button" className={className} onClick={toggle} disabled={isPending}>
      {label ? (
        <>
          ♥&nbsp; {current.favorited ? 'Unfavorite' : 'Favorite'} {label}{' '}
          <span className="counter">({current.count})</span>
        </>
      ) : (
        <>♥ {current.count}</>
      )}
    </button>
  );
}
