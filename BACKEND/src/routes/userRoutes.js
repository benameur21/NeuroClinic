const express = require("express");

const router = express.Router();

const {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    assignPatientToDoctor,
    removePatientFromDoctor
} = require("../controllers/userController");

// CREATE a user
router.post("/", createUser);

// GET all users
router.get("/", getAllUsers);

// ASSIGN a patient to a doctor
router.post("/:doctorId/patients/:patientId", assignPatientToDoctor);

// REMOVE a patient from a doctor
router.delete("/:doctorId/patients/:patientId", removePatientFromDoctor);

// GET a user by ID
router.get("/:id", getUserById);

// UPDATE a user
router.put("/:id", updateUser);

// DELETE a user
router.delete("/:id", deleteUser);

module.exports = router;
