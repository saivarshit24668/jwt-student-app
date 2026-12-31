
import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = import.meta.env.VITE_API_URL;

function App() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");
    const [message, setMessage] = useState("");

    const [popup, setPopup] = useState({
        open: false,
        title: "",
        text: ""
    });

    // Show popup
    const showPopup = (title, text) => {
        setPopup({
            open: true,
            title,
            text
        });
    };

    // Close popup
    const closePopup = () => {
        setPopup({
            open: false,
            title: "",
            text: ""
        });
    };

    // Fetch students
    const fetchStudents = async (jwtToken = token) => {
        try {
            const response = await axios.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwtToken}`
                    }
                }
            );

            setStudents(response.data.students || []);

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to fetch students"
            );
        }
    };

    // Fetch students when token exists
    useEffect(() => {
        if (token) {
            fetchStudents(token);
        }
    }, [token]);

    // Login
    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                `${API}/login`,
                { username, password }
            );

            const receivedToken = response.data.token;

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);
            setMessage("");

            showPopup(
                "Login Successful",
                "Welcome to Student Management!"
            );

        } catch (error) {
            showPopup(
                "Login Failed",
                error.response?.data?.message ||
                "Unable to login. Please try again."
            );
        }
    };

    // Add student
    const addStudent = async (e) => {
        e.preventDefault();

        const normalizedName = name.trim().toLowerCase();
        const normalizedCourse = course.trim().toLowerCase();

        // Check duplicate student
        const alreadyExists = students.some(
            (s) =>
                s.name?.trim().toLowerCase() === normalizedName &&
                s.course?.trim().toLowerCase() === normalizedCourse
        );

        if (alreadyExists) {
            showPopup(
                "Duplicate Record",
                "Student already exists!"
            );
            return;
        }

        try {
            await axios.post(
                `${API}/students`,
                {
                    name: name.trim(),
                    course: course.trim()
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setName("");
            setCourse("");
            setMessage("");

            await fetchStudents();

            showPopup(
                "Success",
                "Student added successfully!"
            );

        } catch (error) {
            const status = error.response?.status;
            const backendMsg =
                error.response?.data?.message || "";

            if (
                status === 409 ||
                backendMsg.toLowerCase().includes("already exists") ||
                backendMsg.toLowerCase().includes("duplicate")
            ) {
                showPopup(
                    "Duplicate Record",
                    "Student already exists!"
                );
            } else {
                showPopup(
                    "Error",
                    backendMsg || "Unable to add student"
                );
            }
        }
    };

    // Delete student
    const deleteStudent = async (id) => {
        try {
            await axios.delete(
                `${API}/students/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            await fetchStudents();
            setMessage("");

            showPopup(
                "Success",
                "Student deleted successfully!"
            );

        } catch (error) {
            showPopup(
                "Delete Failed",
                error.response?.data?.message ||
                "Unable to delete student"
            );
        }
    };

    // Logout
    const logout = () => {
        localStorage.removeItem("token");

        setToken("");
        setStudents([]);
        setMessage("");

        showPopup(
            "Logout Successful",
            "You have logged out successfully!"
        );
    };

    return (
        <div className="container">

            <h1>Secure Student Management</h1>

            <p className="message">{message}</p>

            {/* Custom Popup */}
            {popup.open && (
                <div
                    className="modal-backdrop"
                    onClick={closePopup}
                >
                    <div
                        className="modal-card"
                        role="dialog"
                        aria-modal="true"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3>{popup.title}</h3>

                        <p>{popup.text}</p>

                        <button
                            type="button"
                            onClick={closePopup}
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}

            {!token ? (

                // Login Form
                <form
                    onSubmit={handleLogin}
                    className="login"
                >
                    <h2>User Login</h2>

                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) =>
                            setUsername(e.target.value)
                        }
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
                        required
                    />

                    <button type="submit">
                        Login
                    </button>
                </form>

            ) : (

                // Student Dashboard
                <div>

                    <h2>Student Dashboard</h2>

                    <p>JWT Authentication Successful!</p>

                    <button onClick={logout}>
                        Logout
                    </button>

                    <button onClick={() => fetchStudents()}>
                        Get Students
                    </button>

                    {/* Add Student Form */}
                    <form
                        onSubmit={addStudent}
                        className="add-form"
                    >
                        <h3>Add New Student</h3>

                        <input
                            placeholder="Student Name"
                            value={name}
                            onChange={(e) =>
                                setName(e.target.value)
                            }
                            required
                        />

                        <input
                            placeholder="Course"
                            value={course}
                            onChange={(e) =>
                                setCourse(e.target.value)
                            }
                            required
                        />

                        <button type="submit">
                            Add Student
                        </button>
                    </form>

                    {/* Student List */}
                    <h3>Student List</h3>

                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Course</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {students.map((student) => (
                                <tr key={student.id}>
                                    <td>{student.id}</td>
                                    <td>{student.name}</td>
                                    <td>{student.course}</td>

                                    <td>
                                        <button
                                            onClick={() =>
                                                deleteStudent(student.id)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                </div>
            )}

        </div>
    );
}

export default App;
