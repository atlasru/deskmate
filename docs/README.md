# DeskMate GitHub Pages

Статический лендинг DeskMate без фреймворков и внешних зависимостей.

## Публикация

### Вариант 1 — папка `docs`

1. Скопируйте содержимое этой папки в `docs/` вашего репозитория.
2. Откройте **Settings → Pages**.
3. В разделе **Build and deployment** выберите **Deploy from a branch**.
4. Выберите ветку `main` и папку `/docs`.
5. Нажмите **Save**.

### Вариант 2 — отдельная ветка `gh-pages`

Поместите файлы в корень ветки `gh-pages`, затем выберите эту ветку в настройках Pages.

## Ссылки на GitHub

Сайт уже настроен для репозитория:

```text
https://github.com/atlasru/deskmate
```

Ожидаемый адрес GitHub Pages:

```text
https://atlasru.github.io/deskmate/
```

Кнопки репозитория, Issues и скачивания исходного ZIP формируются из объекта `SITE_CONFIG` в конце `index.html`:

```js
const SITE_CONFIG = {
  repositoryUrl: "https://github.com/atlasru/deskmate",
  defaultBranch: "main"
};
```

## Файлы

- `index.html` — весь сайт, стили и JavaScript.
- `favicon.svg` — иконка вкладки.
- `site.webmanifest` — метаданные сайта.
- `.nojekyll` — отключает обработку Jekyll.
- `robots.txt` — разрешает индексацию.
