
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./models/User");
const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const existingAdmin = await User.findOne({ role: "admin" });

        if (existingAdmin) {
            console.log("An admin account already exists.");
            return;
        }

        const admin = await User.create({
            firstName: "System",
            lastName: "Administrator",
            email: "admin@neuroclinic.com",
            password: "Admin123!",
            phone: "98765432",
            role: "admin"
        });

        console.log("Admin account created successfully!");
        console.log("Email:", admin.email);
        console.log("Role:", admin.role);

    } catch (error) {
        console.error("Error creating admin:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();
