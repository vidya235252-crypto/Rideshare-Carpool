# Rideshare Carpooling System

A full-stack CRUD application built with HTML, CSS, JavaScript, FastAPI (Python), and MySQL.  
The system allows drivers to post rides, riders to book seats, and administrators to manage rides, bookings, and users through a responsive dashboard.

---

## Folder Structure

```bash
Rideshare-Carpool/
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── backend/
│   ├── main.py
│   ├── config.py
│   └── requirements.txt
│
├── database/
│   └── schema.sql
│
└── README.md
```

---

## Database Schema

```text
drivers
  id, name, phone, email, vehicle, license_no, password

riders
  id, name, phone, email, password

rides
  id, driver_id (FK), rider_id (FK),
  pickup_point, dropoff_point, departure_time,
  total_seats, seats_available,
  fare_per_seat, status

bookings
  booking_id, ride_id (FK), rider_id (FK),
  seats_booked, total_fare,
  booking_status, booked_at
```

---

## Features

### Driver Management
- Add, edit, and delete drivers
- Store vehicle and license information
- Driver authentication

### Rider Management
- Add, edit, and delete riders
- Rider authentication

### Ride Management
- Create rides
- Update ride details
- Delete rides
- Automatic seat tracking
- Ride status management:
  - Available
  - Full
  - Completed
  - Cancelled

### Booking System
- Book rides with seat selection
- Automatic fare calculation
- Real-time seat updates
- Booking cancellation
- Booking history tracking
- Revenue statistics
- Booking timestamps

### Dashboard
- Ride statistics
- Booking analytics
- API status monitoring
- Responsive dark UI

---

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- FastAPI
- Python

### Database
- MySQL

---

## Setup Instructions

### Step 1 — Install Requirements

Make sure you have:
- Python 3.10+
- MySQL 8+
- VS Code or any code editor

---

### Step 2 — Configure the Database

Open MySQL terminal:

```bash
mysql -u root -p
```

Create the database:

```sql
CREATE DATABASE carpooling_db;
```

Import the schema file:

```bash
mysql -u root -p carpooling_db < database/schema.sql
```

Verify:

```sql
USE carpooling_db;
SHOW TABLES;
```

---

### Step 3 — Configure Database Credentials

Open:

```text
backend/config.py
```

Update:

```python
DB_CONFIG = {
    "host": "localhost",
    "port": 3306,
    "user": "root",
    "password": "YOUR_PASSWORD",
    "database": "carpooling_db"
}
```

---

### Step 4 — Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

Installed packages:
- fastapi
- uvicorn
- mysql-connector-python
- pydantic

---

### Step 5 — Run the FastAPI Server

```bash
uvicorn main:app --reload
```

Backend URL:

```text
http://localhost:8000
```

Swagger API Documentation:

```text
http://localhost:8000/docs
```

---

### Step 6 — Run the Frontend

Open:

```text
frontend/index.html
```

using Live Server or any browser.

---

## Application Flow

```text
Frontend (HTML/CSS/JS)
        │
        │ fetch() requests
        ▼
FastAPI Backend (main.py)
        │
        │ SQL queries using mysql.connector
        ▼
MySQL Database
        │
        ▼
JSON response returned to frontend
```

---

## CRUD Operations Summary

| Operation | HTTP Method | Endpoint |
|-----------|-------------|----------|
| Create Ride | POST | /rides |
| Get Rides | GET | /rides |
| Update Ride | PUT | /rides/{id} |
| Delete Ride | DELETE | /rides/{id} |

Same structure applies for:
- /drivers
- /riders
- /bookings

---

## API Quick Reference

### Drivers

```text
GET    /drivers
POST   /drivers
PUT    /drivers/{id}
DELETE /drivers/{id}
```

### Riders

```text
GET    /riders
POST   /riders
PUT    /riders/{id}
DELETE /riders/{id}
```

### Rides

```text
GET    /rides
POST   /rides
PUT    /rides/{id}
DELETE /rides/{id}
```

### Bookings

```text
GET    /bookings
POST   /rides/{ride_id}/book
DELETE /bookings/{booking_id}
```

---

## UI Features

- Responsive dashboard
- Dark theme interface
- Animated cards
- Ride filtering
- Booking analytics
- Real-time updates

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| API offline | Make sure uvicorn server is running |
| MySQL connection error | Verify password in config.py |
| Module not found | Run pip install -r requirements.txt |
| Port 8000 busy | Use another port with uvicorn |
| Frontend not loading data | Check API URL in app.js |


