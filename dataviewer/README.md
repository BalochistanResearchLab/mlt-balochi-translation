# balDataStudio: Professional Collaborative Dataset Validation Platform

## Project Overview

balDataStudio is a robust, cloud-native web application designed for collaborative dataset validation. It provides a streamlined workflow for teams to review, edit, and approve data entries (sentences) from CSV/TSV files, ensuring high-quality, human-verified datasets. The platform features distinct roles for Administrators and Validators, with a focus on data integrity, user experience, and scalability.

## Features

-   **User Authentication**: Secure login and signup for `Admin` and `Validator` roles.
-   **Cloud-Native Data Storage**: All datasets and validated entries are stored persistently in a PostgreSQL database (e.g., Supabase), eliminating reliance on local file storage.
-   **Admin Dashboard**:
    -   **Dataset Upload**: Admins can upload new CSV/TSV files directly to the database.
    -   **Validator Progress**: Monitor individual validator performance (submitted vs. approved entries).
    -   **Global Progress**: Track validation progress for each dataset with percentage completion.
    -   **Approval Queue**: Review and approve/reject validator submissions.
    -   **Unified Export**: Download a single, master CSV file (`bal_datasets.csv`) containing all admin-approved entries from various source datasets.
-   **Validator Workspace**:
    -   **Dataset Selection**: Validators can choose which dataset to work on.
    -   **Sentence-by-Sentence Validation**: Intuitive interface for reviewing and editing individual data entries.
    -   **Smart Filtering**: Automatically hides already validated or pending entries, ensuring validators only see unaddressed tasks.
    -   **Pagination**: Efficiently loads 100 entries at a time for optimal performance.
    -   **Real-time Feedback**: Instant toast notifications for actions and errors.
-   **Responsive Design**: Optimized for seamless experience across all devices, from desktop to mobile.

## Architecture

-   **Backend**: FastAPI (Python) for high-performance, asynchronous API endpoints.
-   **Database**: PostgreSQL (e.g., Supabase) managed via SQLAlchemy ORM for data persistence and integrity.
-   **Frontend**: Vue 3 (JavaScript) for a dynamic and responsive user interface, styled with Tailwind CSS.
-   **Deployment**: Designed for easy deployment on DigitalOcean App Platform with PostgreSQL or Supabase for the database.

## Local Setup

Follow these steps to get balDataStudio running on your local machine.

### Prerequisites

-   Python 3.8+
-   `pip` (Python package installer)
-   A Supabase project (optional, but recommended for persistent data)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/balDataStudio.git
cd balDataStudio
```

### 2. Set up Virtual Environment

```bash
python3 -m venv myenv
source myenv/bin/activate  # On Windows: myenv\Scripts\activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Database Connection

Create a `.env` file in the root of your project (same directory as `main.py`) and add your Supabase connection string:

```
DATABASE_URL="postgresql://postgres.[YOUR_ID]:[YOUR_PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require"
```

**Important**:
-   Replace `[YOUR_ID]`, `[YOUR_PASSWORD]`, and `[REGION]` with your actual Supabase credentials.
-   Ensure you are using the **Connection Pooler (Port 6543)** URI from your Supabase dashboard.
-   If your password contains special characters, ensure it's URL-encoded or use a simpler password.

### 5. Run the Application

```bash
uvicorn main:app --reload
```

The application will be accessible at `http://localhost:8000`.

### 6. Create an Admin User

You need an admin user to upload datasets and manage the platform.

```bash
python create_admin.py admin admin123
```
(You can change `admin` and `admin123` to your desired username and password).

You can also set `ADMIN_USERNAME` and `ADMIN_PASSWORD` before startup to create the first admin automatically when no admin exists.

## Usage

### Admin Workflow

1.  **Login**: Go to `http://localhost:8000` and log in with your admin credentials.
2.  **Upload Datasets**: Click "Upload CSV" in the top right. Select a CSV/TSV file. Its rows will be parsed and stored in the database.
3.  **Monitor Progress**: View validator statistics and overall dataset progress.
4.  **Review Submissions**: In the "Approval Queue," review entries submitted by validators. You can edit the content directly in the text areas if further corrections are needed.
5.  **Approve Entries**: Click "Approve" to finalize a corrected entry. This entry will be added to the master `bal_datasets.csv` (which is generated dynamically from approved rows in the database).
6.  **Download Final CSV**: Click "Download Final CSV" to get the complete, human-verified dataset.

### Validator Workflow

1.  **Sign Up**: If you don't have an account, click "New user? Create account" on the login page to register as a validator.
2.  **Login**: Log in with your validator credentials.
3.  **Select Dataset**: Choose a dataset from the dropdown menu in the top left.
4.  **Validate Entries**: Review the displayed sentences. Edit any text areas to correct errors.
5.  **Submit Correction**: Click "Submit Correction". The corrected entry is sent to the admin for approval, and a new unvalidated entry appears for you to work on.

## Deployment to DigitalOcean App Platform

This project includes a DigitalOcean App Platform spec at `.do/app.yaml`.

1.  **Push to GitHub**: Commit and push the project to a GitHub repository. Do not commit `.env`, `myenv/`, `__pycache__/`, local SQLite files, or uploaded dataset files.
2.  **Update `.do/app.yaml`**: Replace `your-github-username/dataviewer` with your real GitHub repo path.
3.  **Create the App**:
    -   In the DigitalOcean dashboard, create a new App Platform app from your GitHub repo.
    -   Or use the CLI:

```bash
doctl apps create --spec .do/app.yaml
```

4.  **Configure Environment Variables**:
    -   `DATABASE_URL`: PostgreSQL connection string from DigitalOcean Managed PostgreSQL or Supabase.
    -   `ADMIN_USERNAME`: initial admin username.
    -   `ADMIN_PASSWORD`: initial admin password.
    -   `APP_ENV`: `production`.

5.  **Deploy**: DigitalOcean will run:

```bash
pip install -r requirements.txt
gunicorn -w 1 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:$PORT
```

### Database Notes

-   For DigitalOcean Managed PostgreSQL, copy the connection string from the database dashboard and use it as `DATABASE_URL`.
-   For Supabase, use the pooler connection string with `sslmode=require`.
-   The app creates database tables automatically at startup.
-   `ADMIN_USERNAME` and `ADMIN_PASSWORD` are only used to create the first admin when no admin exists.

## Contributing

Feel free to fork the repository, make improvements, and submit pull requests.

## License

This project is open-source and available under the MIT License.

---
Enjoy building high-quality datasets with balDataStudio!
