// data-submit-form を持つリンクを押したら、指定したIDのフォームを送信する(ログアウトを POST にするため)。
// 拡張ナビゲーションでDOMが差し替わっても効くように window で受け、Blazor のリンク処理より先に既定の動作を止める。
window.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-submit-form]');
    if (!link) {
        return;
    }
    event.preventDefault();
    document.getElementById(link.dataset.submitForm)?.requestSubmit();
}, true);
