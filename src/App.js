import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import "./App.css";
import Navbar from "./components/common/Navbar";
import PrivateRoute from "./components/core/auth/PrivateRoute";
import Myprofile from "./components/core/Dashboard/Myprofile";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgetPassword from "./pages/ForgetPassword";
import UpdatePassword from "./pages/UpdatePassword";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";
import Error from "./pages/Error";
import { getUserDetails } from "./services/operations/profileAPI";
import { ACCOUNT_TYPE } from "./utils/constants";

const Settings = lazy(() => import("./components/core/Dashboard/settings"));
const Home = lazy(() => import("./pages/Home"));
const Cart = lazy(() => import("./components/core/Dashboard/Cart"));
const EnrolledCourses = lazy(() => import("./components/core/Dashboard/EnrolledCourses"));
const MyCourses = lazy(() => import("./components/core/Dashboard/MyCourses"));
const AddCourse = lazy(() => import("./components/core/Dashboard/Cart/AddCourse"));
const EditCourse = lazy(() => import("./components/core/Dashboard/Editcourse"));
const Instructor = lazy(() => import("./components/core/Dashboard/instructorDashboard/Instructor"));
const VideoDetails = lazy(() => import("./components/core/ViewCourse/VideoDetails"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Catalog = lazy(() => import("./pages/Catalog"));
const CourseDetails = lazy(() => import("./pages/CourseDetails"));
const ViewCourse = lazy(() => import("./pages/ViewCourse"));

export default function App() {
  const { token } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  useEffect(() => {
    if (token) dispatch(getUserDetails(token));
  }, [dispatch, token]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-richblack-900 font-inter">
      <Navbar />
      <Suspense fallback={<div className="spinner mx-auto mt-12" role="status" aria-label="Loading page" />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/catalog/:catalogName" element={<Catalog />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgetPassword />} />
        <Route path="/update-password/:token" element={<UpdatePassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/courses/:courseId" element={<CourseDetails />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>}>
          <Route index element={<Navigate to="my-profile" replace />} />
          <Route path="my-profile" element={<Myprofile />} />
          <Route path="settings" element={<Settings />} />
          <Route element={<PrivateRoute role={ACCOUNT_TYPE.STUDENT} />}>
            <Route path="enrolled-courses" element={<EnrolledCourses />} />
            <Route path="cart" element={<Cart />} />
          </Route>
          <Route element={<PrivateRoute role={ACCOUNT_TYPE.INSTRUCTOR} />}>
            <Route path="instructor" element={<Instructor />} />
            <Route path="add-course" element={<AddCourse />} />
            <Route path="edit-course/:courseId" element={<EditCourse />} />
            <Route path="my-courses" element={<MyCourses />} />
          </Route>
        </Route>
        <Route path="/my-courses" element={<Navigate to="/dashboard/my-courses" replace />} />
        <Route element={<PrivateRoute role={ACCOUNT_TYPE.STUDENT} />}>
          <Route element={<ViewCourse />}>
            <Route path="/view-course/:courseId/section/:sectionId/sub-section/:subSectionId" element={<VideoDetails />} />
          </Route>
        </Route>
        <Route path="*" element={<Error />} />
      </Routes>
      </Suspense>
    </div>
  );
}
