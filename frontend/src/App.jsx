
import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = import.meta.env.VITE_API_URL;
const PROFILE_IMAGE = "/login-photo.png";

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
    const [editId, setEditId] = useState(null);

    const [popup, setPopup] = useState({
        open: false,
        title: "",
        text: "",
        variant: "error"
    });

    const showPopup = (title, text, variant = "error") => {
        setPopup({ open: true, title, text, variant });
    };

    const closePopup = () => {
        setPopup({ open: false, title: "", text: "", variant: "error" });
    };

    const handleSessionExpired = () => {
        localStorage.removeItem("token");
        setToken("");
        setStudents([]);
        setName("");
        setCourse("");
        setEditId(null);
        setMessage("");
        showPopup("Session Expired", "Please login again.", "error");
    };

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
            const status = error.response?.status;
            if (status === 401 || status === 403) {
                handleSessionExpired();
            } else {
                setMessage(
                    error.response?.data?.message ||
                    "Unable to fetch students"
                );
            }
        }
    };

    useEffect(() => {
        if (!token) return;

        let cancelled = false;

        const loadStudents = async () => {
            try {
                const response = await axios.get(
                    `${API}/students`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                if (!cancelled) {
                    setStudents(response.data.students || []);
                }
            } catch (error) {
                if (cancelled) return;

                const status = error.response?.status;
                if (status === 401 || status === 403) {
                    localStorage.removeItem("token");
                    setToken("");
                    setStudents([]);
                    setName("");
                    setCourse("");
                    setEditId(null);
                    setMessage("");
                    setPopup({
                        open: true,
                        title: "Session Expired",
                        text: "Please login again.",
                        variant: "error"
                    });
                } else {
                    setMessage(
                        error.response?.data?.message ||
                        "Unable to fetch students"
                    );
                }
            }
        };

        loadStudents();

        return () => {
            cancelled = true;
        };
    }, [token]);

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
                "Welcome to Student Management!",
                "success"
            );
        } catch (error) {
            showPopup(
                "Login Failed",
                error.response?.data?.message ||
                "Unable to login. Please try again."
            );
        }
    };

    const addStudent = async (e) => {
        e.preventDefault();

        const normalizedName = name.trim().toLowerCase();
        const normalizedCourse = course.trim().toLowerCase();

        const alreadyExists = students.some(
            (s) =>
                s.id !== editId &&
                s.name.trim().toLowerCase() === normalizedName &&
                s.course.trim().toLowerCase() === normalizedCourse
        );

        if (alreadyExists) {
            showPopup("Duplicate Record", "Student already exists!");
            return;
        }

        try {
            if (editId !== null) {
                await axios.put(
                    `${API}/students/${editId}`,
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

                showPopup("Success", "Student updated successfully!", "success");
            } else {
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

                showPopup("Success", "Student added successfully!", "success");
            }

            setName("");
            setCourse("");
            setEditId(null);
            setMessage("");

            await fetchStudents();
        } catch (error) {
            if (error.response?.status === 401 || error.response?.status === 403) {
                handleSessionExpired();
            } else if (error.response?.status === 409) {
                showPopup("Duplicate Record", "Student already exists!");
            } else {
                showPopup(
                    "Error",
                    error.response?.data?.message ||
                    "Unable to save student"
                );
            }
        }
    };

    const editStudent = (student) => {
        setEditId(student.id);
        setName(student.name);
        setCourse(student.course);
        setMessage("");
    };

    const cancelEdit = () => {
        setEditId(null);
        setName("");
        setCourse("");
    };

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

            if (editId === id) {
                cancelEdit();
            }

            await fetchStudents();

            showPopup("Success", "Student deleted successfully!", "success");
        } catch (error) {
            if (error.response?.status === 401 || error.response?.status === 403) {
                handleSessionExpired();
            } else {
                showPopup(
                    "Delete Failed",
                    error.response?.data?.message ||
                    "Unable to delete student"
                );
            }
        }
    };

    const logout = () => {
        localStorage.removeItem("token");

        setToken("");
        setStudents([]);
        setName("");
        setCourse("");
        setEditId(null);
        setMessage("");

        showPopup(
            "Logout Successful",
            "You have logged out successfully!",
            "success"
        );
    };

    return (
        <div className="container">

            <h1>Secure Student Management</h1>

            <p className="message">{message}</p>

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
                        <h3
                            className={
                                popup.variant === "success"
                                    ? "modal-title-success"
                                    : "modal-title-error"
                            }
                        >
                            {popup.title}
                        </h3>
                        <p>{popup.text}</p>
                        <button type="button" onClick={closePopup}>
                            OK
                        </button>
                    </div>
                </div>
            )}

            {!token ? (

                /* LOGIN PAGE */

                <div className="login-layout">

                    <div className="login-left">
                        <h2>User Login</h2>

                        <form onSubmit={handleLogin} className="login">

                            <input
                                type="text"
                                placeholder="Username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />

                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />

                            <button type="submit">Login</button>

                        </form>
                    </div>

                    <div className="login-right">
                        <img
                            src={PROFILE_IMAGE}
                            alt="Profile"
                            className="login-profile-image"
                        />
                    </div>

                </div>

            ) : (

                /* DASHBOARD */

                <div className="dashboard">

                    <div className="dashboard-header">

                        <div>
                            <h2>Student Dashboard</h2>
                            <p className="dashboard-subtitle">
                                JWT Authentication Successful!
                            </p>
                        </div>

                        <div className="dashboard-header-actions">
                            <img
                                src={PROFILE_IMAGE}
                                alt="Profile"
                                className="dashboard-profile-image"
                            />
                            <button className="btn-logout" onClick={logout}>
                                Logout
                            </button>
                        </div>

                    </div>

                    <div className="form-card">
                        <form onSubmit={addStudent} className="add-form">

                            <h3>
                                {editId !== null
                                    ? "Edit Student"
                                    : "Add New Student"}
                            </h3>

                            <div className="form-row">
                                <input
                                    type="text"
                                    placeholder="Student Name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />

                                <input
                                    type="text"
                                    placeholder="Course"
                                    value={course}
                                    onChange={(e) => setCourse(e.target.value)}
                                    required
                                />

                                <button type="submit">
                                    {editId !== null
                                        ? "Update Student"
                                        : "Add Student"}
                                </button>

                                {editId !== null && (
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={cancelEdit}
                                    >
                                        Cancel
                                    </button>
                                )}
                            </div>

                        </form>
                    </div>

                    <div className="list-header">
                        <h3>
                            Student List
                            <span className="count-badge">{students.length}</span>
                        </h3>

                        <button
                            className="btn-secondary"
                            onClick={() => fetchStudents()}
                        >
                            Get Students
                        </button>
                    </div>

                    <div className="table-wrapper">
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
                                {students.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="empty-row">
                                            No students found. Add one above to get started.
                                        </td>
                                    </tr>
                                ) : (
                                    students.map((student) => (
                                        <tr key={student.id}>
                                            <td>{student.id}</td>
                                            <td>{student.name}</td>
                                            <td>{student.course}</td>
                                            <td className="action-cell">
                                                <button
                                                    className="btn-edit"
                                                    onClick={() => editStudent(student)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="btn-delete"
                                                    onClick={() => deleteStudent(student.id)}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                </div>

            )}

        </div>
    );
}

export default App;
