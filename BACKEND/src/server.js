const express = require("express");
const connectDB = require("./config/db");

const app = express();
const PORT = 5000;

// Middleware
app.use(express.json());

// Database connection
connectDB();

// Welcome route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to NeuroClinic API!"
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`NeuroClinic server running on port ${PORT}`);
});
