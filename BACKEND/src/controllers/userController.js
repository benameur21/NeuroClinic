const mongoose = require("mongoose");

const User = require("../models/User");
const Patient = require("../models/Patient");


// Helper: Remove password before returning user data
const formatUser = (user) => {
    const userObject = user.toObject();

    delete userObject.password;

    return userObject;
};


// Helper: Populate patients assigned to a user
const populateUser = (query) => {
    return query
        .select("-password")
        .populate("patients", "firstName lastName email phone");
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

        // Check whether email already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: "A user with this email already exists"
            });
        }

        // Create user
        const user = await User.create({
            firstName,
            lastName,
            email,
            password,
            phone,
            role,
            specialty
        });

        res.status(201).json({
            message: "User created successfully",
            user: formatUser(user)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        res.status(500).json({
            message: "Error creating user",
            error: error.message
        });
    }
};


// 2. GET all users
const getAllUsers = async (req, res) => {
    try {
        const users = await populateUser(
            User.find()
        );

        res.status(200).json({
            count: users.length,
            users
        });

    } catch (error) {
        res.status(500).json({
            message: "Error retrieving users",
            error: error.message
        });
    }
};


// 3. GET a user by ID
const getUserById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await populateUser(
            User.findById(req.params.id)
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        res.status(500).json({
            message: "Error retrieving user",
            error: error.message
        });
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

        const {
            firstName,
            lastName,
            email,
            password,
            phone,
            role,
            specialty
        } = req.body;

        // Check whether the new email belongs to another user
        if (email !== undefined && email !== existingUser.email) {
            const emailExists = await User.findOne({
                email,
                _id: { $ne: id }
            });

            if (emailExists) {
                return res.status(409).json({
                    message: "Email already belongs to another user"
                });
            }
        }

        // Build partial update
        const updates = {};

        if (firstName !== undefined) updates.firstName = firstName;
        if (lastName !== undefined) updates.lastName = lastName;
        if (email !== undefined) updates.email = email;
        if (password !== undefined) updates.password = password;
        if (phone !== undefined) updates.phone = phone;
        if (role !== undefined) updates.role = role;
        if (specialty !== undefined) updates.specialty = specialty;

        const updatedUser = await User.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        res.status(200).json({
            message: "User updated successfully",
            user: updatedUser
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        res.status(500).json({
            message: "Error updating user",
            error: error.message
        });
    }
};


// 5. DELETE a user
const deleteUser = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findByIdAndDelete(req.params.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "User deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error deleting user",
            error: error.message
        });
    }
};


// Export controller functions
module.exports = {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
};
