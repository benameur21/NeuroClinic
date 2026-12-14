const mongoose = require("mongoose");
const connectDB = require("./config/db");

const User = require("./models/User");
const Patient = require("./models/Patient");

const testRelationships = async () => {
    try {
        await connectDB();

        // 1. Create a doctor
        const doctor = await User.create({
            firstName: "Ahmed",
            lastName: "Ben Ali",
            email: "doctor.test@neuroclinic.com",
            password: "temporary-test-password",
            role: "doctor",
            specialty: "Neurology"
        });

        // 2. Create a patient
        const patient = await Patient.create({
            firstName: "Sara",
            lastName: "Trabelsi",
            dateOfBirth: new Date("2000-05-15"),
            gender: "female",
            email: "sara.test@neuroclinic.com",
            phone: "20123456",
            doctors: [doctor._id]
        });

        // 3. Add patient to doctor's patients array
        doctor.patients.push(patient._id);
        await doctor.save();

        // 4. Retrieve doctor and populate patients
        const doctorWithPatients = await User.findById(doctor._id)
            .populate("patients");

        console.log("\nDoctor and associated patients:");
        console.log(doctorWithPatients);

        // 5. Retrieve patient and populate doctors
        const patientWithDoctors = await Patient.findById(patient._id)
            .populate("doctors", "firstName lastName specialty");

        console.log("\nPatient and associated doctors:");
        console.log(patientWithDoctors);

        // 6. Delete temporary test documents
        await Patient.findByIdAndDelete(patient._id);
        await User.findByIdAndDelete(doctor._id);

        console.log("\nTest completed and temporary documents deleted!");

    } catch (error) {
        console.error("Test failed:", error.message);
    } finally {
        await mongoose.connection.close();
    }
};

testRelationships();