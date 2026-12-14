const express = require("express");
const connectDB = require("./config/db");
const patientRoutes = require("./routes/patientRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const medicalRecordRoutes = require("./routes/medicalRecordRoutes");
const prescriptionRoutes = require("./routes/prescriptionRoutes");
const userRoutes = require("./routes/userRoutes");


const app = express();
const PORT = 5000;

// Middleware
app.use(express.json());

app.use("/api/patients", patientRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/medical-records", medicalRecordRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/users", userRoutes);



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

