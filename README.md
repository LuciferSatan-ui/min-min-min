# Наш маленький куточок

Спільний улюблений куточок для двох: приємні запити і спільний список покупок.
Дизайн збережений як у оригінальному файлі `МіньМіньМінь` (три теми: сливовий, нічне небо, лісова хатинка).

## Що вміє

- Перемикання кольорової теми клавішами-кружочками угорі.
- Кнопки "Чого хочеться?" — кушать, кава, чай, обіймашки.
- Спільний список покупок — додати, змінити, видалити. Зберігається в браузері, так що не пропадає після оновлення сторінки.

## Розгортання на Cloudflare Pages

Потрібні облікові записи: GitHub і Cloudflare (вже є).

### 1. Завантажити на GitHub

```powershell
# у папці проєкту
git init
git add .
git commit -m "Початкова версія: Наш маленький куточок"

git branch -M main
git remote add origin https://github.com/<ваш-логін>/min-min-min.git
git push -u origin main
```

Створіть публічний репозиторій `min-min-min` на [github.com](https://github.com) і замініть `<ваш-логін>` на свій логін.

### 2. Підключити до Cloudflare Pages

1. Увійдіть у [Cloudflare Dashboard](https://dash.cloudflare.com).
2. Перейдіть у **Workers & Pages → Create → Pages**.
3. Оберіть **Connect to Git** → GitHub і виберіть репозиторій `min-min-min`.
4. Налаштування збірки:
   - Framework preset: `None`
   - Build command: `(порожнє)`
   - Build output directory: `.` (корінь проєкту)
   - Вкажіть `index.html` як головний файл (Pages підхопить автоматично).
5. Натисніть **Save and Deploy**.

Сайт буде доступний за адресою типу `https://min-min-min.<псевдонім>.pages.dev`.

### Локально (для тесту)

```powershell
npm install
npm run dev
```

Сайт відкриється на `http://localhost:5173`.

## Автори

Зроблено для нас двоєх 💜
