# Наш маленький куточок

Приватний затишний застосунок для двох (вас і вашу дівчину): приємні запити, спільний список покупок і push-сповіщення на iPhone.
Дизайн збережений як у оригінальному файлі `МіньМіньМінь.html` (темна спокійна гама, округлі картки, три теми: сливовий, нічне небо, лісова хатинка).

## Технологічний стек

- React + TypeScript + Vite (фронтенд, PWA)
- Cloudflare Pages (фронтенд + Functions API)
- Cloudflare D1 (спільна база даних для двох пристроїв)
- Wrangler (локальний запуск та деплой)
- GitHub + GitHub Actions (репозиторій і автоматичний деплой)

## Основні можливості

- Головний екран «Для нас» з чотирма кнопками: 🍲 Кушать, ☕ Кава, 🍵 Чай, 🫂 Обіймашки.
- Натискання дівчиною створює запит на сервері, зберігає в історії та надсилає push-сповіщення вам (якщо підписано).
- Сторінка «Покупки»: спільний список, додавання, редагування, позначення виконаним, видалення — синхронізується через сервер (D1).
- Сторінка «Меню»: окремий спільний список страв із тими самими діями, синхронізований через сервер (D1).
- Нижня навігація, зручна для iPhone; безпечна зона екрана (safe-area).
- PWA: маніфест, service worker, встановлення на головний екран iPhone.
- Приватний доступ для двох: код пари, окремі облікові дані, без спільного пароля в коді.

## Що потрібно встановити (Windows)

Перевірте, чи є Git, Node.js і npm:

```powershell
git --version
node --version
npm --version
```

Якщо щось відсутнє, встановіть:
- Git: https://git-scm.com/download/win
- Node.js (з npm): https://nodejs.org/ (LTS)
- Wrangler (CLI Cloudflare): `npm install -g wrangler`

Після встановлення Node.js увійдіть у Cloudflare у терміналі:

```powershell
wrangler login
```

## Локальний запуск

1. Клонуйте репозиторій або розпакуйте архів у папку `min-min-min`.
2. У папці проєкту встановіть залежності:

```powershell
npm install
```

3. Скопіюйте приклад змінних середовища:

```powershell
copy .env.example .env
```

І відредагуйте `.env` (відкрийте у Блокнику):
- `VITE_API_URL` — у продакшені залиште порожнім (запити йдуть на той самий домен).
- Для локальної роботи з функціями через `wrangler pages dev` вкажіть `VITE_API_URL=http://localhost:8788`.
4. Створіть базу D1 локально та застосуйте міграцію:

```powershell
wrangler d1 create min-min-min
# скопіюйте отриманий database_id у wrangler.toml у поле database_id
wrangler d1 migrations apply min-min-min --local
```

5. Запустіть локально:

```powershell
npm run dev
```

Відкрийте http://localhost:5173. У режимі розробки без сервера дані зберігаються у `localStorage` браузера (додатимуться на пристрої).

## VAPID-ключі для push-сповіщень

Згенеруйте пару ключів (наприклад, через `web-push`):

```powershell
npm install -g web-push
web-push generate-vapid-keys --json
```

Ви отримаєте `publicKey` і `privateKey`:
- `publicKey` → додайте у Cloudflare Pages як `VAPID_PUBLIC_KEY`. Застосунок отримує його з API, тож дублювати його у build secrets не потрібно.
- `privateKey` → додайте як секрет Cloudflare `VAPID_PRIVATE_KEY` (тільки у Dashboard, ніколи не у git).

Для локального тестування push через `wrangler pages dev` задайте `VAPID_PUBLIC_KEY` і `VAPID_PRIVATE_KEY` у локальному `.dev.vars`. Для доставки push мають бути налаштовані обидва ключі, а партнер повинен увімкнути сповіщення у своєму браузері на кожному пристрої.

## Розгортання на Cloudflare Pages (потребує вашого підтвердження)

⚠️ За специфікацією (`МіньМіньМінь.md`) я НЕ публікую застосунок і не змінюю production-ресурси Cloudflare без вашого підтвердження.
Коли будете готові, повідомте мене — я задеплою або ви можете зробити це самі за інструкцією нижче.

### 1. GitHub-репозиторій

```powershell
git init
git add .
git commit -m "Початкова версія: Наш маленький куточок"
git branch -M main
git remote add origin https://github.com/<ваш-логін>/min-min-min.git
git push -u origin main
```

Створіть репозиторій `min-min-min` на github.com і замініть `<ваш-логін>`.

### 2. Cloudflare Pages + D1

1. Увійдіть у [Cloudflare Dashboard](https://dash.cloudflare.com).
2. **Workers & Pages → Create → Pages → Connect to Git** → GitHub → репозиторій `min-min-min`.
3. Налаштуйте збірку:
   - Framework preset: `None`
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/`
4. У налаштуваннях Pages проєкту під’єднаніть базу D1 `min-min-min` (встановлена кроком вище) до прив’язки `DB`.
5. Застосуйте всі нові міграції до production-бази: `wrangler d1 migrations apply min-min-min --remote`.
6. У **Settings → Variables and Secrets** налаштуйте пару VAPID: `VAPID_PUBLIC_KEY` і `VAPID_PRIVATE_KEY`. Застосунок перевіряє, що вони відповідають одне одному.
7. У **Settings → Functions** увімкніть Planned Routes, якщо потрібно.

Сайт буде доступний за адресою `https://min-min-min.<псевдонім>.pages.dev`.

### 3. GitHub Actions (автоматичний деплой)

У файл `.github/workflows/deploy.yml` вже додано workflow. У налаштуваннях GitHub-репозиторію (**Settings → Secrets and variables → Actions**) додайте секрети:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `VITE_API_URL`

При кожному `push` у гілку `main` застосунок збивається й деплоїться автоматично.
`VAPID_PUBLIC_KEY` і `VAPID_PRIVATE_KEY` мають бути налаштовані в середовищі Cloudflare Pages Functions.

## Встановлення на iPhone (PWA)

1. Відкрийте сайт у Safari.
2. Натисніть кнопку сподилу (⍥) → «На головний екран».
3. Запустіть застосунок з іконки на головному екрані.
4. Натисніть «Увімкнути сповіщення» та дозвольте сповіщення в системному вікні iPhone.

## Безпека

- Реальні ключі і токени зберігаються лише у Cloudflare Secrets / `.env` (локально), ніколи не в GitHub.
- Код пари не зберігається як спільний пароль у коді; кожен пристрій має своего користувача в приватному просторі пари.
- `.env` додано до `.gitignore`.

## Розробка поетапно (за МіньМіньМінь.md)

1. Огляд — зроблено: знайдено МіньМіньМінь.md (специфікацію) та МіньМіньМінь.html (дизайн), ініціалізовано Git.
2. Мобільний інтерфейс — зроблено: однаковий дизайн, нижня навігація, екран запитів і покупок, PWA.
3. Сервер і спільні дані — код Cloudflare Functions + D1 додано; потрібно створити D1 та підтвердити деплой.
4. PWA та push — маніфест, service worker, кнопка активації push додано; VAPID-ключі потрібно налаштувати.
5. GitHub і Cloudflare — репозиторій, workflow і інструкції підготовлені; production-деплой лише за вашим підтвердженням.

## Автори

Зроблено для нас двоєх 💜
