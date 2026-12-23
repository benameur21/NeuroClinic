# NeuroClinic — Medical Clinic Management System

NeuroClinic is a full-stack web application designed to manage the daily operations of a medical clinic. It provides a centralized platform for managing patients, doctors, appointments, medical records, and prescriptions.

The application is developed using the MERN stack and implements authentication and role-based access control for administrators, doctors, receptionists, and patients.

---

## 1. Project Overview

The main objective of NeuroClinic is to simplify clinic administration and organize interactions between medical staff and patients.

The system provides different functionalities according to four user roles:

- **Administrator:** Manages users and oversees clinic operations.
- **Doctor:** Accesses assigned patients and manages appointments and medical information.
- **Receptionist:** Manages patient registration, doctor assignments, and appointments.
- **Patient:** Accesses personal information and available medical services.

## 2. Technologies Used

### Frontend
- React 19
- Vite
- React Router
- Redux Toolkit
- Axios
- Lucide React

### Backend
- Node.js
- Express 5
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- CORS
- dotenv

### Deployment
- MongoDB Atlas — Cloud database hosting.
- Render — Backend API hosting.
- Vercel — Frontend hosting.

## 3. Main Features

### Authentication and Authorization
- User registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected routes.
- Role-based access control.

### Patient Management
- Create, view, update, and delete patient records.
- Assign patients to one or multiple doctors.
- Search and manage patient information.

### Doctor Management
- Create and manage doctor accounts.
- Manage doctor specialties.
- Manage doctor-patient assignments.

### Appointment Management
- Create, view, update, and delete appointments.
- Associate appointments with patients and doctors.
- Manage appointment status and consultation notes.
- Apply role-based access restrictions.

### Medical Records
- Create and manage medical records.
- Associate records with relevant patients and doctors.
- Retrieve records according to user permissions.

### Prescription Management
- Create, view, update, and delete prescriptions.
- Associate prescriptions with relevant medical information.

## 4. User Roles and Permissions

| Role | Responsibilities |
|---|---|
| Admin | Manages users, doctors, patients, appointments, medical records, and prescriptions. |
| Doctor | Manages assigned patients, appointments, and medical information. |
| Receptionist | Registers patients, assigns doctors, and manages appointments. |
| Patient | Accesses personal information and personal medical services. |

Authorization is enforced by backend middleware to restrict access to protected resources.

## 5. Database Design

NeuroClinic uses MongoDB with Mongoose. The database contains five main collections:

| Collection | Description |
|---|---|
| Users | Stores account information, credentials, roles, and doctor-related information. |
| Patients | Stores patient information and doctor assignments. |
| Appointments | Stores appointment details and patient/doctor references. |
| MedicalRecords | Stores medical record information. |
| Prescriptions | Stores prescription information and related references. |

### Main Relationships

- Doctors can be assigned to multiple patients.
- Patients can be assigned to multiple doctors.
- Appointments reference patients and doctors.
- Medical records are associated with patients and doctors.
- Prescriptions reference their related medical information.

Mongoose references are used to manage relationships between collections.

## 6. Project Architecture

The repository is organized into two main applications:

```text
NeuroClinic/
│
├── BACKEND/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── server.js
│   ├── package.json
│   └── .env
│
├── FRONTEND/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── store/
│   │   └── ...
│   ├── package.json
│   └── .env
│
└── README.md
```

## 7. Installation and Configuration

### Prerequisites

- Node.js and npm.
- Git.
- A MongoDB Atlas account or a local MongoDB instance.

### Step 1 — Clone the Repository

```bash
git clone https://github.com/benameur21/NeuroClinic.git

cd NeuroClinic
```

### Step 2 — Configure the Backend

Navigate to the backend directory:

```bash
cd BACKEND
npm install
```

Create a `.env` file inside `BACKEND`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
```

Replace the example values with your own configuration.

Start the backend development server:

```bash
npm run dev
```

The API will be available at:

```text
http://localhost:5000
```

### Step 3 — Configure the Frontend

Open another terminal from the project root:

```bash
cd FRONTEND
npm install
```

Create a `.env` file inside `FRONTEND`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will be available at:

```text
http://localhost:5173
```

### Step 4 — Build and Validate the Frontend

To generate the production build:

```bash
npm run build
```

To run ESLint:

```bash
npm run lint
```

To preview the production build locally:

```bash
npm run preview
```

## 8. API Structure

The backend exposes RESTful endpoints organized by resource.

| Resource | Base Route |
|---|---|
| Authentication | `/api/auth` |
| Patients | `/api/patients` |
| Appointments | `/api/appointments` |
| Medical Records | `/api/medical-records` |
| Prescriptions | `/api/prescriptions` |
| Users and Doctors | `/api/users` |

The API uses standard HTTP methods:

- `GET` — Retrieve resources.
- `POST` — Create resources.
- `PUT` — Update resources.
- `DELETE` — Delete resources.

Protected endpoints require a valid JWT token in the Authorization header:

```text
Authorization: Bearer <token>
```

## 9. Cloud Deployment

NeuroClinic is deployed using three cloud services.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend API | Render |
| Database | MongoDB Atlas (M0) |

### Production URLs

**Frontend Application**

https://neuro-clinic-coral.vercel.app

**Backend API**

https://neuroclinic-fprj.onrender.com

**GitHub Repository**

https://github.com/benameur21/NeuroClinic

### Production Environment Variables

The application uses environment variables to separate configuration from source code.

**Backend — Render**

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string. |
| `JWT_SECRET` | Secret used to sign JWT tokens. |
| `PORT` | Port provided by the hosting platform. |

**Frontend — Vercel**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL. |

Production configuration is managed through the respective cloud platform dashboards.

## 10. Security

The application implements several security measures:

- Password hashing using bcryptjs.
- JWT-based user authentication.
- Protected backend routes.
- Role-based authorization.
- Input validation.
- Environment variables for sensitive configuration.
- CORS configuration to control permitted frontend origins.

Sensitive credentials and `.env` files must not be committed to the Git repository.

## 11. Future Improvements

Potential future enhancements include:

- Email notifications and appointment reminders.
- Advanced reporting and analytics.
- Medical document uploads.
- Additional dashboard statistics.
- Improved appointment scheduling features.

## 12. Author and Project Information

**Project Name:** NeuroClinic — Medical Clinic Management System

**Architecture:** MERN Stack

**Frontend:** React and Vite

**Backend:** Node.js and Express

**Database:** MongoDB

**Project Repository:** [GitHub — NeuroClinic](https://github.com/benameur21/NeuroClinic)

**Project Type:** Academic Full-Stack Web Development Project