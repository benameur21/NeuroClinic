const express = require("express");
const connectDB = require("./config/db");
const patientRoutes = require("./routes/patientRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");

const app = express();
const PORT = 5000;

// Middleware
app.use(express.json());

app.use("/api/patients", patientRoutes);
app.use("/api/appointments", appointmentRoutes);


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
