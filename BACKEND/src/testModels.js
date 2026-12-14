const User = require("./models/User");
const Patient = require("./models/Patient");
const Appointment = require("./models/Appointment");
const MedicalRecord = require("./models/MedicalRecord");
const Prescription = require("./models/Prescription");

console.log("All five models loaded successfully!");

console.log("User:", User.modelName);
console.log("Patient:", Patient.modelName);
console.log("Appointment:", Appointment.modelName);
console.log("MedicalRecord:", MedicalRecord.modelName);
console.log("Prescription:", Prescription.modelName);