

CREATE DATABASE IF NOT EXISTS carpooling_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE carpooling_db;


DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS rides;
DROP TABLE IF EXISTS riders;
DROP TABLE IF EXISTS drivers;


CREATE TABLE drivers (
  id           INT          AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100) NOT NULL,
  phone        VARCHAR(20)  NOT NULL,
  email        VARCHAR(150) NOT NULL UNIQUE,
  vehicle      VARCHAR(100) NOT NULL,
  license_no   VARCHAR(50)  NOT NULL UNIQUE,
  password     VARCHAR(255) NOT NULL DEFAULT 'password123',
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE riders (
  id           INT          AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100) NOT NULL,
  phone        VARCHAR(20)  NOT NULL,
  email        VARCHAR(150) NOT NULL UNIQUE,
  password     VARCHAR(255) NOT NULL DEFAULT 'password123',
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE rides (
  id              INT          AUTO_INCREMENT PRIMARY KEY,
  driver_id       INT          NOT NULL,
  rider_id        INT,
  pickup_point    VARCHAR(200) NOT NULL,
  dropoff_point   VARCHAR(200) NOT NULL,
  departure_time  DATETIME     NOT NULL,
  total_seats     TINYINT      NOT NULL DEFAULT 3,
  seats_available TINYINT      NOT NULL DEFAULT 3,
  fare_per_seat   DECIMAL(7,2) NOT NULL,
  status          ENUM('available','full','completed','cancelled')
                               NOT NULL DEFAULT 'available',
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
                               ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
  FOREIGN KEY (rider_id)  REFERENCES riders(id)  ON DELETE SET NULL
);


CREATE TABLE bookings (
  id           INT            AUTO_INCREMENT PRIMARY KEY,
  ride_id      INT            NOT NULL,
  rider_id     INT            NOT NULL,
  seats_booked INT            NOT NULL DEFAULT 1,
  total_fare   DECIMAL(10,2)  NOT NULL,
  status       ENUM('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
 

  FOREIGN KEY (ride_id)  REFERENCES rides(id)  ON DELETE CASCADE,
  FOREIGN KEY (rider_id) REFERENCES riders(id) ON DELETE CASCADE
);


INSERT INTO drivers (name, phone, email, vehicle, license_no, password) VALUES
  ('Arjun Mehta',  '9876543210', 'arjun@mail.com', 'Honda City - Silver',   'KA01AB1234', 'password123'),
  ('Priya Sharma', '9123456789', 'priya@mail.com', 'Maruti Swift - White',  'KA02CD5678', 'password123'),
  ('Ravi Kumar',   '9988776655', 'ravi@mail.com',  'Hyundai i20 - Blue',    'KA03EF9012', 'password123'),
  ('Sneha Patel',  '9765432108', 'sneha@mail.com', 'Toyota Innova - Black', 'KA04GH3456', 'password123');

INSERT INTO riders (name, phone, email, password) VALUES
  ('Divya Nair',  '9871234560', 'divya@mail.com',  'password123'),
  ('Karan Joshi', '9654321087', 'karan@mail.com',  'password123'),
  ('Ananya Roy',  '9345678012', 'ananya@mail.com', 'password123'),
  ('Manav Gupta', '9012345670', 'manav@mail.com',  'password123'),
  ('Pooja Singh', '9887654321', 'pooja@mail.com',  'password123');

INSERT INTO rides (driver_id, rider_id, pickup_point, dropoff_point, departure_time, total_seats, seats_available, fare_per_seat, status) VALUES
  (1, NULL, 'Koramangala, Bangalore', 'Electronic City, Bangalore', '2025-05-10 08:30:00', 3, 3, 80.00,  'available'),
  (2, 1,    'Indiranagar, Bangalore', 'Whitefield, Bangalore',      '2025-05-10 09:00:00', 2, 1, 60.00,  'available'),
  (3, NULL, 'HSR Layout, Bangalore',  'MG Road, Bangalore',         '2025-05-10 07:45:00', 4, 4, 50.00,  'available'),
  (4, 2,    'Jayanagar, Bangalore',   'Hebbal, Bangalore',          '2025-05-09 08:00:00', 6, 4, 70.00,  'available'),
  (1, 3,    'BTM Layout, Bangalore',  'Marathahalli, Bangalore',    '2025-05-09 09:30:00', 3, 2, 55.00,  'completed'),
  (2, NULL, 'Yelahanka, Bangalore',   'Silk Board, Bangalore',      '2025-05-11 07:00:00', 2, 2, 90.00,  'available'),
  (3, 4,    'Rajajinagar, Bangalore', 'Outer Ring Road, Bangalore', '2025-05-08 08:15:00', 3, 0, 65.00,  'full'),
  (4, NULL, 'JP Nagar, Bangalore',    'Airport Road, Bangalore',    '2025-05-11 05:30:00', 6, 6, 120.00, 'available');


INSERT INTO bookings (ride_id, rider_id, seats_booked, total_fare, status) VALUES
  (2, 1, 1, 60.00,  'confirmed'),
  (4, 2, 2, 140.00, 'confirmed'),
  (5, 3, 1, 55.00,  'confirmed'),
  (7, 4, 3, 195.00, 'confirmed');
