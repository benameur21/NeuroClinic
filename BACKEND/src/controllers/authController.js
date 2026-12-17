const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Helper: Validate email
const isValidEmail = (email) => {
    return typeof email === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

// Helper: Handle errors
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
            message: "An account with this email already exists"
        });
    }

    console.error(`${action}:`, error);

    return res.status(500).json({
        message: `An unexpected error occurred while ${action}`
    });
};

// Helper: Generate JWT
const generateToken = (user) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        {
            userId: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "1d"
        }
    );
};

// 1. REGISTER a patient
const register = async (req, res) => {
    try {
        // Check authentication configuration before creating an account
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured");

            return res.status(500).json({
                message: "Authentication service is not configured"
            });
        }

        const {
            firstName,
            lastName,
            email,
            password,
            phone
        } = req.body || {};

        // Validate required fields
        if (
            typeof firstName !== "string" ||
            !firstName.trim() ||
            typeof lastName !== "string" ||
            !lastName.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password.trim()
        ) {
            return res.status(400).json({
                message: "First name, last name, email and password are required"
            });
        }

        // Validate email
        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        // Validate password length
        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        // Validate optional phone
        if (
            phone !== undefined &&
            phone !== null &&
            typeof phone !== "string"
        ) {
            return res.status(400).json({
                message: "Phone must be a string"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check whether email already exists
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists"
            });
        }

        // Public registration is restricted to patient accounts
        const user = await User.create({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            password,
            phone: phone ? phone.trim() : undefined,
            role: "patient"
        });

        // Password is hashed by the User model pre-save middleware
        const token = generateToken(user);

        // Exclude password from response
        const safeUser = await User.findById(user._id)
            .select("-password");

        return res.status(201).json({
            message: "Account registered successfully",
            token,
            user: safeUser
        });

    } catch (error) {
        return handleError(res, error, "registering account");
    }
};

// 2. LOGIN
const login = async (req, res) => {
    try {
        // Check authentication configuration
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured");

            return res.status(500).json({
                message: "Authentication service is not configured"
            });
        }

        const { email, password } = req.body || {};

        // Validate required fields
        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Validate email format
        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        // Find user by normalized email
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        // Generic error avoids revealing whether an account exists
        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare entered password with stored hash
        const isPasswordValid = await user.comparePassword(password);

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT
        const token = generateToken(user);

        // Exclude password from response
        const safeUser = await User.findById(user._id)
            .select("-password");

        return res.status(200).json({
            message: "Login successful",
            token,
            user: safeUser
        });

    } catch (error) {
        return handleError(res, error, "logging in");
    }
};

// 3. GET CURRENT AUTHENTICATED USER
const getCurrentUser = (req, res) => {
    return res.status(200).json({
        user: req.user
    });
};



module.exports = {
    register,
    login,
    getCurrentUser
};
