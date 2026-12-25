const express = require('express');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth.routes');
const fileRoutes = require('./routes/files.routes');
const analystRoutes = require('./routes/analyst.routes');
const errorHandler = require('./middleware/error.middleware');

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
    res.json({
        message: "Secure File Intelligence Platform"
    })
})

app.use('/api/auth', authRoutes)
app.use('/api/files', fileRoutes)
app.use('/api/analyst', analystRoutes)
app.use(errorHandler)

module.exports = app;