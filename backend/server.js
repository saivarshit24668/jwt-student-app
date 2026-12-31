
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

app.use(cors({
    origin: [
        "http://localhost:5173",
        "https://jwt-student-app.vercel.app"
    ]
}));

app.use(express.json());

// Demo user
let users = [];

// Student records
let students = [
    { id: 1, name: "Ravi", course: "Java Full Stack" },
    { id: 2, name: "Kiran", course: "ReactJS" },
    { id: 3, name: "Suresh", course: "Angular" }
];
let nextStudentId = 4;

// Initialize demo user
async function initializeUser() {
    const hashedPassword = await bcrypt.hash("admin123", 10);

    users.push({
        id: 1,
        username: "admin",
        password: hashedPassword
    });
}

// LOGIN
app.post("/api/login", async (req, res) => {
    const { username, password } = req.body || {};

    if (
        typeof username !== "string" ||
        typeof password !== "string" ||
        !username.trim() ||
        !password
    ) {
        return res.status(400).json({
            message: "Username and password are required"
        });
    }

    const user = users.find(u => u.username === username);

    if (!user) {
        return res.status(401).json({
            message: "Invalid username or password"
        });
    }

    const validPassword = await bcrypt.compare(
        password,
        user.password
    );

    if (!validPassword) {
        return res.status(401).json({
            message: "Invalid username or password"
        });
    }

    const token = jwt.sign(
        {
            id: user.id,
            username: user.username
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1h"
        }
    );

    res.json({
        message: "Login successful",
        token: token,
        username: user.username
    });
});

// JWT AUTHENTICATION
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token missing."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}

// GET ALL STUDENTS
app.get("/api/students", verifyToken, (req, res) => {
    res.json({
        message: "Students retrieved successfully",
        students: students
    });
});

// ADD STUDENT
app.post("/api/students", verifyToken, (req, res) => {
    const { name, course } = req.body;

    if (!name || !course || !name.trim() || !course.trim()) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const studentName = name.trim();
    const studentCourse = course.trim();

    const duplicate = students.some(student =>
        student.name.toLowerCase() === studentName.toLowerCase() &&
        student.course.toLowerCase() === studentCourse.toLowerCase()
    );

    if (duplicate) {
        return res.status(409).json({
            message: "Student already exists"
        });
    }

    const newStudent = {
        id: nextStudentId++,
        name: studentName,
        course: studentCourse
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });
});

// UPDATE STUDENT
app.put("/api/students/:id", verifyToken, (req, res) => {
    const id = Number(req.params.id);
    const { name, course } = req.body;

    if (!name || !course || !name.trim() || !course.trim()) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const student = students.find(s => s.id === id);

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    const studentName = name.trim();
    const studentCourse = course.trim();

    const duplicate = students.some(s =>
        s.id !== id &&
        s.name.toLowerCase() === studentName.toLowerCase() &&
        s.course.toLowerCase() === studentCourse.toLowerCase()
    );

    if (duplicate) {
        return res.status(409).json({
            message: "Student already exists"
        });
    }

    student.name = studentName;
    student.course = studentCourse;

    res.json({
        message: "Student updated successfully",
        student: student
    });
});

// DELETE STUDENT
app.delete("/api/students/:id", verifyToken, (req, res) => {
    const id = Number(req.params.id);

    const initialLength = students.length;

    students = students.filter(s => s.id !== id);

    if (students.length === initialLength) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    res.json({
        message: "Student deleted successfully"
    });
});

// START SERVER
const PORT = process.env.PORT || 5000;

initializeUser().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
