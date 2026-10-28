# Проверка версии 0.1.0

Проверено 28 октября 2026 года в Linux, Python 3.12.14.

| Проверка | Результат |
|---|---|
| `python -m pytest -q` | 47 passed |
| `python -m ruff check .` | All checks passed |
| Компиляция Python-модулей | Успешно |
| Запуск uvicorn с `.env.example` | Успешно |
| HTTP `/health`, `/docs`, `/openapi.json` | 200 OK |
| OpenAPI | 3.1.0, 11 paths, 12 operations |
| `scripts/demo_flow.py` через настоящий локальный HTTP-сервер | PASS |
| Конкурентные запросы на последнее место | Один принят, один отклонён, joined_count = 1 |
| Повторное подтверждение | Один результат и исходный timestamp |
| JWT | Локальные RSA-подписи: валидный токен принят; чужая подпись/issuer/audience/role/expiration отвергнуты |
| Генерация PostgreSQL SQL из моделей | Успешно, миграция включена |

Одна deprecation warning тестового клиента Starlette/httpx не влияет на результат тестов.
Windows-инструкция подготовлена, но запуск на Windows в этой среде не выполнялся.
PostgreSQL/Supabase, реальные пользователи Auth, телефон и RFID пока не проверялись.

## HTTP-сценарий

1. Создать событие на один час вперёд с открытым окном ручного check-in.
2. Join от отдельного участника: Joined, checked_in_at = null.
3. Проверить наличие события в My Activities.
4. Организатор подтверждает приход.
5. Повторить подтверждение: already_confirmed = true, исходный timestamp сохранён.
6. Проверить joined_count = 1 и checked_in_count = 1.

Demo-данные и локальная база в архив исходников не включены.
