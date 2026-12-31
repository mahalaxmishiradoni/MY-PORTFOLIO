# Mahalaxmi Raju Shiradoni – Portfolio Management System

A complete personal portfolio website with a private admin dashboard.

Built with **FastAPI** (Python) · **MySQL** · **HTML / CSS / JavaScript**

---

## Project Structure

```
MY-PORTFOLIO/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── auth.py              # JWT authentication utilities
│   │   ├── database.py          # MySQL connection helpers
│   │   ├── routes/
│   │   │   ├── auth.py          # Login, password change
│   │   │   ├── profile.py       # Profile, photo, resume
│   │   │   ├── skills.py
│   │   │   ├── projects.py
│   │   │   ├── certificates.py
│   │   │   ├── education.py
│   │   │   ├── experience.py
│   │   │   ├── achievements.py
│   │   │   ├── contact.py
│   │   │   └── stats.py
│   │   └── utils/
│   │       └── file_handler.py  # Upload validation & storage
│   ├── uploads/                 # Uploaded files (auto-created)
│   │   ├── profile/
│   │   ├── certificates/
│   │   ├── projects/
│   │   └── resume/
│   ├── main.py                  # FastAPI application
│   ├── setup_admin.py           # One-time admin user setup
│   ├── requirements.txt
│   └── .env                     # ← Edit this with your DB credentials
│
├── database/
│   └── schema.sql               # Complete MySQL schema + seed data
│
├── frontend/
│   ├── index.html               # Public portfolio
│   ├── css/style.css
│   ├── js/
│   │   ├── api.js               # Backend API client
│   │   └── main.js              # Public page logic
│   ├── admin/
│   │   ├── login.html           # Admin login page
│   │   ├── index.html           # Admin dashboard
│   │   ├── css/admin.css
│   │   └── js/admin.js          # Dashboard logic
│   └── assets/images/
│
└── README.md
```

---

## Prerequisites

Before running the project, ensure you have:

| Requirement | Version |
|-------------|---------|
| Python      | 3.10+   |
| MySQL       | 8.0+    |
| pip         | latest  |

---

## Setup Instructions

### Step 1 – Clone / open the project

Open the `MY-PORTFOLIO` folder in your terminal.

---

### Step 2 – Configure the database

1. Start MySQL and open your MySQL client (MySQL Workbench, XAMPP, or command line).

2. Import the schema:

   ```sql
   source C:/MY-PORTFOLIO/database/schema.sql;
   ```

   Or via command line:

   ```bash
   mysql -u root -p < database/schema.sql
   ```

   This creates the `portfolio_db` database with all tables and seed data.

---

### Step 3 – Configure environment variables

Edit `backend/.env` and set your MySQL credentials:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_password_here
DB_NAME=portfolio_db
SECRET_KEY=change-this-to-a-long-random-string-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480
```

**Important:** Change `SECRET_KEY` to a long, random string before using the application.

---

### Step 4 – Install Python dependencies

```bash
cd backend
pip install -r requirements.txt
```

> On Windows you may need: `pip install -r requirements.txt --no-warn-script-location`

---

### Step 5 – Create the admin account

```bash
cd backend
python setup_admin.py
```

Enter a username (default: `admin`) and a secure password when prompted.

---

### Step 6 – Start the backend server

```bash
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at: **http://localhost:8000**

API documentation (Swagger): **http://localhost:8000/docs**

---

### Step 7 – Open the frontend

Open **http://localhost:8000** does not serve the frontend directly.
Since the frontend uses ES modules (`type="module"`), you need to serve it over HTTP.

**Option A – Python simple server (easiest):**

Open a second terminal:

```bash
cd frontend
python -m http.server 3000
```

Then open: **http://localhost:3000**

Admin dashboard: **http://localhost:3000/admin/login.html**

**Option B – VS Code Live Server extension:**

Right-click `frontend/index.html` → "Open with Live Server"

---

## Usage

### Public Portfolio
Navigate to `http://localhost:3000` to view the portfolio.
All sections load data from the backend API.

### Admin Dashboard
1. Go to `http://localhost:3000/admin/login.html`
2. Log in with your admin credentials.
3. Use the sidebar to manage:
   - Profile photo and information
   - Resume upload
   - Skills (add / edit / delete)
   - Projects (with screenshots)
   - Experience / Internships
   - Education records
   - Certificates (image or PDF)
   - Achievements
   - Contact messages

Changes appear on the public portfolio immediately after saving.

---

## Security Notes

- Passwords are hashed using bcrypt — never stored in plain text.
- All admin routes require a valid JWT token.
- File uploads are validated for type and size on the backend.
- Database queries use parameterized statements — SQL injection protected.
- The `.env` file contains secrets — never commit it to a public repository.
- Add `.env` to your `.gitignore` before pushing to GitHub.

---

## Resetting the Admin Password

If you forget your password, run setup again:

```bash
cd backend
python setup_admin.py
```

Enter the same username — it will update the password hash.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Database connection FAILED` | Check `.env` credentials and ensure MySQL is running |
| `CORS error` in browser | Make sure the backend is running on port 8000 |
| Images not showing | Check that `backend/uploads/` folders exist and backend is running |
| `401 Unauthorized` | Token expired — log out and log back in |
| ES module error | Serve frontend over HTTP, not by opening the file directly |

---

## Tech Stack

| Layer    | Technology |
|----------|-----------|
| Frontend | HTML5, CSS3, JavaScript (ES Modules) |
| Backend  | Python 3.10+, FastAPI 0.111 |
| Database | MySQL 8.0+ |
| Auth     | JWT (python-jose), bcrypt (passlib) |
| Files    | Server-side local storage |

---

## Contact

**Mahalaxmi Raju Shiradoni**
BCA Student · Aspiring Full-Stack Developer
KLE's SSMS BCA College, Athani
