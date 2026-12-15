CREATE TABLE airport (
    code    VARCHAR(3)   PRIMARY KEY,
    city_id BIGINT       NOT NULL,
    name    VARCHAR(255) NOT NULL
);

CREATE INDEX idx_airport_city ON airport(city_id);

INSERT INTO airport (code, city_id, name) VALUES
 ('SVO', 1, 'Sheremetyevo'),
 ('LED', 2, 'Pulkovo'),
 ('AER', 3, 'Sochi International'),
 ('KZN', 4, 'Kazan International'),
 ('KGD', 5, 'Khrabrovo'),
 ('SVX', 6, 'Koltsovo');
