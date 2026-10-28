# ActivityMap API v0.1

Все endpoint, кроме `/health`, требуют `Authorization: Bearer <access_token>`.
В локальном режиме доступны три demo-токена из README. В Supabase-режиме они отвергаются.
Идентификаторы — UUID. Время — ISO 8601 с часовым поясом, ответы нормализованы к UTC.

| Метод | Endpoint | Назначение | Доступ |
|---|---|---|---|
| GET | `/health` | Статус процесса и режим авторизации | Любой |
| GET | `/me` | Свой профиль | Пользователь |
| GET | `/activities` | Предстоящие события | Пользователь |
| POST | `/activities` | Создать и опубликовать событие | Пользователь становится организатором этого события |
| GET | `/activities/{id}` | Детали, счётчики и своё участие | Пользователь |
| GET | `/me/activities` | Свои события и активные регистрации | Пользователь |
| POST | `/activities/{id}/join` | Вступить | Пользователь |
| POST | `/activities/{id}/leave` | Выйти до начала | Участник |
| POST | `/activities/{id}/cancel` | Отменить событие | Организатор этого события |
| GET | `/activities/{id}/participants` | Текущие участники | Организатор этого события |
| POST | `/activities/{id}/attendance/{user_id}/confirm` | Подтвердить приход | Организатор этого события |
| GET | `/activities/{id}/attendance-audit` | Журнал подтверждений и сбросов | Организатор этого события |

Списки поддерживают `limit` от 1 до 100 (по умолчанию 50) и `offset` от 0.
В `/activities` есть точный фильтр `category`, например `?category=study&limit=20`.
Первая версия возвращает общий список с координатами; bbox/radius-фильтр добавляется с картой.

## Создание события

Пример структуры; перед выполнением замени даты на будущие, в пределах 14 суток.

```json
{
  "title": "Algorithms meetup",
  "description": "Practice together",
  "category": "study",
  "location_name": "Sejong campus",
  "latitude": 37.5509,
  "longitude": 127.0743,
  "starts_at": "2026-10-29T18:00:00+09:00",
  "ends_at": "2026-10-29T20:00:00+09:00",
  "capacity": 10,
  "attendance_mode": "manual"
}
```

`organizer_id` назначается по авторизации, передать чужой ID нельзя.
`attendance_mode`: `none` или `manual`. У `manual` можно задать `check_in_opens_at`
и `check_in_closes_at`; иначе они равны началу минус 30 минут и концу события.
Начало окна включительно, конец исключительно. Конец окна не позже конца события.
У `none` параметры окна запрещены.

Join и Leave не требуют тела запроса. Подтверждение требует:

```json
{"reason": "Participant arrived at the venue"}
```

Успешное подтверждение возвращает `participation` и `already_confirmed`.
Повтор в открытом окне возвращает исходный результат с `already_confirmed: true`.
После закрытия окна запрос отклоняется, в том числе повторный; сохранённый результат доступен через детали события.
Новый check-in после отмены или завершения невозможен.

## Состояния

- `ActivityOut.status`: `upcoming`, `ongoing`, `completed`, `cancelled`.
- `my_participation.membership`: `joined` или `left`.
- Подтверждение прихода: `checked_in_at != null`, метод `manual` и `confirmed_by`.
- Отсутствие подтверждения: `checked_in_at: null`, без статуса NO_SHOW.
- Организатор не занимает место автоматически; для участия он тоже вызывает Join.
- Выход до старта снимает подтверждение, исходная отметка сохраняется в audit.
- Отмена закрывает операции, но сохраняет исторические регистрации/подтверждения.

## Ошибки

Ошибка бизнес-правила:

```json
{"detail": {"code": "activity_full", "message": "No places left"}}
```

| HTTP | Примеры code |
|---|---|
| 401 | `invalid_token` |
| 403 | `organizer_required` |
| 404 | `activity_not_found` |
| 409 | `already_joined`, `activity_full`, `activity_started`, `activity_cancelled`, `not_joined`, `check_in_closed`, `attendance_disabled`, `activity_completed` |
| 422 | `invalid_publication_time`, `invalid_check_in_window` |
| 503 | `auth_unavailable` |

Ошибки типов/длины/обязательных полей используют стандартный FastAPI `detail` со списком ошибок.
Frontend должен проверять HTTP status и оба варианта `detail`.
Машинный контракт доступен в `/openapi.json`, интерактивный — в `/docs`.
