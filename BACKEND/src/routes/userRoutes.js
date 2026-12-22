const express = require("express");

const router = express.Router();

const {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    assignPatientToDoctor,
    removePatientFromDoctor,
    getAllDoctors
} = require("../controllers/userController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All user-management routes require authentication
router.use(protect);

// CREATE a user
// Only admins can create accounts with assigned roles
router.post(
    "/",
    authorizeRoles("admin"),
    createUser
);

// GET all users
router.get(
    "/",
    authorizeRoles("admin"),
    getAllUsers
);

// ASSIGN a patient to a doctor
router.post(
    "/:doctorId/patients/:patientId",
    authorizeRoles("admin"),
    assignPatientToDoctor
);

// REMOVE a patient from a doctor
router.delete(
    "/:doctorId/patients/:patientId",
    authorizeRoles("admin"),
    removePatientFromDoctor
);

// GET all doctors  
router.get(
    "/doctors",
    authorizeRoles("admin", "receptionist"),
    getAllDoctors
);

// GET a user by ID
router.get(
    "/:id",
    authorizeRoles("admin"),
    getUserById
);

// UPDATE a user
router.put(
    "/:id",
    authorizeRoles("admin"),
    updateUser
);

// DELETE a user
router.delete(
    "/:id",
    authorizeRoles("admin"),
    deleteUser
);


module.exports = router;
