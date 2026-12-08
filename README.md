# Vistula Task Manager Extended

Task manager with **categories**, built with HTML, CSS and JavaScript, using **Supabase** (PostgreSQL + REST API) as the database and **GitHub Pages** for hosting. No separate backend server.

**Student ID:** 73380
**Course:** Team Project – IT, Vistula University

🔗 **Live application:** https://vadym73380.github.io/vistula-task-manager-extended/
📊 **Statistics page:** https://vadym73380.github.io/vistula-task-manager-extended/statistics.html
ℹ️ **info.json:** https://vadym73380.github.io/vistula-task-manager-extended/info.json

## Features

- Display, create, edit and delete tasks
- Mark tasks as completed / incomplete
- Display and create categories
- Assign a category to a task and change it later
- Category name shown next to every task
- Filter by category and by completion status (both can be combined, e.g. only incomplete *University* tasks)
- The REST request used for the current filter is shown above the task list
- Statistics page (implemented by my partner via Pull Request)

All data is stored in Supabase and stays after refreshing the page.

## Files

| File | Purpose |
|---|---|
| `index.html` | Main page |
| `app.js` | Task and category logic (CRUD, filters) |
| `api.js` | Helper for calling the Supabase REST API |
| `style.css` | Styles |
| `statistics.html` | Statistics page (partner's Pull Request) |
| `config.json` | Public Supabase configuration (URL + anon key) |
| `info.json` | Application information |
| `database.sql` | SQL to create the tables, relationship, RLS policies and sample data |

## Database structure

**categories**

| Column | Type | Rules |
|---|---|---|
| `id` | BIGINT | Primary key, generated automatically |
| `name` | TEXT | Required, unique |

**tasks**

| Column | Type | Rules |
|---|---|---|
| `id` | BIGINT | Primary key, generated automatically |
| `title` | TEXT | Required |
| `description` | TEXT | Optional |
| `completed` | BOOLEAN | Default `false` |
| `category_id` | BIGINT | Foreign key → `categories.id` |

### Relationship between tasks and categories

**One-to-many:** one category can contain many tasks, and each task belongs to one category.
It is implemented with the foreign key `tasks.category_id` that references `categories.id`.
If a category is deleted, its tasks stay and their `category_id` becomes `NULL` (`ON DELETE SET NULL`).

Because of the foreign key, Supabase can join the tables in one request:
`GET /tasks?select=*,categories(name)` returns every task together with its category name.

### Row Level Security

RLS is enabled on both tables. The policies in `database.sql` allow the public `anon` role to read, insert, update and delete rows in these demo tables (categories: read and insert only). Only the public anon key is used in the browser; no service role key or database password is published.

## Example REST API requests

Base URL: `https://YOUR-PROJECT-ID.supabase.co/rest/v1`
Headers for every request: `apikey: <anon key>` and `Authorization: Bearer <anon key>`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/categories?select=*` | Retrieve all categories |
| POST | `/categories` | Create a category – body `{"name": "Sport"}` |
| GET | `/tasks?select=*,categories(name)` | Retrieve tasks with category names |
| GET | `/tasks?category_id=eq.1` | Tasks from category 1 |
| GET | `/tasks?completed=eq.false` | Incomplete tasks |
| GET | `/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false` | Incomplete tasks from category 1 |
| POST | `/tasks` | Create a task |
| PATCH | `/tasks?id=eq.1` | Update a task, including its category – body `{"title": "...", "category_id": 2}` |
| DELETE | `/tasks?id=eq.1` | Delete a task |

curl examples:

```bash
URL=https://YOUR-PROJECT-ID.supabase.co/rest/v1
KEY=YOUR-PUBLIC-ANON-KEY

curl "$URL/categories?select=*" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"

curl -X POST "$URL/categories" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" -d '{"name": "Sport"}'

curl "$URL/tasks?select=*,categories(name)" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"

curl "$URL/tasks?category_id=eq.1" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"

curl "$URL/tasks?completed=eq.false" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"

curl -X PATCH "$URL/tasks?id=eq.1" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" -d '{"completed": true, "category_id": 2}'
```

## Running

1. Create a Supabase project and run `database.sql` in the SQL Editor.
2. Put the project URL and the **anon public** key into `config.json`.
3. Locally: `python3 -m http.server 8000` and open `http://localhost:8000` (opening `index.html` directly from disk will not load `config.json`).
4. Deployment: GitHub repo → Settings → Pages → Deploy from branch `main` / root.

## Team collaboration (Pull Requests)

- Partner's PR in this repository (`statistics.html`): pending – partner's Pull Request not submitted yet
- My PR in partner's repository: https://github.com/EmirShadybekov73429/vistula-task-manager-extended/pull/1 (submitted, awaiting merge)
