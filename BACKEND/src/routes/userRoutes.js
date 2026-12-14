const express = require("express");

const router = express.Router();

const {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
} = require("../controllers/userController");

// CREATE a user
router.post("/", createUser);

// GET all users
router.get("/", getAllUsers);

// GET a user by ID
router.get("/:id", getUserById);

// UPDATE a user
router.put("/:id", updateUser);

// DELETE a user
router.delete("/:id", deleteUser);

module.exports = router;
