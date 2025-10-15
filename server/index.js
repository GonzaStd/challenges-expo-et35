const express = require("express");
const mysql = require("mysql");
const cors = require("cors");
const morgan = require("morgan");
const jwt = require("jsonwebtoken");
const bcrypt = require('bcrypt');

const https = require('https');
const fs = require('fs');

const options = {
    key: fs.readFileSync('server.key'),
    cert: fs.readFileSync('server.cert')
};

const SECRET = "et35>et27"; // cambiar en producción

const isValid = (token) => {
    try {
        jwt.verify(token, SECRET);
        return true;
    } catch(err) {
        console.log('Token inválido:', err.message);
        return false;
    }
}

const connection = mysql.createConnection(
    {
        host:'localhost',
        user: 'gonzadev',
        password: 'NO',
        database: 'game_expo'
    }
);
connection.connect();

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());


app.get('/', (req, res) => {
    res.send('Servidor HTTPS activo');
});

app.post('/auth', async (req, res) => {

    try {
        const {name, password_secured} = req.body;
        const password_hash = await bcrypt.hash(password_secured, 12);
        connection.query('SELECT * FROM players WHERE name = ?',
            [name], async (_, results) => {
            let user = results[0];
            let token;
            if (user) {
                if (!( await bcrypt.compare(password_secured, user.password_hash) ))
                    return res.status(401).json({ error: 'Usuario o Contraseña inválido.' });
                token = user.token;
            }

            if (!user || !isValid(token))
                console.log("New token!");
                token = jwt.sign({name}, SECRET, {expiresIn: '2h'});

            let utc_left = new Date(JSON.parse(atob(token.split('.')[1])).exp * 1000)
                    .toUTCString();

            const resBody = {name: name, token: token, utc_left: utc_left};

            if (!user) {
                const data = [name, password_hash, token, null];
                connection.query('INSERT INTO players VALUES (?, ?, ?, ?)', data,
                    (insertErr) => {
                    if (insertErr) return res.status(500)
                        .json({error: 'Error al crear usuario en la base de datos'});
                    return res.status(201).json(resBody);
                });
            }
            else if (isValid(token))
                return res.status(200).json(resBody);
            else {
                let newToken = jwt.sign({name}, SECRET, {expiresIn: '2h'});
                connection.query('UPDATE players SET token=? WHERE name = ?',
                    [newToken, name],
                    (updateErr) => {
                        if (updateErr) return res.status(500)
                            .json({error: 'Error al actualizar token de usuario en la base de datos'});
                        resBody["token"] = newToken;
                        resBody["details"] ="Se actualizó el token de usuario en la base de datos";
                        return res.status(200).json(resBody);
                    });
            }
        });
    } catch (e) {
        res.status(500).json({error: 'Error interno'});
        console.log(e);
    }
});

app.post("/auth/verify", async (req, res) => {
    let token = req.body.token;
    let time_left = new Date(JSON.parse(atob(token.split('.')[1])).exp * 1000)
        .toLocaleString();
    let name = JSON.parse(atob(token.split('.')[1])).name;
    console.log(name, time_left);
    if (isValid(token))
        return res.status(202).json({name: name, time_left: time_left});
    else
        return res.status(401).json({error: 'Token incorrecto o expirado.'});
})

https.createServer(options, app).listen(3000, () => {
    console.log('Servidor HTTPS en https://localhost:3000');
});

//app.listen(3000, () => {console.log('Escuchando peticiones en el puerto 3000');});