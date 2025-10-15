DROP DATABASE IF EXISTS game_expo;
CREATE DATABASE game_expo;
USE game_expo;
CREATE TABLE players(
    name VARCHAR(60) PRIMARY KEY,
    password_hash CHAR(60) NOT NULL,
    token VARCHAR(300) NOT NULL,
    image MEDIUMBLOB
)