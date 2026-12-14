const mongoose = require("mongoose");
const User = require("../models/User");

// Helper: Populate assigned patients without exposing passwords
const populateUser = (query) => {
    return query
        .select("-password")
        .populate("patients", "firstName lastName email phone");
};

// Helper: Check email format
const isValidEmail = (email) => {
    return typeof email === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

// Helper: Handle common database errors
const handleError = (res, error, action) => {
    if (error.name === "ValidationError") {
        return res.status(400).json({
            message: "Validation failed",
            errors: Object.values(error.errors).map(
                (item) => item.message
            )
        });
    }

    if (error.name === "CastError") {
        return res.status(400).json({
            message: "Invalid data format"
        });
    }

    if (error.code === 11000) {
        return res.status(409).json({
            message: "A user with this email already exists"
        });
    }

    console.error(`${action}:`, error);

    return res.status(500).json({
        message: `An unexpected error occurred while ${action}`
    });
};


// 1. CREATE a user
const createUser = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            password,
            phone,
            role,
            specialty
        } = req.body;

        // Check required fields
        if (
            !firstName?.trim() ||
            !lastName?.trim() ||
            !email?.trim() ||
            !password?.trim()
        ) {
            return res.status(400).json({
                message: "First name, last name, email and password are required"
            });
        }

        // Validate email format
        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        // Normalize email
        const normalizedEmail = email.trim().toLowerCase();

        // Check duplicate email
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "A user with this email already exists"
            });
        }

        const user = await User.create({
            firstName,
            lastName,
            email: normalizedEmail,
            password,
            phone,
            role,
            specialty
        });

        const safeUser = await populateUser(
            User.findById(user._id)
        );

        return res.status(201).json({
            message: "User created successfully",
            user: safeUser
        });

    } catch (error) {
        return handleError(res, error, "creating user");
    }
};


// 2. GET all users
const getAllUsers = async (req, res) => {
    try {
        const users = await populateUser(User.find());

        return res.status(200).json({
            count: users.length,
            users
        });

    } catch (error) {
        return handleError(res, error, "retrieving users");
    }
};


// 3. GET a user by ID
const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await populateUser(
            User.findById(id)
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json(user);

    } catch (error) {
        return handleError(res, error, "retrieving user");
    }
};


// 4. UPDATE a user
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const existingUser = await User.findById(id);

        if (!existingUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Only allow these fields to be updated
        const allowedFields = [
            "firstName",
            "lastName",
            "email",
            "password",
            "phone",
            "role",
            "specialty"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        // Prevent empty updates
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        // Validate email if supplied
        if (updates.email !== undefined) {
            if (!isValidEmail(updates.email)) {
                return res.status(400).json({
                    message: "Please provide a valid email address"
                });
            }

            updates.email = updates.email.trim().toLowerCase();

            const emailExists = await User.findOne({
                email: updates.email,
                _id: { $ne: id }
            });

            if (emailExists) {
                return res.status(409).json({
                    message: "Email already belongs to another user"
                });
            }
        }

        // Validate password if supplied
        if (
            updates.password !== undefined &&
            (
                typeof updates.password !== "string" ||
                !updates.password.trim()
            )
        ) {
            return res.status(400).json({
                message: "Password cannot be empty"
            });
        }

        const updatedUser = await User.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        const safeUser = await populateUser(
            User.findById(updatedUser._id)
        );

        return res.status(200).json({
            message: "User updated successfully",
            user: safeUser
        });

    } catch (error) {
        return handleError(res, error, "updating user");
    }
};


// 5. DELETE a user
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findByIdAndDelete(id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "User deleted successfully"
        });

    } catch (error) {
        return handleError(res, error, "deleting user");
    }
};


module.exports = {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
};
