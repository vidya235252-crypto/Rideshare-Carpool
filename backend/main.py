

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import mysql.connector
from mysql.connector import Error
from datetime import datetime
from config import DB_CONFIG

app = FastAPI(title="Carpooling Coordinator API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except Error as e:
        raise HTTPException(status_code=500, detail=f"DB connection failed: {e}")




class DriverCreate(BaseModel):
    name:       str
    phone:      str
    email:      str
    vehicle:    str
    license_no: str
    password:   str

class DriverUpdate(BaseModel):
    name:       Optional[str] = None
    phone:      Optional[str] = None
    email:      Optional[str] = None
    vehicle:    Optional[str] = None
    license_no: Optional[str] = None

class RiderCreate(BaseModel):
    name:     str
    phone:    str
    email:    str
    password: str

class RiderUpdate(BaseModel):
    name:  Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None

class RideCreate(BaseModel):
    driver_id:       int
    rider_id:        Optional[int] = None
    pickup_point:    str
    dropoff_point:   str
    departure_time:  str
    total_seats:     int = 3
    seats_available: int = 3
    fare_per_seat:   float
    status:          str = "available"

class RideUpdate(BaseModel):
    driver_id:       Optional[int]   = None
    rider_id:        Optional[int]   = None
    pickup_point:    Optional[str]   = None
    dropoff_point:   Optional[str]   = None
    departure_time:  Optional[str]   = None
    total_seats:     Optional[int]   = None
    seats_available: Optional[int]   = None
    fare_per_seat:   Optional[float] = None
    status:          Optional[str]   = None

class LoginData(BaseModel):
    email:    str
    password: str
    role:     str

class BookRide(BaseModel):
    rider_id: int
    seats:    int = 1



@app.get("/")
def root():
    return {"message": "Carpooling Coordinator API is running"}



@app.post("/login")
def login(data: LoginData):
    conn   = get_db()
    cursor = conn.cursor(dictionary=True)
    table  = "drivers" if data.role == "driver" else "riders"
    cursor.execute(f"SELECT * FROM {table} WHERE email=%s AND password=%s",
                   (data.email, data.password))
    user = cursor.fetchone()
    cursor.close(); conn.close()
    if user:
        return {
            "success": True,
            "message": f"{data.role.capitalize()} login successful",
            "user": {"id": user["id"], "name": user["name"], "email": user["email"]}
        }
    raise HTTPException(status_code=401, detail="Invalid email or password")



@app.get("/drivers")
def get_all_drivers():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM drivers ORDER BY created_at DESC")
    drivers = cursor.fetchall()
    cursor.close(); conn.close()
    return drivers

@app.post("/drivers", status_code=201)
def create_driver(driver: DriverCreate):
    conn = get_db()
    cursor = conn.cursor()
    sql = "INSERT INTO drivers(name,phone,email,vehicle,license_no,password) VALUES(%s,%s,%s,%s,%s,%s)"
    try:
        cursor.execute(sql, (driver.name, driver.phone, driver.email,
                             driver.vehicle, driver.license_no, driver.password))
        conn.commit()
        new_id = cursor.lastrowid
    except Error as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close(); conn.close()
    return {"message": "Driver added", "id": new_id}

@app.put("/drivers/{driver_id}")
def update_driver(driver_id: int, data: DriverUpdate):
    fields = {k: v for k, v in data.dict().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [driver_id]
    conn = get_db(); cursor = conn.cursor()
    cursor.execute(f"UPDATE drivers SET {set_clause} WHERE id = %s", values)
    conn.commit()
    affected = cursor.rowcount
    cursor.close(); conn.close()
    if affected == 0:
        raise HTTPException(status_code=404, detail="Driver not found")
    return {"message": "Driver updated"}

@app.delete("/drivers/{driver_id}")
def delete_driver(driver_id: int):
    conn = get_db(); cursor = conn.cursor()
    cursor.execute("DELETE FROM drivers WHERE id = %s", (driver_id,))
    conn.commit()
    affected = cursor.rowcount
    cursor.close(); conn.close()
    if affected == 0:
        raise HTTPException(status_code=404, detail="Driver not found")
    return {"message": "Driver deleted"}



@app.get("/riders")
def get_all_riders():
    conn = get_db(); cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM riders ORDER BY created_at DESC")
    riders = cursor.fetchall()
    cursor.close(); conn.close()
    return riders

@app.post("/riders", status_code=201)
def create_rider(rider: RiderCreate):
    conn = get_db(); cursor = conn.cursor()
    sql = "INSERT INTO riders(name,phone,email,password) VALUES(%s,%s,%s,%s)"
    try:
        cursor.execute(sql, (rider.name, rider.phone, rider.email, rider.password))
        conn.commit()
        new_id = cursor.lastrowid
    except Error as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close(); conn.close()
    return {"message": "Rider added", "id": new_id}

@app.put("/riders/{rider_id}")
def update_rider(rider_id: int, data: RiderUpdate):
    fields = {k: v for k, v in data.dict().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [rider_id]
    conn = get_db(); cursor = conn.cursor()
    cursor.execute(f"UPDATE riders SET {set_clause} WHERE id = %s", values)
    conn.commit()
    affected = cursor.rowcount
    cursor.close(); conn.close()
    if affected == 0:
        raise HTTPException(status_code=404, detail="Rider not found")
    return {"message": "Rider updated"}

@app.delete("/riders/{rider_id}")
def delete_rider(rider_id: int):
    conn = get_db(); cursor = conn.cursor()
    cursor.execute("DELETE FROM riders WHERE id = %s", (rider_id,))
    conn.commit()
    affected = cursor.rowcount
    cursor.close(); conn.close()
    if affected == 0:
        raise HTTPException(status_code=404, detail="Rider not found")
    return {"message": "Rider deleted"}



@app.get("/rides")
def get_all_rides():
    conn = get_db(); cursor = conn.cursor(dictionary=True)
    sql = """
        SELECT
            r.id, r.pickup_point, r.dropoff_point, r.departure_time,
            r.total_seats, r.seats_available, r.fare_per_seat, r.status,
            r.created_at, r.updated_at,
            d.id   AS driver_id,   d.name AS driver_name,
            d.vehicle,             d.phone AS driver_phone,
            ri.id  AS rider_id,    ri.name AS rider_name,
            ri.phone AS rider_phone
        FROM rides r
        JOIN  drivers d  ON r.driver_id = d.id
        LEFT JOIN riders ri ON r.rider_id = ri.id
        ORDER BY r.created_at DESC
    """
    cursor.execute(sql)
    rides = cursor.fetchall()
    for ride in rides:
        for key, val in ride.items():
            if isinstance(val, datetime):
                ride[key] = val.strftime("%Y-%m-%d %H:%M")
    cursor.close(); conn.close()
    return rides

@app.post("/rides", status_code=201)
def create_ride(ride: RideCreate):
    conn = get_db(); cursor = conn.cursor()
    sql = """INSERT INTO rides
              (driver_id,rider_id,pickup_point,dropoff_point,
               departure_time,total_seats,seats_available,fare_per_seat,status)
             VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s)"""
    try:
        cursor.execute(sql, (ride.driver_id, ride.rider_id, ride.pickup_point,
                             ride.dropoff_point, ride.departure_time,
                             ride.total_seats, ride.seats_available,
                             ride.fare_per_seat, ride.status))
        conn.commit()
        new_id = cursor.lastrowid
    except Error as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close(); conn.close()
    return {"message": "Ride created", "id": new_id}

@app.put("/rides/{ride_id}")
def update_ride(ride_id: int, data: RideUpdate):
    fields = {k: v for k, v in data.dict().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [ride_id]
    conn = get_db(); cursor = conn.cursor()
    cursor.execute(f"UPDATE rides SET {set_clause} WHERE id = %s", values)
    conn.commit()
    affected = cursor.rowcount
    cursor.close(); conn.close()
    if affected == 0:
        raise HTTPException(status_code=404, detail="Ride not found")
    return {"message": "Ride updated"}

@app.delete("/rides/{ride_id}")
def delete_ride(ride_id: int):
    conn = get_db(); cursor = conn.cursor()
    cursor.execute("DELETE FROM rides WHERE id = %s", (ride_id,))
    conn.commit()
    affected = cursor.rowcount
    cursor.close(); conn.close()
    if affected == 0:
        raise HTTPException(status_code=404, detail="Ride not found")
    return {"message": "Ride deleted"}



@app.post("/rides/{ride_id}/book")
def book_ride(ride_id: int, booking: BookRide):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    # get ride
    cursor.execute("SELECT * FROM rides WHERE id = %s", (ride_id,))
    ride = cursor.fetchone()

    if not ride:
        cursor.close()
        conn.close()
        raise HTTPException(status_code=404, detail="Ride not found")

    if ride["status"] != "available":
        cursor.close()
        conn.close()
        raise HTTPException(
            status_code=400,
            detail=f"Ride is not available (status: {ride['status']})"
        )

    if ride["seats_available"] < booking.seats:
        cursor.close()
        conn.close()
        raise HTTPException(
            status_code=400,
            detail=f"Only {ride['seats_available']} seat(s) left"
        )

    # calculate
    new_seats = ride["seats_available"] - booking.seats
    new_status = "full" if new_seats == 0 else "available"
    total_fare = booking.seats * float(ride["fare_per_seat"])

    # update ride
    cursor.execute(
        """
        UPDATE rides
        SET seats_available = %s,
            rider_id = %s,
            status = %s
        WHERE id = %s
        """,
        (
            new_seats,
            booking.rider_id,
            new_status,
            ride_id
        )
    )

    # insert booking
    cursor.execute(
        """
        INSERT INTO bookings
        (
            ride_id,
            rider_id,
            seats_booked,
            total_fare,
            booking_status
        )
        VALUES (%s, %s, %s, %s, %s)
        """,
        (
            ride_id,
            booking.rider_id,
            booking.seats,
            total_fare,
            "confirmed"
        )
    )

    booking_id = cursor.lastrowid

    conn.commit()

    cursor.close()
    conn.close()

    return {
        "message": "Ride booked successfully",
        "booking_id": booking_id,
        "ride_id": ride_id,
        "rider_id": booking.rider_id,
        "seats_booked": booking.seats,
        "total_fare": total_fare,
        "seats_remaining": new_seats,
        "status": new_status
    }



@app.get("/bookings")
def get_all_bookings():

    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    sql = """
    SELECT
        b.id,
        b.ride_id,
        b.rider_id,
        b.seats_booked,
        b.total_fare,
        b.booking_status,
        b.booked_at,

        r.pickup_point,
        r.dropoff_point,

        d.name AS driver_name,
        d.vehicle,

        rd.name AS rider_name,
        rd.phone AS rider_phone

    FROM bookings b
    JOIN rides r ON b.ride_id = r.id
    JOIN drivers d ON r.driver_id = d.id
    JOIN riders rd ON b.rider_id = rd.id

    ORDER BY b.id DESC
    """

    cursor.execute(sql)

    bookings = cursor.fetchall()

    for bk in bookings:
        for key, val in bk.items():
            if isinstance(val, datetime):
                bk[key] = val.isoformat()

    cursor.close()
    conn.close()

    return bookings

@app.delete("/bookings/{booking_id}")
def cancel_booking(booking_id: int):

    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    # get booking
    cursor.execute(
        "SELECT * FROM bookings WHERE booking_id = %s",
        (booking_id,)
    )

    bk = cursor.fetchone()

    if not bk:
        cursor.close()
        conn.close()
        raise HTTPException(status_code=404, detail="Booking not found")

    if bk["booking_status"] == "cancelled":
        cursor.close()
        conn.close()
        raise HTTPException(
            status_code=400,
            detail="Booking already cancelled"
        )

    # cancel booking
    cursor.execute(
        """
        UPDATE bookings
        SET booking_status = 'cancelled'
        WHERE booking_id = %s
        """,
        (booking_id,)
    )

    # restore seats
    cursor.execute(
        """
        UPDATE rides
        SET seats_available = seats_available + %s,
            status = 'available'
        WHERE id = %s
        """,
        (
            bk["seats_booked"],
            bk["ride_id"]
        )
    )

    conn.commit()

    cursor.close()
    conn.close()

    return {
        "message": "Booking cancelled",
        "booking_id": booking_id
    }
